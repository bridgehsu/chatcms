import { useMemo, useState } from "react";
import { Tag } from "antd";
import { invoke } from "@/hooks/useTauri";
import CabinX, { type CabinXColumn } from "@/components/CabinX";
import { formatTime } from "@/utils/time";
import { slicePage } from "@/utils/paging";
import type { TagItem } from "@/components/TagSelect";

const COLOR_PRESETS = [
  { label: "默认", value: "" },
  { label: "玫瑰", value: "#e11d48" },
  { label: "琥珀", value: "#d97706" },
  { label: "翠绿", value: "#059669" },
  { label: "天蓝", value: "#0284c7" },
  { label: "紫罗兰", value: "#7c3aed" },
];

export const TagsPage = () => {
  const [refreshKey, setRefreshKey] = useState(0);

  const api = useMemo(
    () => ({
      paging: async (params: {
        keyword?: string;
        pageNum?: number;
        pageSize?: number;
      }) => {
        void refreshKey;
        let list = await invoke<TagItem[]>("tag_list");
        if (params?.keyword?.trim()) {
          const q = params.keyword.trim().toLowerCase();
          list = list.filter((t) =>
            [t.name, t.notes ?? "", t.color ?? ""]
              .join(" ")
              .toLowerCase()
              .includes(q),
          );
        }
        return slicePage(list, params);
      },
      add: async (data: { name?: string; color?: string; notes?: string }) => {
        const item = await invoke<TagItem>("tag_add", {
          name: String(data.name ?? "").trim(),
          color: data.color?.trim() || null,
          notes: data.notes?.trim() || null,
        });
        setRefreshKey((k) => k + 1);
        return item;
      },
      edit: async (data: {
        id: string;
        name?: string;
        color?: string;
        notes?: string;
      }) => {
        const { id, ...rest } = data;
        const item = await invoke<TagItem>("tag_update", {
          id,
          name: rest.name?.trim(),
          color: rest.color?.trim() ?? "",
          notes: rest.notes?.trim() ?? "",
        });
        setRefreshKey((k) => k + 1);
        return item;
      },
      del: async (id: string | number) => {
        await invoke("tag_remove", { id: String(id) });
        setRefreshKey((k) => k + 1);
      },
    }),
    [refreshKey],
  );

  const formatRecordForEdit = (record: TagItem) => ({
    name: record.name,
    color: record.color ?? "",
    notes: record.notes ?? "",
  });

  const columns: CabinXColumn<TagItem>[] = useMemo(
    () => [
      {
        title: "标签",
        dataIndex: "name",
        key: "name",
        search: {
          name: "keyword",
          label: "关键词",
          type: "input",
          placeholder: "搜索标签名、备注…",
        },
        editor: {
          name: "name",
          label: "名称",
          type: "input",
          rules: [{ required: true, message: "请输入标签名" }],
          placeholder: "如：选题、春节档",
        },
        render: (name: string, record: TagItem) => (
          <Tag color={record.color || undefined}>{name}</Tag>
        ),
      },
      {
        title: "颜色",
        dataIndex: "color",
        key: "color",
        width: 120,
        editor: {
          name: "color",
          label: "颜色",
          type: "select",
          options: COLOR_PRESETS,
          initialValue: "",
        },
        render: (c: string) =>
          c ? (
            <span className="model-table__mono" style={{ color: c }}>
              {c}
            </span>
          ) : (
            "—"
          ),
      },
      {
        title: "备注",
        dataIndex: "notes",
        key: "notes",
        editor: {
          name: "notes",
          label: "备注",
          type: "textarea",
          rows: 3,
          placeholder: "可选说明",
        },
        render: (n: string) => n || "—",
      },
      {
        title: "更新",
        dataIndex: "updatedAt",
        key: "updatedAt",
        width: 150,
        render: (t: number) => (
          <span className="model-table__mono">{formatTime(t)}</span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="page">
      <CabinX
        api={api}
        columns={columns}
        pageTitle="标签管理"
        editorTitle="标签"
        rowKey="id"
        formType="M"
        editorWidth={440}
        formatRecordForEdit={formatRecordForEdit}
      />
    </div>
  );
};
