import { Link } from "react-router-dom";
import { PageShell } from "@/layout/components/PageShell";

type Props =
  | { kind: "loading" }
  | { kind: "missing"; error?: string };

/** 编辑页加载中 / 包不存在 */
export const EditStatus = (props: Props) => (
  <PageShell scroll={false}>
    <div className="page script-pkg-page">
      <div className="script-pkg-shell script-pkg-shell--center">
        {props.kind === "loading" ? (
          <p className="model-status-idle">加载中…</p>
        ) : (
          <>
            <p className="mcp-form-error">
              {props.error || "脚本包不存在"}
            </p>
            <Link className="media-gen-page__back" to="/scripts">
              ← 返回插件脚本
            </Link>
          </>
        )}
      </div>
    </div>
  </PageShell>
);

export default EditStatus;
