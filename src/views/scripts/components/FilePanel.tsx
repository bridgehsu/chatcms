import { IconCode, IconPlus } from "@/components/icons";
import type { ScriptFile } from "@/types";

type Props = {
  files: ScriptFile[];
  activePath: string;
  entryPath: string;
  busy: boolean;
  onSelect: (path: string) => void;
  onNewFile: () => void;
  onOpenIde: () => void;
};

/** 侧栏文件列表 + 新建 / IDE */
export const FilePanel = ({
  files,
  activePath,
  entryPath,
  busy,
  onSelect,
  onNewFile,
  onOpenIde,
}: Props) => (
  <section className="script-pkg-block script-pkg-files">
    <div className="script-pkg-files__head">
      <h4 className="script-pkg-block__label">文件</h4>
      <div className="script-pkg-files__actions">
        <button
          type="button"
          className="btn-mcp-action script-pkg-files__btn"
          disabled={busy}
          onClick={onNewFile}
        >
          <IconPlus />
          <span>新建</span>
        </button>
        <button
          type="button"
          className="btn-mcp-action script-pkg-files__btn"
          disabled={busy}
          title="用 IDE（默认 VS Code）打开脚本目录"
          onClick={onOpenIde}
        >
          <IconCode />
          <span>IDE</span>
        </button>
      </div>
    </div>
    <ul className="script-pkg-files__list">
      {files.map((f) => (
        <li key={f.id}>
          <button
            type="button"
            className={`script-pkg-files__item${
              f.path === activePath ? " is-active" : ""
            }`}
            onClick={() => onSelect(f.path)}
          >
            <span className="script-pkg-files__name">{f.path}</span>
            {f.path === entryPath ? (
              <span className="script-pkg-files__badge">入口</span>
            ) : null}
          </button>
        </li>
      ))}
    </ul>
  </section>
);

export default FilePanel;
