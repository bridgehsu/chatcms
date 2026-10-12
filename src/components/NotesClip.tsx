import { Tooltip } from "antd";

type Props = {
  text?: string | null;
  /** 超过该长度截断并 Tooltip，默认 30 */
  max?: number;
  className?: string;
};

/** 表格备注等短文本：空显示 —，过长截断并悬停看全文 */
export const NotesClip = ({ text, max = 30, className }: Props) => {
  const value = (text ?? "").trim();
  if (!value) return <span className="model-status-idle">—</span>;
  if (value.length <= max) {
    return (
      <span className={className ?? "account-table__notes"}>{value}</span>
    );
  }
  const short = `${value.slice(0, max)}…`;
  return (
    <Tooltip title={value} placement="topLeft">
      <span
        className={
          className ?? "account-table__notes script-pkg-notes--clip"
        }
      >
        {short}
      </span>
    </Tooltip>
  );
};

export default NotesClip;
