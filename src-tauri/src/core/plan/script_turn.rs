//! @脚本 编排：分类 → 预执行 → 无旁白成功直出 / 有旁白或需解析进 Agent Loop。

use serde_json::json;
use tauri::{AppHandle, Emitter, State};
use uuid::Uuid;

use crate::agents::AgentState;
use crate::chat::attachments::{self, ChatAttachment};
use crate::chat::script_action::{self, ScriptAction};
use crate::chat::Role;
use crate::common::provider::{StreamChunk, ToolCallEvent, ToolResultEvent};
use crate::core::decision::ChatMode;
use crate::core::memory::{self, save_snapshot};
use crate::core::response;
use crate::core::tools::run_page_script;

pub struct ScriptTurnPrep {
    pub action: ScriptAction,
    /// 追加到 system prompt（失败/空结果走 AI 时使用）
    pub prompt_extra: Option<String>,
    /// 若 Some，本轮不再进 Agent Loop，直接回复
    pub short_circuit: Option<String>,
    /// 有旁白进 Loop 时：只用本轮 user + 刚跑出的 tool，避免历史旧 JD 污染
    pub isolate_context: bool,
}

struct ScriptRunItem {
    label: String,
    code: String,
    content: String,
    is_error: bool,
}

/// 处理本轮 @脚本。
pub async fn prepare(
    app: &AppHandle,
    state: &State<'_, AgentState>,
    sid: &str,
    content: &str,
    mode: ChatMode,
    attachments: &[ChatAttachment],
) -> ScriptTurnPrep {
    let scripts = attachments::scripts(attachments);
    if scripts.is_empty() {
        return ScriptTurnPrep {
            action: ScriptAction::Ask,
            prompt_extra: None,
            short_circuit: None,
            isolate_context: false,
        };
    }

    let action = script_action::classify(content, &scripts);

    match action {
        ScriptAction::Ask => ScriptTurnPrep {
            action,
            prompt_extra: attachments::format_script_action_for_prompt(
                action.as_str(),
                &scripts,
                false,
            ),
            short_circuit: Some(script_action::ask_message(&scripts)),
            isolate_context: false,
        },
        ScriptAction::Explain => ScriptTurnPrep {
            action,
            prompt_extra: attachments::format_script_action_for_prompt(
                "explain",
                &scripts,
                false,
            ),
            short_circuit: None,
            isolate_context: false,
        },
        ScriptAction::Execute => {
            if !mode.use_tools() {
                return ScriptTurnPrep {
                    action,
                    prompt_extra: None,
                    short_circuit: Some(script_action::need_agent_mode_message(&scripts)),
                    isolate_context: false,
                };
            }

            let last_assistant = last_assistant_text(state, sid);
            let input =
                script_action::resolve_input(content, &scripts, last_assistant.as_deref());

            if script_action::looks_like_write(content, &scripts) && input.is_none() {
                return ScriptTurnPrep {
                    action: ScriptAction::Ask,
                    prompt_extra: attachments::format_script_action_for_prompt(
                        "ask",
                        &scripts,
                        false,
                    ),
                    short_circuit: Some(script_action::need_write_input_message(&scripts)),
                    isolate_context: false,
                };
            }

            let mut runs: Vec<ScriptRunItem> = Vec::new();
            for s in &scripts {
                let code = s
                    .code
                    .clone()
                    .filter(|c| !c.is_empty())
                    .unwrap_or_else(|| s.id.clone());
                let label = s.label.clone();
                let call_id = Uuid::new_v4().to_string();
                let tool_input = json!({
                    "code": code,
                    "input": input,
                });
                let _ = app.emit(
                    "tool-call",
                    ToolCallEvent {
                        session_id: sid.to_string(),
                        id: call_id.clone(),
                        name: "run_page_script".into(),
                        input: tool_input.clone(),
                    },
                );

                let outcome =
                    run_page_script::execute_direct(app, sid, code.clone(), input.clone()).await;
                let (content_str, is_error) = match outcome {
                    Ok(body) => (body, false),
                    Err(e) => (e, true),
                };
                let content_str = memory::truncate_tool_result(&content_str);

                let _ = app.emit(
                    "tool-result",
                    ToolResultEvent {
                        session_id: sid.to_string(),
                        id: call_id,
                        content: content_str.clone(),
                        is_error,
                    },
                );

                let input_json =
                    serde_json::to_string(&tool_input).unwrap_or_else(|_| "{}".into());
                let body = if is_error {
                    format!("[error]\n{content_str}")
                } else {
                    content_str.clone()
                };
                let display = format!("[tool: run_page_script | {input_json}]\n{body}");
                {
                    let mut sessions = state.sessions.lock().unwrap();
                    if let Some(session) = sessions.get_mut(sid) {
                        session.push(Role::Tool, &display);
                    }
                }
                save_snapshot(app, &**state, sid).await;

                runs.push(ScriptRunItem {
                    label,
                    code,
                    content: content_str,
                    is_error,
                });
            }

            let with_aside = script_action::has_followup_aside(content, &scripts);
            let aside_text = script_action::followup_aside_text(content, &scripts);
            finish_execute(
                action,
                &scripts,
                &runs,
                input.is_some(),
                with_aside,
                aside_text.as_deref(),
            )
        }
    }
}

