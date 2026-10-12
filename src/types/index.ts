export type Role = "user" | "assistant" | "system" | "tool";

export interface Message {
  id: string;
  role: Role;
  content: string;
  created: number;
}

export interface Session {
  id: string;
  title: string;
  messages: Message[];
  created: number;
  updated: number;
  pinned?: boolean;
  agent_id?: string | null;
  group_id?: string | null;
}

export interface SessionSummary {
  id: string;
  title: string;
  updated: number;
  message_count: number;
  pinned?: boolean;
  agent_id?: string | null;
  group_id?: string | null;
}

export interface SessionGroup {
  id: string;
  name: string;
  sort_order: number;
  created: number;
  updated: number;
}

export interface StreamChunk {
  session_id: string;
  delta: string;
  done: boolean;
}

export interface ThinkingChunk {
  session_id: string;
  delta: string;
  done: boolean;
}

export interface TokenUsageEvent {
  session_id: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
}

export interface ToolCallEvent {
  session_id: string;
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface ToolResultEvent {
  session_id: string;
  id: string;
  content: string;
  is_error: boolean;
}

export type RunMode = "observe" | "assist" | "trust";

export type DomainPolicy = "allow" | "ask" | "deny";

export type RememberScope = "once" | "session_allow" | "session_deny";

export type AuditDecision =
  | "allow_auto"
  | "allow_user"
  | "deny_user"
  | "deny_policy"
  | "deny_timeout"
  | "deny_constraint";

export type PermissionDomainId =
  | "file_read"
  | "file_write"
  | "shell"
  | "mcp"
  | "agent"
  | "network"
  | "browser"
  | "app";

export interface PermissionRequest {
  request_id: string;
  session_id: string;
  tool_name: string;
  domain: string;
  domain_label: string;
  input: Record<string, unknown>;
  input_summary: string;
}

export interface PermissionMode {
  id: string;
  name: string;
  description: string;
  sort_order: number;
  domains: Record<string, DomainPolicy>;
}

export interface PermissionConfig {
  modes: PermissionMode[];
  active_mode_id: string;
  /** @deprecated 兼容旧配置 */
  run_mode?: RunMode;
  /** @deprecated 兼容旧配置 */
  domains?: Record<string, DomainPolicy>;
  mcp_servers: Record<string, DomainPolicy>;
  write_path_allowlist: string[];
  shell_command_deny: string[];
}

export interface DomainInfo {
  id: string;
  label: string;
  policy: DomainPolicy;
}

export interface AuditEvent {
  id: string;
  ts: number;
  session_id: string;
  agent_id: string | null;
  domain: string;
  tool_name: string;
  input_summary: string;
  decision: AuditDecision;
  run_mode?: RunMode;
  mode_name?: string;
  grant_used: boolean;
}

/** 会话链路观测 · 单个阶段 */
export interface TracePhase {
  name: string;
  elapsed_ms: number;
  duration_ms?: number;
  detail?: string;
}

export type ChatMode = "ask" | "agent" | "search";

/** 会话 @ 附件（脚本 / 任务 / Skill / MCP） */
export type ChatAttachmentKind = "script" | "task" | "skill" | "mcp";

export interface ChatAttachment {
  kind: ChatAttachmentKind;
  /** 稳定 id：脚本 key、任务项目 id、技能 name、MCP server name */
  id: string;
  label: string;
  /** 脚本编码（kind=script） */
  code?: string;
}

/** 一次 chat_send 的链路汇总 */
export interface ChatTurnTrace {
  id: string;
  session_id: string;
  ts: number;
  content_len: number;
  intent_kind: string;
  needs_tools: boolean;
  chat_mode?: string;
  model: string;
  base_url: string;
  thinking: boolean;
  tools_count: number;
  msg_count: number;
  system_chars: number;
  http_ms: number | null;
  ttft_ms: number | null;
  stream_ms: number | null;
  total_ms: number;
  ok: boolean;
  error: string | null;
  input_tokens: number;
  output_tokens: number;
  tool_rounds: number;
  phases: TracePhase[];
}

export type ProviderKind = "anthropic" | "openai";

// ── MCP ───────────────────────────────────────────────────────────────────────

export interface McpServerConfig {
  command: string;
  args: string[];
  env: Record<string, string>;
  cwd?: string | null;
  description?: string;
  enabled?: boolean;
}

export type McpStatus =
  | { state: "disconnected" }
  | { state: "connected"; tools: number }
  | { state: "error"; message: string };

export interface McpServerInfo {
  name: string;
  config: McpServerConfig;
  status: McpStatus;
}

export interface McpToolDef {
  server: string;
  name: string;
  api_name: string;
  description: string;
  input_schema: Record<string, unknown>;
}

// ── Knowledge ─────────────────────────────────────────────────────────────────

export interface KnowledgeEntry {
  id: string;
  title: string;
  description: string;
  content: string;
  tags: string[];
  created: number;
  /** private | public */
  visibility?: string;
  /** note | doc | faq */
  kind?: string;
  slug?: string;
  updated?: number;
}

export interface KnowledgeSiteProfile {
  handle: string;
  display_name: string;
  bio: string;
}

export interface KnowledgeExportResult {
  handle: string;
  output_dir: string;
  count: number;
  feed_path: string;
}

// ── Channels ──────────────────────────────────────────────────────────────────

export type ChannelKind =
  | "telegram"
  | "discord"
  | "whatsapp"
  | "feishu"
  | "wechat"
  | "dingtalk";

export type ChannelStatus =
  | "idle"
  | "ready"
  | "running"
  | "coming_soon";

export interface ChannelInfo {
  kind: ChannelKind | string;
  label: string;
  description: string;
  supported: boolean;
  configured: boolean;
  enabled: boolean;
  status: ChannelStatus | string;
}

export interface ChannelDetail {
  kind: string;
  token?: string;
  allowed_ids?: string[];
  webhook?: string;
  notes?: string;
  enabled?: boolean;
}

/** @deprecated 使用 ChannelInfo / channel_get */
export interface TelegramStatus {
  token: string;
  allowed_ids: string[];
  running: boolean;
  enabled?: boolean;
}

// ── Sub-agent events ──────────────────────────────────────────────────────────

export interface SubAgentStart {
  parent_session_id: string;
  task_id: string;
  prompt: string;
  /** 子代理显示名，如「内容写手 (writer)」 */
  agent?: string;
}

export interface SubAgentDone {
  parent_session_id: string;
  task_id: string;
}

export interface ProviderConfig {
  kind: ProviderKind;
  api_key: string;
  model: string;
  base_url: string | null;
}

export interface ProviderProfile {
  id: string;
  name: string;
  kind: ProviderKind;
  api_key: string;
  model: string;
  base_url: string | null;
  active: boolean;
}

export interface GeneralSettings {
  data_root?: string | null;
  video_base_url?: string;
  publish_bridge_port?: number;
  crawler_base_url?: string;
  /** 是否为模型请求启用自定义 HTTP 代理 */
  use_system_proxy?: boolean;
  /** 代理地址，如 http://127.0.0.1:7890 */
  http_proxy_url?: string;
}

export interface AppConfig {
  provider: ProviderConfig;
  profiles?: ProviderProfile[];
  active_profile_id?: string | null;
  general?: GeneralSettings;
}

// ── Platform accounts ─────────────────────────────────────────────────────────

export interface PlatformAccount {
  id: string;
  name: string;
  platform: string;
  phone: string;
  email: string;
  account_id: string;
  /** 列表接口恒为空；完整值经 account_reveal */
  access_key: string;
  secret_key: string;
  has_access_key?: boolean;
  has_secret_key?: boolean;
  secrets_encrypted?: boolean;
  enabled: boolean;
  notes: string;
  updated: number;
}

export interface VaultStatus {
  configured: boolean;
  unlocked: boolean;
}

export interface RevealedSecrets {
  id: string;
  access_key: string;
  secret_key: string;
}

// ── Media platforms / publish scripts ─────────────────────────────────────────

export type MediaPublishKind = "dynamic" | "article" | "video" | "podcast";

export interface MediaPlatform {
  id: string;
  code: string;
  name: string;
  kind: MediaPublishKind | string;
  inject_url: string;
  home_url: string;
  enabled: boolean;
  notes: string;
  /** cn | intl */
  region?: string;
  updated_at?: number;
  updated?: number;
}

export interface MediaPlatformPageItem extends MediaPlatform {
  script_is_published: boolean;
  script_has_unpublished_draft: boolean;
  script_published_version: number;
  collect_script_is_published: boolean;
  collect_script_has_unpublished_draft: boolean;
  collect_script_published_version: number;
}

export interface MediaPlatformPage {
  items: MediaPlatformPageItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface PublishScriptView {
  id: string;
  platform_id: string;
  kind: string;
  draft_script: string;
  published_script: string;
  published_version: number;
  match_url: string;
  changelog: string;
  updated: number;
  has_unpublished_draft: boolean;
  is_published: boolean;
}

/** 插件脚本（正文在 data_root/scripts/<CODE>/，库内仅元数据） */
export interface ScriptPackage {
  id: string;
  code: string;
  name: string;
  /** 所属平台展示名，如 BOSS直聘 */
  platform: string;
  enabled: boolean;
  entry_path: string;
  published_version: number;
  notes: string;
  updated_at: number;
  is_published: boolean;
  has_unpublished_draft: boolean;
  file_count: number;
  /** 本机绝对路径 */
  dir_path?: string;
}

export interface ScriptFile {
  id: string;
  package_id: string;
  path: string;
  draft_content: string;
  published_content: string;
  updated_at: number;
}

export interface ScriptPackageDetail {
  package: ScriptPackage;
  files: ScriptFile[];
}

export interface ScriptPackagePage {
  items: ScriptPackage[];
  total: number;
  page: number;
  page_size: number;
}

// ── Nav bookmarks ─────────────────────────────────────────────────────────────

export interface NavBookmark {
  id: string;
  title: string;
  url: string;
  note: string;
  sort_order: number;
  updated: number;
}

// ── Schedule / workflow ───────────────────────────────────────────────────────

export type WorkflowNodeType =
  | "trigger"
  | "script"
  | "agent"
  | "http"
  | "publish"
  | "condition"
  | "delay"
  | "note";

/** 任务中可执行的脚本步骤（由工作流 script 节点抽出） */
export interface TaskScriptStep {
  code: string;
  label: string;
  /** 是否把上一步输出作为本步 input */
  pass_output: boolean;
}

/** 可供插件 @ 的任务摘要 */
export interface MentionableTask {
  id: string;
  name: string;
  description: string;
  steps: TaskScriptStep[];
}

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeType | string;
  label: string;
  x: number;
  y: number;
  data: Record<string, unknown>;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  source_handle?: string | null;
  target_handle?: string | null;
}

export interface WorkflowGraph {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface ScheduleProject {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  workflow: WorkflowGraph;
  updated: number;
  created: number;
}

// ── Crawler tasks ─────────────────────────────────────────────────────────────

export interface CrawlerTask {
  id: string;
  name: string;
  description: string;
  platform: string;
  login_type: string;
  crawler_type: string;
  keywords: string;
  specified_ids: string;
  creator_ids: string;
  enable_comments: boolean;
  enable_sub_comments: boolean;
  save_option: string;
  headless: boolean;
  max_notes_count: string;
  updated: number;
  created: number;
}

// ── Skills (OpenClaw SKILL.md) ─────────────────────────────────────────────────

export type SkillSource = "bundled" | "workspace" | "managed";

export interface Skill {
  id: string;
  name: string;
  description: string;
  body: string;
  source: SkillSource;
  enabled: boolean;
  user_invocable: boolean;
  disable_model_invocation: boolean;
  homepage: string | null;
  metadata: Record<string, unknown> | null;
  created: number;
  updated: number;
}

// ── Agent profiles ────────────────────────────────────────────────────────────

export interface AgentProfile {
  id: string;
  slug: string;
  name: string;
  remark: string;
  system_prompt: string;
  enabled: boolean;
  /** null = 全部技能；[] = 无；string[] = 白名单 */
  skills: string[] | null;
  /** 渠道脚本绑定：script:{packageId} / 旧 collect|publish:{platformId}；空 = 未绑定 */
  scripts: string[];
  /** 是否允许被 spawn_agent 调用 */
  spawnable: boolean;
  /** 域 id → 策略；空对象 = 继承全局 */
  perms: Record<string, DomainPolicy>;
  workspace_dir: string | null;
  /** 排序权重（越小越靠前） */
  sort: number;
  created: number;
  updated: number;
}

/** 渠道脚本绑定项（代理表单 / 插件下拉） */
export interface AgentChannelScript {
  key: string;
  /** script|collect → read；publish → act */
  role: "read" | "act" | string;
  kind: "script" | "collect" | "publish" | string;
  platform_id: string;
  code: string;
  label: string;
  version: number;
  match_url: string;
}

