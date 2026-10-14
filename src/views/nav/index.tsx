import { useMemo, useState } from "react";
import { App as AntdApp, Button } from "antd";
import { openUrl } from "@tauri-apps/plugin-opener";
import CabinX, { type CabinXColumn } from "@/components/CabinX";
import { IconPlus } from "@/components/icons";
import { SectionModal } from "./components/SectionModal";
import {
  FAVORITES_ID,
  TONE_OPTIONS,
  type NavLinkRow,
} from "./types";
import { slicePage } from "@/utils/paging";
import {
  addNavLink,
  addNavSection,
  flattenLinks,
  loadNavState,
  removeNavLink,
  sectionOptions,
  updateNavLink,
} from "./utils/state";

const toneLabel = (tone?: string) =>
  TONE_OPTIONS.find((t) => t.value === tone)?.label ?? tone ?? "—";

export const NavConfigPage = () => {
  const { message } = AntdApp.useApp();
  const [refreshKey, setRefreshKey] = useState(0);
  const [sectionOpen, setSectionOpen] = useState(false);

  const api = useMemo(
    () => ({
      paging: async (params: {
        section_id?: string;
        keyword?: string;
        pageNum?: number;
        pageSize?: number;
      }) => {
        void refreshKey;
        const state = await loadNavState();
        let list = flattenLinks(state);
        if (params?.section_id && params.section_id !== "all") {
          list = list.filter((r) => r.section_id === params.section_id);
        }
        if (params?.keyword?.trim()) {
          const q = params.keyword.trim().toLowerCase();
          list = list.filter((r) =>
            [r.title, r.desc, r.mark, r.url, r.section_title]
              .join(" ")
              .toLowerCase()
              .includes(q),
          );
        }
        return slicePage(list, params);
      },
      add: async (data: {
        section_id: string;
        title: string;
        desc?: string;
        mark?: string;
        url?: string;
        tone?: string;
      }) => {
        await addNavLink(data);
        setRefreshKey((k) => k + 1);
      },
      edit: async (data: {
        id: string;
        section_id: string;
        title: string;
        desc?: string;
        mark?: string;
        url?: string;
        tone?: string;
      }) => {
        await updateNavLink(data);
        setRefreshKey((k) => k + 1);
      },
      del: async (id: string | number) => {
        await removeNavLink(String(id));
        setRefreshKey((k) => k + 1);
      },
    }),
    [refreshKey],
  );

  const columns: CabinXColumn<NavLinkRow>[] = useMemo(
    () => [
      {
        title: "分类",
        dataIndex: "section_id",
        key: "section_id",
        width: 110,
        ellipsis: true,
        search: {
          name: "section_id",
          label: "分类",
          type: "select",
          placeholder: "全部分类",
          asyncOptions: async () => {
            const state = await loadNavState();
            return [
              { label: "全部", value: "all" },
              ...sectionOptions(state),
            ];
          },
        },
        editor: {
          name: "section_id",
          label: "分类",
          type: "select",
          rules: [{ required: true, message: "请选择分类" }],
          initialValue: FAVORITES_ID,
          asyncOptions: async () => {
            const state = await loadNavState();
            return sectionOptions(state);
          },
        },
        render: (_: string, record: NavLinkRow) => record.section_title,
      },
      {
        title: "名称",
        dataIndex: "title",
        key: "title",
        width: 140,
        ellipsis: true,
        search: {
          name: "keyword",
          label: "关键词",
          type: "input",
          placeholder: "搜索名称、简介、链接…",
        },
        editor: {
          name: "title",
          label: "名称",
          type: "input",
          rules: [{ required: true, message: "请填写名称" }],
          placeholder: "例如：运营看板",
        },
        render: (title: string) => (
          <span className="model-table__name">{title}</span>
        ),
      },
      {
        title: "简介",
        dataIndex: "desc",
        key: "desc",
        ellipsis: true,
        editor: {
          name: "desc",
          label: "简介",
          type: "input",
          placeholder: "一句话说明",
        },
      },
      {
        title: "角标",
        dataIndex: "mark",
        key: "mark",
        width: 64,
        editor: {
          name: "mark",
          label: "角标文字",
          type: "input",
          placeholder: "1–2 个字",
        },
        render: (mark: string) => (
          <span className="model-table__mono">{mark || "—"}</span>
        ),
      },
      {
        title: "链接",
        dataIndex: "url",
        key: "url",
        width: 200,
        ellipsis: true,
        editor: {
          name: "url",
          label: "链接（可选）",
          type: "input",
          placeholder: "#/chat 或 https://…",
        },
        render: (url?: string) => {
          if (!url) return "—";
          const open = () => {
            if (url.startsWith("#")) {
              window.location.hash = url.slice(1);
              return;
            }
            void openUrl(url);
          };
          return (
            <button
              type="button"
              className="account-platform-link"
              onClick={open}
            >
              {url} ↗
            </button>
          );
        },
      },
      {
        title: "色调",
        dataIndex: "tone",
        key: "tone",
        width: 64,
        editor: {
          name: "tone",
          label: "色调",
          type: "select",
          initialValue: "teal",
          options: TONE_OPTIONS.map((t) => ({
            label: t.label,
            value: t.value,
          })),
        },
        render: (tone?: string) => toneLabel(tone),
      },
    ],
    [],
  );

  const formatRecordForEdit = (record: NavLinkRow) => ({
    section_id: record.section_id,
    title: record.title,
    desc: record.desc,
    mark: record.mark,
    url: record.url ?? "",
    tone: record.tone ?? "teal",
  });

  const beforeSubmit = (values: Record<string, unknown>) => ({
    section_id: String(values.section_id || FAVORITES_ID),
    title: String(values.title ?? "").trim(),
    desc: String(values.desc ?? "").trim(),
    mark: String(values.mark ?? "").trim(),
    url: String(values.url ?? "").trim(),
    tone: String(values.tone ?? "teal"),
  });

  return (
    <div className="page">
      <CabinX
        api={api}
        columns={columns}
        pageTitle="导航配置"
        editorTitle="导航入口"
        rowKey="id"
        formType="M"
        formatRecordForEdit={formatRecordForEdit}
        beforeSubmit={beforeSubmit}
        extraHeaderActions={
          <Button
            variant="outlined"
            color="default"
            icon={<IconPlus />}
            onClick={() => setSectionOpen(true)}
          >
            新增分类
          </Button>
        }
      />
      <SectionModal
        open={sectionOpen}
        onClose={() => setSectionOpen(false)}
        onSubmit={async (title, sortOrder) => {
          await addNavSection(title, sortOrder);
          message.success("分类已添加");
          setRefreshKey((k) => k + 1);
        }}
      />
    </div>
  );
};

/** @deprecated 使用 NavConfigPage */
export const NavBookmarksPage = NavConfigPage;
