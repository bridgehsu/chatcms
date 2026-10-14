import type { PublishKind } from "@/config/publishPlatforms";

export type CreationStatus = "draft" | "ready" | "published" | "failed";

/** 与后端 CreationItem（camelCase）对齐 */
export type CreationItem = {
  id: string;
  kind: PublishKind;
  /** 创作列表显示名 */
  title: string;
  /** 平台侧标题（动态 / 文章 / 视频） */
  headline: string;
  body: string;
  summary: string;
  coverUrl: string;
  media: string[];
  tags: string[];
  platforms: string[];
  noteIds: string[];
  imageIds: string[];
  videoIds: string[];
  status: CreationStatus;
  createdAt: number;
  updatedAt: number;
};

export const KIND_OPTIONS = [
  { label: "全部", value: "all" },
  { label: "动态", value: "dynamic" },
  { label: "文章", value: "article" },
  { label: "视频", value: "video" },
];

export const KIND_FORM_OPTIONS = [
  { label: "动态", value: "dynamic" },
  { label: "文章", value: "article" },
  { label: "视频", value: "video" },
];

export const STATUS_OPTIONS = [
  { label: "全部", value: "all" },
  { label: "草稿", value: "draft" },
  { label: "待发布", value: "ready" },
  { label: "已发布", value: "published" },
  { label: "失败", value: "failed" },
];

export const STATUS_FORM_OPTIONS = [
  { label: "草稿", value: "draft" },
  { label: "待发布", value: "ready" },
  { label: "已发布", value: "published" },
  { label: "失败", value: "failed" },
];

export const kindLabel = (k: string) => {
  if (k === "dynamic") return "动态";
  if (k === "article") return "文章";
  if (k === "video") return "视频";
  return k || "—";
};

export const statusLabel = (s: string) => {
  if (s === "ready") return "待发布";
  if (s === "published") return "已发布";
  if (s === "failed") return "失败";
  return "草稿";
};

export const statusColor = (s: string) => {
  if (s === "ready") return "processing";
  if (s === "published") return "success";
  if (s === "failed") return "error";
  return "default";
};
