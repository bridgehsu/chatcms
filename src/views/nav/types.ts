export type NavLink = {
  id: string;
  title: string;
  desc: string;
  /** 图标色块文字，1–2 字 */
  mark: string;
  /** 可选外链；空则仅展示 */
  url?: string;
  tone?: "red" | "teal" | "amber" | "blue" | "violet" | "slate";
};

export type NavSection = {
  id: string;
  title: string;
  icon: string;
  url?: string;
  sort_order?: number;
  locked: boolean;
  collapsed: boolean;
  links: NavLink[];
};

export type NavMapState = {
  favorites: NavLink[];
  sections: NavSection[];
  note: string;
  metrics: { id: string; label: string; value: string; change: string; trend: string }[];
};

/** 表格扁平行：分类 + 入口 */
export type NavLinkRow = NavLink & {
  section_id: string;
  section_title: string;
};

export const FAVORITES_ID = "favorites";
export const FAVORITES_TITLE = "常用工具";

export const TONE_OPTIONS = [
  { value: "red", label: "红" },
  { value: "teal", label: "青" },
  { value: "amber", label: "琥珀" },
  { value: "blue", label: "蓝" },
  { value: "violet", label: "紫" },
  { value: "slate", label: "灰" },
] as const;