fn finish_execute(
    action: ScriptAction,
    scripts: &[&ChatAttachment],
    runs: &[ScriptRunItem],
    had_input: bool,
    with_aside: bool,
    aside_text: Option<&str>,
) -> ScriptTurnPrep {
    let any_error = runs.iter().any(|r| r.is_error);
    let needs_llm = runs
        .iter()
        .any(|r| !r.is_error && content_needs_llm(&r.content));
    let useful: Vec<&ScriptRunItem> = runs
        .iter()
        .filter(|r| !r.is_error && is_useful_script_output(&r.content))
        .collect();

    // 失败：仍直出错误（避免模型按历史话题瞎编）；有旁白时在文末提示可改写需求后重试
    if any_error {
        let mut lines = vec!["脚本执行失败：".to_string()];
        for r in runs {
            if r.is_error {
                lines.push(format!("- {}（`{}`）：{}", r.label, r.code, r.content.trim()));
            } else if is_useful_script_output(&r.content) {
                lines.push(format!("- {}（`{}`）：成功", r.label, r.code));
            }
        }
        lines.push(String::new());
        lines.push("请检查：".into());
        lines.push("1. 浏览器扩展已加载且桥接 connected（127.0.0.1:17890）".into());
        lines.push("2. 前景标签停在目标网页（如 BOSS 职位详情），不是扩展页".into());
        lines.push("3. 扩展已重新加载到最新 dist 后重试 @脚本".into());
        if with_aside {
            lines.push(String::new());
            lines.push("你还附带了后续需求；请先修好脚本/页面后再发一次，系统会先执行脚本再按你的话继续处理。".into());
        }
        let _ = had_input;
        return ScriptTurnPrep {
            action,
            prompt_extra: None,
            short_circuit: Some(lines.join("\n")),
            isolate_context: false,
        };
    }

    // 有旁白：预跑结果交给 Agent Loop，按用户原话继续（如「根据消息帮我回复」）
    if with_aside {
        return prep_agent_followup(
            action,
            scripts,
            runs,
            had_input,
            aside_text,
            needs_llm,
            true,
        );
    }

    // 无旁白：全部成功、有正文、且未要求 AI 解析 → 直出正文
    if !needs_llm && !useful.is_empty() && useful.len() == runs.len() {
        let reply = if useful.len() == 1 {
            useful[0].content.clone()
        } else {
            useful
                .iter()
                .map(|r| format!("### {}\n{}", r.label, r.content))
                .collect::<Vec<_>>()
                .join("\n\n")
        };
        return ScriptTurnPrep {
            action,
            prompt_extra: None,
            short_circuit: Some(reply),
            isolate_context: false,
        };
    }

    // 无旁白：全部成功但无正文
    if !needs_llm {
        let reply = if runs.len() == 1 {
            let label = &runs[0].label;
            let code = &runs[0].code;
            let looks_collect = !script_action::looks_like_write("", scripts)
                && (label.contains("采集")
                    || label.contains("解析")
                    || label.contains("JD")
                    || code.contains("COLLECT")
                    || code.contains("PARSE")
                    || code.contains("JD"));
            if looks_collect {
                format!(
                    "脚本「{label}」执行成功但未返回正文。\n\
请确认：前景标签是目标网页且已加载完成；扩展已重新加载最新 dist；\
若页面正文很大，请更新到会返回 ai_complete 精简结果的脚本版本后重试。"
                )
            } else {
                format!("脚本「{label}」已执行完成（无返回正文，填表/副作用脚本可忽略）。")
            }
        } else {
            runs.iter()
                .map(|r| format!("- {}：已执行完成", r.label))
                .collect::<Vec<_>>()
                .join("\n")
        };
        return ScriptTurnPrep {
            action,
            prompt_extra: None,
            short_circuit: Some(reply),
            isolate_context: false,
        };
    }

    // 旧脚本【需要AI解析】且无旁白：仍交会话模型整理（隔离上下文，避免串岗）
    prep_agent_followup(action, scripts, runs, had_input, None, true, true)
}

