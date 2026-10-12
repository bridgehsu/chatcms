import { Dropdown } from "antd";
import type { MenuProps } from "antd";
import { ScriptCodeEditor } from "@/components/ScriptCodeEditor";
import {
  SCRIPT_TEMPLATES,
  type ScriptTemplateKind,
} from "@/utils/pageScript";

type Props = {
  packageId: string;
  activePath: string;
  draft: string;
  dirtyFile: boolean;
  metaDirty: boolean;
  busy: boolean;
  onDraftChange: (value: string) => void;
  onReload: () => void;
  onInsertTemplate: (kind: ScriptTemplateKind) => void;
  onRename: () => void;
  onDelete: () => void;
};

/** 右侧编辑区：工具栏 + CodeMirror / 空态 */
export const EditorPane = ({
  packageId,
  activePath,
  draft,
  dirtyFile,
  metaDirty,
  busy,
  onDraftChange,
  onReload,
  onInsertTemplate,
  onRename,
  onDelete,
}: Props) => {
  const templateMenu: MenuProps = {
    items: (Object.keys(SCRIPT_TEMPLATES) as ScriptTemplateKind[]).map(
      (kind) => ({
        key: kind,
        label: SCRIPT_TEMPLATES[kind].label,
        onClick: () => onInsertTemplate(kind),
      }),
    ),
  };

  return (
    <section className="script-pkg-editor" aria-label="脚本编辑">
      <div className="script-pkg-editor__bar">
        <div className="script-pkg-editor__title">
          <span className="script-pkg-editor__eyebrow">正在编辑</span>
          <span className="script-pkg-editor__path">
            {activePath || "未选择文件"}
          </span>
          {dirtyFile ? (
            <span className="script-pkg-editor__dirty">未保存</span>
          ) : metaDirty ? (
            <span className="script-pkg-editor__dirty">信息已改</span>
          ) : null}
        </div>
        <div className="script-pkg-editor__actions">
          <button
            type="button"
            className="btn-mcp-action script-pkg-files__btn"
            disabled={busy}
            title="从磁盘重新加载"
            onClick={onReload}
          >
            重载
          </button>
          <Dropdown
            menu={templateMenu}
            trigger={["click"]}
            disabled={!activePath || busy}
          >
            <button
              type="button"
              className="btn-mcp-action script-pkg-files__btn"
              disabled={!activePath || busy}
            >
              插入模板
            </button>
          </Dropdown>
          <button
            type="button"
            className="btn-mcp-action script-pkg-files__btn"
            disabled={!activePath || busy}
            onClick={onRename}
          >
            重命名
          </button>
          <button
            type="button"
            className="btn-mcp-remove script-pkg-files__btn"
            disabled={!activePath || busy}
            onClick={onDelete}
          >
            删除
          </button>
        </div>
      </div>
      {activePath ? (
        <ScriptCodeEditor
          fileKey={`${packageId}:${activePath}`}
          value={draft}
          onChange={onDraftChange}
        />
      ) : (
        <div className="script-pkg-editor__empty">
          <p className="script-pkg-editor__empty-title">选择或新建一个文件</p>
          <p className="script-pkg-editor__empty-desc">
            左侧管理信息与文件；右侧编辑，也可用 IDE 打开目录
          </p>
        </div>
      )}
    </section>
  );
};

export default EditorPane;
