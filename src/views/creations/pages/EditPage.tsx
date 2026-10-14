import { useCallback, useEffect, useState } from "react";
import { App as AntdApp, Form } from "antd";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageShell } from "@/layout/components/PageShell";
import { invoke } from "@/hooks/useTauri";
import {
  platformsForKind,
  type PublishKind,
} from "@/config/publishPlatforms";
import { CreationForm } from "../components/CreationForm";
import type { CreationItem } from "../types";

export type CreationFormValues = {
  kind: PublishKind;
  title: string;
  headline?: string;
  body: string;
  summary?: string;
  coverUrl?: string;
  media?: string[];
  tags?: string[];
  platforms?: string[];
  noteIds?: string[];
  imageIds?: string[];
  videoIds?: string[];
  status: string;
};

const toPayload = (values: CreationFormValues) => {
  const kind = values.kind || "dynamic";
  const allowed = new Set(platformsForKind(kind).map((p) => p.id));
  return {
    kind,
    title: String(values.title ?? "").trim(),
    headline: String(values.headline ?? "").trim(),
    body: String(values.body ?? "").trim(),
    summary: kind === "dynamic" ? "" : String(values.summary ?? "").trim(),
    coverUrl: kind === "dynamic" ? "" : String(values.coverUrl ?? "").trim(),
    media: values.media ?? [],
    tags: values.tags ?? [],
    platforms: (values.platforms ?? []).filter((id) => allowed.has(id)),
    noteIds: values.noteIds ?? [],
    imageIds: values.imageIds ?? [],
    videoIds: values.videoIds ?? [],
    status: String(values.status || "draft"),
  };
};

/** 新增 / 编辑创作 · 独立页面（非弹窗） */
export const CreationsEditPage = () => {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm<CreationFormValues>();
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (isNew) {
      form.setFieldsValue({
        kind: "dynamic",
        title: "",
        headline: "",
        body: "",
        summary: "",
        coverUrl: "",
        media: [],
        tags: [],
        platforms: [],
        noteIds: [],
        imageIds: [],
        videoIds: [],
        status: "draft",
      });
      setLoading(false);
      setMissing(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    void invoke<CreationItem>("creation_get", { id })
      .then((item) => {
        if (cancelled) return;
        form.setFieldsValue({
          kind: item.kind,
          title: item.title,
          headline: item.headline ?? "",
          body: item.body,
          summary: item.summary ?? "",
          coverUrl: item.coverUrl ?? "",
          media: item.media ?? [],
          tags: item.tags ?? [],
          platforms: item.platforms ?? [],
          noteIds: item.noteIds ?? [],
          imageIds: item.imageIds ?? [],
          videoIds: item.videoIds ?? [],
          status: item.status || "draft",
        });
        setMissing(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setMissing(true);
        message.error(String(err) || "加载失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [form, id, isNew, message]);

  const emitBusy = (busy: boolean) => {
    window.dispatchEvent(
      new CustomEvent("creation-edit:topbar-busy", { detail: { busy } }),
    );
  };

  const save = useCallback(async () => {
    try {
      const values = await form.validateFields();
      const payload = toPayload(values);
      if (!payload.title && !payload.headline && !payload.body) {
        message.warning("请填写创作标题、平台标题或正文");
        return;
      }
      setSaving(true);
      emitBusy(true);
      if (isNew) {
        await invoke("creation_add", payload);
        message.success("已创建");
      } else {
        await invoke("creation_update", { id, ...payload });
        message.success("已保存");
      }
      navigate("/creations");
    } catch (err) {
      if (err && typeof err === "object" && "errorFields" in err) return;
      message.error(String(err) || "保存失败");
    } finally {
      setSaving(false);
      emitBusy(false);
    }
  }, [form, id, isNew, message, navigate]);

  useEffect(() => {
    const onSave = () => void save();
    const onRequest = () => emitBusy(saving);
    window.addEventListener("creation-edit:save", onSave);
    window.addEventListener("creation-edit:topbar-request", onRequest);
    emitBusy(saving);
    return () => {
      window.removeEventListener("creation-edit:save", onSave);
      window.removeEventListener("creation-edit:topbar-request", onRequest);
    };
  }, [save, saving]);

  if (missing) {
    return (
      <PageShell>
        <div className="page creation-edit-page">
          <p className="creation-edit__missing">条目不存在或已删除</p>
          <Link className="creation-edit__back" to="/creations">
            ← 返回创作发布
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell scroll={false}>
      <div className="page creation-edit-page">
        {loading ? (
          <p className="creation-edit__loading">加载中…</p>
        ) : (
          <CreationForm form={form} disabled={saving} />
        )}
      </div>
    </PageShell>
  );
};
