import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { App as AntdApp } from "antd";
import { PageShell } from "@/layout/components/PageShell";
import { invoke } from "@/hooks/useTauri";
import type { ScriptFile, ScriptPackageDetail, ScriptPackagePage } from "@/types";
import {
  SCRIPT_TEMPLATES,
  lintPageScript,
  type ScriptTemplateKind,
} from "@/utils/pageScript";
import { collectPlatforms } from "@/utils/scriptCode";
import {
  emitScriptPkgTopbar,
  SCRIPT_PKG_SAVE_EVENT,
  SCRIPT_PKG_TOPBAR_REQUEST,
  type ScriptPkgTopbarBusy,
} from "@/utils/scriptPkgTopbar";
import { ContractPanel } from "../components/ContractPanel";
import { EditStatus } from "../components/EditStatus";
import { EditorPane } from "../components/EditorPane";
import { FilePanel } from "../components/FilePanel";
import { NewFileModal, RenameFileModal } from "../components/FileModals";
import { MetaForm } from "../components/MetaForm";
import { SideHeader } from "../components/SideHeader";

type MetaSnapshot = {
  name: string;
  code: string;
  platform: string;
  notes: string;
  enabled: boolean;
  entryPath: string;
};

/** 插件脚本 · 编辑页（编排状态 + 组合侧栏 / 编辑区组件） */
export const ScriptsEditPage = () => {
  const { packageId = "" } = useParams();
  const navigate = useNavigate();
  const { modal, message } = AntdApp.useApp();
  const [detail, setDetail] = useState<ScriptPackageDetail | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [platform, setPlatform] = useState("");
  const [notes, setNotes] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [entryPath, setEntryPath] = useState("main.js");
  const [metaBase, setMetaBase] = useState<MetaSnapshot | null>(null);
  const [activePath, setActivePath] = useState("");
  const [draft, setDraft] = useState("");
  const [dirtyFile, setDirtyFile] = useState(false);
  const [busy, setBusy] = useState<ScriptPkgTopbarBusy>(null);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(true);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameTo, setRenameTo] = useState("");
  const [platformOptions, setPlatformOptions] = useState<string[]>([]);

  const files = detail?.files ?? [];

  const metaDirty = useMemo(() => {
    if (!metaBase) return false;
    return (
      name.trim() !== metaBase.name ||
      code.trim() !== metaBase.code ||
      platform.trim() !== metaBase.platform ||
      notes.trim() !== metaBase.notes ||
      enabled !== metaBase.enabled ||
      entryPath !== metaBase.entryPath
    );
  }, [metaBase, name, code, platform, notes, enabled, entryPath]);

  const dirty = dirtyFile || metaDirty;

  const applyDetail = (d: ScriptPackageDetail, preferPath?: string) => {
    setDetail(d);
    setName(d.package.name);
    setCode(d.package.code);
    setPlatform(d.package.platform ?? "");
    setNotes(d.package.notes);
    setEnabled(d.package.enabled);
    setEntryPath(d.package.entry_path);
    setMetaBase({
      name: d.package.name,
      code: d.package.code,
      platform: d.package.platform ?? "",
      notes: d.package.notes,
      enabled: d.package.enabled,
      entryPath: d.package.entry_path,
    });
    const nextPath =
      preferPath && d.files.some((f) => f.path === preferPath)
        ? preferPath
        : d.files.some((f) => f.path === activePath)
          ? activePath
          : d.package.entry_path || d.files[0]?.path || "";
    setActivePath(nextPath);
    const f = d.files.find((x) => x.path === nextPath);
    setDraft(f?.draft_content ?? "");
    setDirtyFile(false);
  };

  const load = async (preferPath?: string) => {
    const d = await invoke<ScriptPackageDetail>("script_pkg_get", {
      id: packageId,
    });
    applyDetail(d, preferPath);
  };

  useEffect(() => {
    if (!packageId) return;
    setLoading(true);
    void load()
      .catch((e) => setError(String(e)))
      .finally(() => setLoading(false));
    void invoke<ScriptPackagePage>("script_pkg_list_page", {
      query: null,
      page: 1,
      pageSize: 200,
    })
      .then((page) => setPlatformOptions(collectPlatforms(page.items)))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [packageId]);

  useEffect(() => {
    emitScriptPkgTopbar(busy, dirty);
  }, [busy, dirty]);

  const insertTemplate = (kind: ScriptTemplateKind) => {
    const apply = () => {
      setDraft(SCRIPT_TEMPLATES[kind].source);
      setDirtyFile(true);
      message.success(`已插入${SCRIPT_TEMPLATES[kind].label}`);
    };
    if (!draft.trim()) {
      apply();
      return;
    }
    modal.confirm({
      title: "覆盖当前内容？",
      content: `用「${SCRIPT_TEMPLATES[kind].label}」覆盖当前编辑内容？`,
      okText: "覆盖",
      cancelText: "取消",
      onOk: apply,
    });
  };

  const saveAll = useCallback(async () => {
    if (activePath) {
      const issues = lintPageScript(draft);
      const errors = issues.filter((i) => i.level === "error");
      const warns = issues.filter((i) => i.level === "warn");
      for (const w of warns) message.warning(w.message);
      if (errors.length) {
        setError(errors.map((e) => e.message).join("；"));
        message.error(errors[0].message);
        return;
      }
    }

    setBusy("save");
    setError("");
    setOk("");
    try {
      if (activePath) {
        await invoke<ScriptFile>("script_file_upsert", {
          packageId,
          path: activePath,
          draftContent: draft,
        });
      }
      const d = await invoke<ScriptPackageDetail>("script_pkg_update", {
        id: packageId,
        name: name.trim(),
        code: code.trim(),
        platform: platform.trim() || null,
        enabled,
        entryPath,
        notes: notes.trim() || null,
      });
      applyDetail(d, activePath);
      setOk("已保存");
      message.success("已保存");
    } catch (e) {
      setError(String(e));
      message.error(String(e));
    } finally {
      setBusy(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activePath,
    draft,
    packageId,
    name,
    code,
    platform,
    enabled,
    entryPath,
    notes,
    message,
  ]);

  const saveAllRef = useRef(saveAll);
  saveAllRef.current = saveAll;

  const openInIde = async () => {
    try {
      await invoke<string>("script_pkg_open_editor", { id: packageId });
      message.success("已用 IDE 打开脚本目录");
    } catch (e) {
      message.error(String(e));
    }
  };

  const reloadFromDisk = () => {
    const run = async () => {
      setBusy("save");
      setError("");
      try {
        await load(activePath || undefined);
        setOk("已从磁盘重新加载");
        message.success("已从磁盘重新加载");
      } catch (e) {
        setError(String(e));
        message.error(String(e));
      } finally {
        setBusy(null);
      }
    };
    if (!dirty) {
      void run();
      return;
    }
    modal.confirm({
      title: "重新加载？",
      content: "未保存的修改将丢失，确定从磁盘重新加载？",
      okText: "重新加载",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: () => run(),
    });
  };

  useEffect(() => {
    const onSave = () => void saveAllRef.current();
    const onRequest = () => emitScriptPkgTopbar(busy, dirty);
    window.addEventListener(SCRIPT_PKG_SAVE_EVENT, onSave);
    window.addEventListener(SCRIPT_PKG_TOPBAR_REQUEST, onRequest);
    return () => {
      window.removeEventListener(SCRIPT_PKG_SAVE_EVENT, onSave);
      window.removeEventListener(SCRIPT_PKG_TOPBAR_REQUEST, onRequest);
    };
  }, [busy, dirty]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveAllRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const confirmLeave = (to: string) => {
    if (!dirty) {
      navigate(to);
      return;
    }
    modal.confirm({
      title: "离开页面？",
      content: "有未保存的修改，离开将丢弃。确定离开？",
      okText: "离开",
      okButtonProps: { danger: true },
      cancelText: "留下",
      onOk: () => navigate(to),
    });
  };

  const selectFile = (path: string) => {
    if (path === activePath) return;
    const switchTo = () => {
      const f = files.find((x) => x.path === path);
      setActivePath(path);
      setDraft(f?.draft_content ?? "");
      setDirtyFile(false);
      setOk("");
      setError("");
    };
    if (!dirtyFile) {
      switchTo();
      return;
    }
    modal.confirm({
      title: "切换文件？",
      content: "当前文件有未保存修改，切换将丢弃。继续？",
      okText: "丢弃并切换",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: switchTo,
    });
  };

  const createFile = async () => {
    const raw = newFileName.trim();
    if (!raw) return;
    const path = raw.toLowerCase().endsWith(".js") ? raw : `${raw}.js`;
    setBusy("newfile");
    setError("");
    try {
      await invoke<ScriptFile>("script_file_upsert", {
        packageId,
        path,
        draftContent:
          "// 辅助文件（同包可被入口引用逻辑时按目录维护）\n" +
          "// 入口须为函数体：见左侧「脚本契约」或插入模板\n",
      });
      setNewFileOpen(false);
      setNewFileName("");
      await load(path);
      setOk(`已创建 ${path}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  };

  const renameFile = async () => {
    if (!activePath) return;
    const raw = renameTo.trim();
    if (!raw) return;
    const to = raw.toLowerCase().endsWith(".js") ? raw : `${raw}.js`;
    setBusy("rename");
    setError("");
    try {
      const d = await invoke<ScriptPackageDetail>("script_file_rename", {
        packageId,
        fromPath: activePath,
        toPath: to,
      });
      setRenameOpen(false);
      applyDetail(d, to);
      setOk(`已重命名为 ${to}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(null);
    }
  };

  const deleteFile = () => {
    if (!activePath) return;
    if (files.length <= 1) {
      message.warning("至少保留一个文件");
      return;
    }
    modal.confirm({
      title: "删除文件",
      content: `确定删除「${activePath}」？`,
      okText: "删除",
      okButtonProps: { danger: true },
      cancelText: "取消",
      onOk: async () => {
        setBusy("delete");
        setError("");
        try {
          const d = await invoke<ScriptPackageDetail>("script_file_delete", {
            packageId,
            path: activePath,
          });
          applyDetail(d);
          setOk("已删除");
        } catch (e) {
          setError(String(e));
          message.error(String(e));
        } finally {
          setBusy(null);
        }
      },
    });
  };

  const onToggleEnabled = async (checked: boolean) => {
    setEnabled(checked);
    try {
      await invoke("script_pkg_set_enabled", {
        id: packageId,
        enabled: checked,
      });
      setMetaBase((prev) => (prev ? { ...prev, enabled: checked } : prev));
      message.success(checked ? "已启用" : "已停用");
    } catch (e) {
      setEnabled(!checked);
      message.error(String(e) || "切换状态失败");
    }
  };

  if (loading) return <EditStatus kind="loading" />;
  if (!detail) return <EditStatus kind="missing" error={error} />;

  const pkg = detail.package;
  const entryOptions = files.map((f) => ({
    value: f.path,
    label: f.path === pkg.entry_path ? `${f.path}（入口）` : f.path,
  }));
  const statusLine = [code || pkg.code, `${files.length} 个文件`]
    .filter(Boolean)
    .join(" · ");

  return (
    <PageShell scroll={false}>
      <div className="page script-pkg-page">
        <div className="script-pkg-shell">
          <aside className="script-pkg-side" aria-label="脚本设置">
            <SideHeader
              title={name || pkg.name}
              statusLine={statusLine}
              enabled={enabled}
              onBack={() => confirmLeave("/scripts")}
              onToggleEnabled={(checked) => void onToggleEnabled(checked)}
            />
            <div className="script-pkg-side__scroll">
              <ContractPanel />
              <MetaForm
                platform={platform}
                name={name}
                code={code}
                entryPath={entryPath}
                notes={notes}
                platformOptions={platformOptions}
                entryOptions={entryOptions}
                onPlatformChange={setPlatform}
                onNameChange={setName}
                onCodeChange={setCode}
                onEntryPathChange={setEntryPath}
                onNotesChange={setNotes}
              />
              {error ? <p className="mcp-form-error">{error}</p> : null}
              {ok ? <p className="mcp-form-ok">{ok}</p> : null}
              <FilePanel
                files={files}
                activePath={activePath}
                entryPath={pkg.entry_path}
                busy={!!busy}
                onSelect={selectFile}
                onNewFile={() => {
                  setNewFileName("");
                  setNewFileOpen(true);
                }}
                onOpenIde={() => void openInIde()}
              />
            </div>
          </aside>

          <EditorPane
            packageId={packageId}
            activePath={activePath}
            draft={draft}
            dirtyFile={dirtyFile}
            metaDirty={metaDirty}
            busy={!!busy}
            onDraftChange={(next) => {
              setDraft(next);
              setDirtyFile(true);
            }}
            onReload={reloadFromDisk}
            onInsertTemplate={insertTemplate}
            onRename={() => {
              setRenameTo(activePath.replace(/\.js$/i, ""));
              setRenameOpen(true);
            }}
            onDelete={deleteFile}
          />
        </div>
      </div>

      <NewFileModal
        open={newFileOpen}
        loading={busy === "newfile"}
        value={newFileName}
        onChange={setNewFileName}
        onCancel={() => setNewFileOpen(false)}
        onOk={() => void createFile()}
      />
      <RenameFileModal
        open={renameOpen}
        loading={busy === "rename"}
        value={renameTo}
        onChange={setRenameTo}
        onCancel={() => setRenameOpen(false)}
        onOk={() => void renameFile()}
      />
    </PageShell>
  );
};

export default ScriptsEditPage;
