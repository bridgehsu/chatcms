import { Form, Input, Select } from "antd";
import type { FormInstance } from "antd/es/form";
import { TagSelect } from "@/components/TagSelect";
import {
  platformsForKind,
  type PublishKind,
} from "@/config/publishPlatforms";
import {
  KIND_FORM_OPTIONS,
  STATUS_FORM_OPTIONS,
} from "../types";
import { CreationSection } from "./CreationSection";
import {
  CoverPicker,
  ImagePicker,
  NoteFillBar,
  VideoPicker,
  type NoteItem,
} from "./LinkedAssetsField";

type Props = {
  form: FormInstance;
  disabled?: boolean;
};

const bodyTip = (kind: PublishKind) => {
  if (kind === "article") return "写文章正文，支持 Markdown…";
  if (kind === "video") return "口播稿 / 视频描述…";
  return "写动态文案（正文或图片至少有一项）…";
};

const headlineLabel = (kind: PublishKind) => {
  if (kind === "article") return "文章标题";
  if (kind === "video") return "视频标题";
  return "动态标题";
};

/** 顶栏属性；按类型露出符合平台习惯的字段分区 */
export const CreationForm = ({ form, disabled }: Props) => {
  const kind = (Form.useWatch("kind", form) || "dynamic") as PublishKind;
  const platformOptions = platformsForKind(kind).map((p) => ({
    label: p.label,
    value: p.id,
  }));

  const applyNote = (note: NoteItem) => {
    form.setFieldsValue({
      headline: note.title?.trim() || "",
      body: note.content ?? "",
      noteIds: [note.id],
    });
  };

  const showImages = kind !== "video";
  const showVideos = kind !== "article";
  const showArticleMeta = kind === "article";
  const showVideoMeta = kind === "video";

  return (
    <Form
      form={form}
      layout="vertical"
      disabled={disabled}
      className="creation-edit__form"
      requiredMark={false}
      initialValues={{
        kind: "dynamic",
        title: "",
        headline: "",
        status: "draft",
        media: [],
        tags: [],
        platforms: [],
        noteIds: [],
        imageIds: [],
        videoIds: [],
      }}
      onValuesChange={(changed) => {
        if ("kind" in changed) form.setFieldValue("platforms", []);
      }}
    >
      <div className="creation-edit__layout">
        <div className="creation-edit__meta" aria-label="发布设置">
          <Form.Item
            name="kind"
            label="类型"
            layout="horizontal"
            colon={false}
            rules={[{ required: true, message: "请选择类型" }]}
          >
            <Select options={KIND_FORM_OPTIONS} />
          </Form.Item>
          <Form.Item
            name="title"
            label="创作标题"
            layout="horizontal"
            colon={false}
            className="creation-edit__meta-title"
          >
            <Input placeholder="列表显示名，可选" maxLength={200} allowClear />
          </Form.Item>
          <Form.Item name="status" label="状态" layout="horizontal" colon={false}>
            <Select options={STATUS_FORM_OPTIONS} />
          </Form.Item>
          <Form.Item name="tags" label="标签" layout="horizontal" colon={false}>
            <TagSelect placeholder="选择或新建" />
          </Form.Item>
          <Form.Item name="platforms" label="平台" layout="horizontal" colon={false}>
            <Select
              mode="multiple"
              allowClear
              placeholder="可选"
              options={platformOptions}
              style={{ width: "100%" }}
              maxTagCount="responsive"
            />
          </Form.Item>
        </div>

        <div className="creation-edit__stack">
          {kind === "dynamic" ? (
            <div className="creation-edit__note-toolbar" aria-label="从笔记带入">
              <p className="creation-edit__note-toolbar-tip">
                选用笔记会写入<strong>动态标题</strong>与<strong>正文</strong>
                （创作标题不改）
              </p>
              <NoteFillBar disabled={disabled} onPick={applyNote} />
            </div>
          ) : null}

          {kind === "dynamic" ? (
            <details className="creation-sec creation-sec--fold">
              <summary>
                动态标题
                <span className="creation-sec--fold-tag">可选 · 仅小红书等</span>
              </summary>
              <div className="creation-sec__body">
                <p className="creation-sec__hint creation-sec__hint--inbody">
                  多数动态平台没有独立标题栏；有则填这里，发布时优先用此字段
                </p>
                <Form.Item name="headline" className="creation-sec__field">
                  <Input placeholder="动态标题（可选）" maxLength={200} allowClear />
                </Form.Item>
              </div>
            </details>
          ) : (
            <CreationSection
              title={headlineLabel(kind)}
              hint={
                kind === "article"
                  ? "发布到平台时的文章标题，建议填写"
                  : "发布到平台时的视频标题，建议填写"
              }
            >
              <Form.Item name="headline" className="creation-sec__field">
                <Input
                  placeholder={headlineLabel(kind)}
                  maxLength={200}
                  allowClear
                />
              </Form.Item>
            </CreationSection>
          )}

          <CreationSection
            title="内容"
            hint={
              kind === "dynamic"
                ? "动态正文；可与配图二选一或同时填写"
                : kind === "article"
                  ? "文章正文（Markdown）"
                  : "口播稿 / 视频描述"
            }
          >
            <Form.Item name="body" className="creation-sec__field">
              <Input.TextArea
                className="creation-edit__body"
                autoSize={{ minRows: 8, maxRows: 18 }}
                placeholder={bodyTip(kind)}
              />
            </Form.Item>
          </CreationSection>

          {showArticleMeta ? (
            <CreationSection title="文章" hint="摘要与封面，用于公众号等平台">
              <div className="creation-sec__grid">
                <Form.Item name="summary" label="摘要" className="creation-sec__span2">
                  <Input.TextArea
                    className="creation-edit__summary"
                    autoSize={{ minRows: 3, maxRows: 6 }}
                    placeholder="摘要（可选）"
                  />
                </Form.Item>
                <Form.Item
                  name="coverUrl"
                  label="封面"
                  className="creation-sec__span2"
                >
                  <CoverPicker disabled={disabled} />
                </Form.Item>
              </div>
            </CreationSection>
          ) : null}

          {showImages ? (
            <CreationSection
              title="图片"
              hint={
                kind === "dynamic"
                  ? "图文动态主配图；与下方短视频一般二选一"
                  : "配图；也可在上方选作封面"
              }
            >
              <Form.Item name="imageIds" noStyle>
                <ImagePicker />
              </Form.Item>
              <details className="creation-sec__manual">
                <summary>手填图片链接</summary>
                <Form.Item name="media" className="creation-sec__field">
                  <Select
                    mode="tags"
                    tokenSeparators={[",", "，", " "]}
                    placeholder="回车添加图片 URL"
                    open={false}
                    style={{ width: "100%" }}
                  />
                </Form.Item>
              </details>
            </CreationSection>
          ) : null}

          {showVideos ? (
            <CreationSection
              title="视频"
              hint={
                kind === "video"
                  ? "成片（必填感）；点 + 本地上传或从工厂选择"
                  : "短视频可选；与上方配图一般二选一"
              }
            >
              <Form.Item name="videoIds" noStyle>
                <VideoPicker />
              </Form.Item>
              {kind === "video" ? (
                <details className="creation-sec__manual">
                  <summary>手填视频链接</summary>
                  <Form.Item name="media" className="creation-sec__field">
                    <Select
                      mode="tags"
                      tokenSeparators={[",", "，", " "]}
                      placeholder="回车添加视频 URL"
                      open={false}
                      style={{ width: "100%" }}
                    />
                  </Form.Item>
                </details>
              ) : null}
            </CreationSection>
          ) : null}

          {showVideoMeta ? (
            <CreationSection title="发布信息" hint="简介与封面，用于各视频平台">
              <div className="creation-sec__grid">
                <Form.Item name="summary" label="简介" className="creation-sec__span2">
                  <Input.TextArea
                    className="creation-edit__summary"
                    autoSize={{ minRows: 3, maxRows: 6 }}
                    placeholder="简介（可选）"
                  />
                </Form.Item>
                <Form.Item
                  name="coverUrl"
                  label="封面"
                  className="creation-sec__span2"
                >
                  <CoverPicker disabled={disabled} />
                </Form.Item>
              </div>
            </CreationSection>
          ) : null}
        </div>
      </div>
    </Form>
  );
};
