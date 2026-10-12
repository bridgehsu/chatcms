import { useMemo, useState } from "react";
import { App as AntdApp, AutoComplete, Form, Switch } from "antd";
import { DeleteOutlined, EditOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { invoke } from "@/hooks/useTauri";
import type { ScriptPackage, ScriptPackageDetail, ScriptPackagePage } from "@/types";
import CabinX, { ActionOverflow, type CabinXColumn } from "@/components/CabinX";
import { NotesClip } from "@/components/NotesClip";
import { formatTime } from "@/utils/time";
import {
  collectPlatforms,
  mergePlatformOptions,
  normalizeScriptCode,
} from "@/utils/scriptCode";

export const ScriptsPage = () => {
  const navigate = useNavigate();
  const { modal, message } = AntdApp.useApp();
  const [refreshKey, setRefreshKey] = useState(0);
  const [platformOptions, setPlatformOptions] = useState<string[]>([]);

  const api = useMemo(
    () => ({
      paging: async (params: any) => {
        void refreshKey;
        const result = await invoke<ScriptPackagePage>("script_pkg_list_page", {
          query: params?.name?.trim() || null,
          page: params?.pageNum ?? 1,
          pageSize: params?.pageSize ?? 10,
        });
        setPlatformOptions((prev) =>
          mergePlatformOptions(prev, collectPlatforms(result.items)),
        );
        return {
          list: result.items,
          total: result.total,
          pageNum: result.page,
          pageSize: result.page_size,
        };
      },
      add: async (data: {
        code?: string;
        name?: string;
        platform?: string;
        notes?: string;
      }) => {
        const detail = await invoke<ScriptPackageDetail>("script_pkg_create", {
          code: normalizeScriptCode(String(data.code ?? "").trim()),
          name: String(data.name ?? "").trim(),
          platform: data.platform?.trim() || null,
          notes: data.notes?.trim() || null,
        });
        navigate(`/scripts/${detail.package.id}/edit`);
        return detail;
      },
      del: async (id: string | number) =>
        invoke("script_pkg_remove", { id: String(id) }),
    }),
    [refreshKey, navigate],
  );

  const columns: CabinXColumn<ScriptPackage>[] = useMemo(
    () => [
      {
        title: "平台",
        dataIndex: "platform",
        key: "platform",
        fixed: "left",
        width: 120,
        ellipsis: true,
        search: {
          name: "name",
          label: "关键词",
          type: "input",
          placeholder: "搜索名称、平台、编码…",
        },
        editor: {
          name: "platform",
          label: "平台",
          type: "input",
          order: 0,
          renderFormItem: () => (
            <Form.Item name="platform" label="平台">
              <AutoComplete
                options={platformOptions.map((p) => ({ value: p }))}
                placeholder="如：BOSS直聘"
                filterOption={(input, option) =>
                  (option?.value ?? "")
                    .toLowerCase()
                    .includes(input.trim().toLowerCase())
                }
              />
            </Form.Item>
          ),
        },
        render: (platform: string) =>
          platform?.trim() ? (
            platform
          ) : (
            <span className="model-status-idle">—</span>
          ),
      },
      {
        title: "名称",
        dataIndex: "name",
        key: "name",
        width: 168,
        ellipsis: true,
        editor: {
          name: "name",
          label: "名称",
          type: "input",
          order: 1,
          placeholder: "如：BOSS直聘·打招呼",
          rules: [{ required: true, message: "请输入名称" }],
        },
        render: (name: string) => (
          <span className="model-table__name">{name}</span>
        ),
      },
      {
        title: "编码",
        dataIndex: "code",
        key: "code",
        width: 168,
        ellipsis: true,
        editor: {
          name: "code",
          label: "编码",
          type: "input",
          order: 2,
          placeholder: "如：JOB_BOSS_GREET",
          rules: [{ required: true, message: "请输入编码" }],
        },
      },
      {
        title: "备注",
        dataIndex: "notes",
        key: "notes",
        width: 220,
        ellipsis: true,
        editor: {
          name: "notes",
          label: "备注",
          type: "textarea",
          order: 3,
          rows: 5,
          placeholder: "可选",
        },
        render: (notes: string) => <NotesClip text={notes} />,
      },
      {
        title: "状态",
        dataIndex: "enabled",
        key: "enabled",
        width: 80,
        render: (enabled: boolean, record: ScriptPackage) => (
          <span onClick={(e) => e.stopPropagation()}>
            <Switch
              size="small"
              checked={enabled}
              onChange={async (checked) => {
                try {
                  await invoke("script_pkg_set_enabled", {
                    id: record.id,
                    enabled: checked,
                  });
                  setRefreshKey((k) => k + 1);
                } catch (err) {
                  message.error(String(err) || "切换状态失败");
                }
              }}
            />
          </span>
        ),
      },
      {
        title: "更新",
        dataIndex: "updated_at",
        key: "updated_at",
        width: 140,
        render: (ms: number) => formatTime(ms),
      },
    ],
    [platformOptions, message],
  );

  return (
    <div className="page page-scroll">
      <CabinX
        api={api}
        columns={columns}
        pageTitle="插件脚本"
        editorTitle="脚本"
        rowKey="id"
        formType="M"
        editorWidth={480}
        showActionColumn
        actionColumnWidth={100}
        beforeSubmit={(values) => ({
          ...values,
          code: normalizeScriptCode(String(values.code ?? "")),
          name: String(values.name ?? "").trim(),
          platform: String(values.platform ?? "").trim() || null,
          notes: String(values.notes ?? "").trim() || null,
        })}
        onRowClick={(record) => navigate(`/scripts/${record.id}/edit`)}
        actionColumnRender={(record) => (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionOverflow
              items={[
                {
                  key: "edit",
                  label: "编辑",
                  icon: <EditOutlined />,
                  onClick: () => navigate(`/scripts/${record.id}/edit`),
                },
                {
                  key: "delete",
                  label: "删除",
                  icon: <DeleteOutlined />,
                  danger: true,
                  onClick: () => {
                    modal.confirm({
                      title: "删除脚本",
                      content: `确定删除「${record.name}」？此操作不可恢复。`,
                      okText: "删除",
                      okButtonProps: { danger: true },
                      cancelText: "取消",
                      onOk: async () => {
                        try {
                          await invoke("script_pkg_remove", {
                            id: record.id,
                          });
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