fn prep_agent_followup(
    action: ScriptAction,
    scripts: &[&ChatAttachment],
    runs: &[ScriptRunItem],
    had_input: bool,
    aside_text: Option<&str>,
    needs_llm_marker: bool,
    isolate_context: bool,
) -> ScriptTurnPrep {
    let mut result_blocks: Vec<String> = Vec::new();
    for r in runs {
        let status = if r.is_error {
            "失败"
        } else if is_useful_script_output(&r.content) {
            "成功"
        } else {
            "成功但无正文"
        };
        result_blocks.push(format!(
            "### {} (`{}`) — {status}\n{}",
            r.label, r.code, r.content
        ));
    }

    let mut extra = attachments::format_script_action_for_prompt("execute", scripts, true)
        .unwrap_or_default();
    extra.push_str(
        "\n\nIMPORTANT: Only use the CURRENT <script_run_result> below. Ignore any earlier job posts, JD text, or tool outputs from previous turns in this chat — the user may have switched pages. Do not mix companies/roles from memory.\n",
    );
    if needs_llm_marker {
        extra.push_str(
            "\n<script_run_result> may contain marker 需要AI解析. Follow 【AI任务】 if present, organize in Chinese, write 未找到 for missing fields.\n",
        );
    }
    if let Some(aside) = aside_text.map(str::trim).filter(|s| !s.is_empty()) {
        extra.push_str(
            "\nThe user also wrote a follow-up request after @script. The page script ALREADY ran; Do NOT call run_page_script again. Use ONLY <script_run_result> plus <user_followup>. Fulfill the request in Chinese. Do NOT invent page content missing from the result. Do NOT reuse details from older messages.\n",
        );
        extra.push_str("\n<user_followup>\n");
        extra.push_str(aside);
        extra.push_str("\n</user_followup>\n");
    } else {
        extra.push_str(
            "\nDo NOT call run_page_script again. Use ONLY <script_run_result> to answer. Do NOT invent greetings or unrelated content.\n",
        );
    }
    extra.push_str("\n<script_run_result>\n");
    extra.push_str(&result_blocks.join("\n\n"));
    extra.push_str("\n</script_run_result>");
    if had_input {
        extra.push_str("\n\n注：已向脚本传入用户文案作为 input（填页/写页）。");
    }

    ScriptTurnPrep {
        action,
        prompt_extra: Some(extra),
        short_circuit: None,
        isolate_context,
    }
}

/// 有可读正文的成功结果（排除「无返回内容」类空成功）。
pub fn is_useful_script_output(s: &str) -> bool {
    let t = s.trim();
    if t.is_empty() {
        return false;
    }
    if t.contains("无返回内容") {
        return false;
    }
    true
}

/// 脚本声明需要模型继续解析（如 JD 整理）。
fn content_needs_llm(s: &str) -> bool {
    s.contains("【需要AI解析】") || s.contains("__CHATCMS_NEEDS_LLM__")
}

pub async fn emit_short_reply(
    app: &AppHandle,
    state: &State<'_, AgentState>,
    sid: &str,
    text: &str,
) {
    let _ = app.emit(
        "stream-chunk",
        StreamChunk {
            session_id: sid.to_string(),
            delta: text.to_string(),
            done: false,
        },
    );
    let _ = app.emit(
        "stream-chunk",
        StreamChunk {
            session_id: sid.to_string(),
            delta: String::new(),
            done: true,
        },
    );
    response::finalize_assistant_turn(app, state, sid, text).await;
}

fn last_assistant_text(state: &State<'_, AgentState>, sid: &str) -> Option<String> {
    let sessions = state.sessions.lock().unwrap();
    let session = sessions.get(sid)?;
    for m in session.messages.iter().rev() {
        if m.role == Role::Assistant && !m.content.trim().is_empty() {
            return Some(m.content.clone());
        }
    }
    None
}
