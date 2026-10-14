import type { ReactNode } from "react";

/** 创作编辑页独立区块（标题 / 内容 / 图 / 视频 / 文章） */
export const CreationSection = ({
  title,
  hint,
  actions,
  children,
  className = "",
}: {
  title: string;
  hint?: string;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) => (
  <section className={`creation-sec ${className}`.trim()} aria-label={title}>
    <header className="creation-sec__head">
      <div className="creation-sec__titles">
        <h3 className="creation-sec__title">{title}</h3>
        {hint ? <p className="creation-sec__hint">{hint}</p> : null}
      </div>
      {actions ? <div className="creation-sec__actions">{actions}</div> : null}
    </header>
    {children ? <div className="creation-sec__body">{children}</div> : null}
  </section>
);
