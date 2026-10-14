import { useMemo, useState } from "react";
import { App as AntdApp, Button, Tag } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { invoke } from "@/hooks/useTauri";
import CabinX, { ActionOverflow, type CabinXColumn } from "@/components/CabinX";
import { IconPlus } from "@/components/icons";
import { platformsForKind, type PublishKind } from "@/config/publishPlatforms";
import { formatTime } from "@/utils/time";
import { slicePage } from "@/utils/paging";
import {
  KIND_OPTIONS,
  STATUS_OPTIONS,
  kindLabel,
  statusColor,
  statusLabel,
  type CreationItem,
} from "./types";

const platformLabels = (kind: string, ids: string[]) => {
  const map = new Map(
    platformsForKind((kind as PublishKind) || "dynamic").map((p) => [
      p.id,
      p.label,
    ]),
  );
  return (ids ?? []).map((id) => map.get(id) ?? id);
};

export const CreationsPage = () => {
  const navigate = useNavigate();
  const { modal, message } = AntdApp.useApp();
  const [refreshKey, setRefreshKey] = useState(0);

  const api = useMemo(
    () => ({
      paging: async (params: {
        kind?: string;
        status?: string;
        keyword?: string;
        pageNum?: number;
        pageSize?: number;
      }) => {
        void refreshKey;
        let list = await invoke<CreationItem[]>("creation_list");
        if (params?.kind && params.kind !== "all") {
          list = list.filter((r) => r.kind === params.kind);
        }
        if (params?.status && params.status !== "all") {
          list = list.filter((r) => r.status === params.status);
        }
        if (params?.keyword?.trim()) {
          const q = params.keyword.trim().toLowerCase();
          list = list.filter((r) =>
            [r.title, r.body, r.summary, ...(r.tags ?? [])]
              .join(" ")
              .toLowerCase()
              .includes(q),
          );
        }
        return slicePage(list, params);
      },
    }),
    [refreshKey],
  );

  const columns: CabinXColumn<CreationItem>[] = useMemo(
    () => [
      {
        title: "类型",
        dataIndex: "kind",
        key: "kind",
        width: 88,
        search: {
          name: "kind",
          label: "类型",
          type: "select",
          options: KIND_OPTIONS,
          placeholder: "全部类型",
        },
        render: (k: string) => <Tag>{kindLabel(k)}</Tag>,
      },
      {
        title: "标题",
        dataIndex: "title",
        key: "title",
        search: {
          name: "keyword",
          label: "关键词",
          type: "input",
          placeholder: "搜索标题、正文、标签…",
        },
        render: (title: string, record: CreationItem) => (
          <>
            <span className="model-table__name">{title || "—"}</span>
            {record.summary ? (
              <div className="account-table__notes">{record.summary}</div>
            ) : null}
          </>
        ),
      },
      {
        title: "标签",
        dataIndex: "tags",
        key: "tags",
        width: 160,
        render: (tags: string[]) => {
          const list = tags ?? [];
          if (!list.length) return "—";
          return (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
              {list.slice(0, 4).map((t) => (
                <Tag key={t} style={{ marginInlineEnd: 0 }}>
                  {t}
                </Tag>
              ))}
              {list.length > 4 ? (
                <Tag style={{ marginInlineEnd: 0 }}>+{list.length - 4}</Tag>
              ) : null}
            </div>
          );
        },
      },
      {
        title: "平台",
        dataIndex: "platforms",
        key: "platforms",
        width: 180,
        render: (ids: string[], record: CreationItem) => {
          const labels = platformLabels(record.kind, ids);
          if (!labels.length) return "—";
          return labels.slice(0, 3).join("、") + (labels.length > 3 ? "…" : "");
        },
      },
      {
        title: "状态",
        dataIndex: "status",
        key: "status",
        width: 96,
        search: {
          name: "status",
          label: "状态",
          type: "select",
          options: STATUS_OPTIONS,
          placeholder: "全部状态",
        },
        render: (s: string) => (
          <Tag color={statusColor(s)}>{statusLabel(s)}</Tag>
        ),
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
        pageTitle="创作发布"
        rowKey="id"
        headerActions={
          <Button
            variant="outlined"
            color="primary"
            icon={<IconPlus />}
            onClick={() => navigate("/creations/new")}
          >
            新增
          </Button>
        }
        onRowClick={(record) => navigate(`/creations/${record.id}/edit`)}
        actionColumnWidth={100}
        actionColumnRender={(record) => (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionOverflow
              items={[
                {
                  key: "edit",
                  label: "编辑",
                  icon: <EditOutlined />,
                  onClick: () => navigate(`/creations/${record.id}/edit`),
                },
                {
                  key: "delete",
                  label: "删除",
                  icon: <DeleteOutlined />,
                  danger: true,
                  onClick: () => {
                    modal.confirm({
                      title: "删除创作",
                      content: `确定删除「${record.title || "未命名"}」？`,
                      okText: "删除",
                      okButtonProps: { danger: true },
                      cancelText: "取消",
                      onOk: async () => {
                        try {
                          await invoke("creation_remove", { id: record.id });
                          message.success("已删除");
                          setRefreshKey((k) => k + 1);
                        } catch (err) {
                          message.error(String(err) || "删除失败");
                          throw err;
                        }
                      },
                    });
                  },
                },
              ]}
            />
          </div>
        )}
      />
    </div>
  );
};

export { CreationsEditPage } from "./pages/EditPage";
