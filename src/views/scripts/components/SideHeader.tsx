import { Switch } from "antd";

type Props = {
  title: string;
  statusLine: string;
  enabled: boolean;
  onBack: () => void;
  onToggleEnabled: (checked: boolean) => void;
};

/** 编辑页左侧顶栏：返回 / 标题 / 启用 */
export const SideHeader = ({
  title,
  statusLine,
  enabled,
  onBack,
  onToggleEnabled,
}: Props) => (
  <header className="script-pkg-side__head">
    <div className="script-pkg-side__heading">
      <button type="button" className="script-pkg-side__back" onClick={onBack}>
        ← 插件脚本
      </button>
      <h3 className="script-pkg-side__title" title={title}>
        {title}
      </h3>
      <p className="script-pkg-side__meta">{statusLine}</p>
    </div>
    <label className={`script-pkg-side__enable${enabled ? " is-on" : ""}`}>
      <Switch size="small" checked={enabled} onChange={onToggleEnabled} />
      <span>{enabled ? "启用" : "停用"}</span>
    </label>
  </header>
);

export default SideHeader;
