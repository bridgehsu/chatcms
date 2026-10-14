import { useCallback, useEffect, useRef, useState } from "react";
import { App as AntdApp, Input, Modal } from "antd";
import { Link } from "react-router-dom";
import { convertFileSrc, invoke } from "@/hooks/useTauri";
import type { GeneratedImage } from "@/views/images/types";
import type { GeneratedVideo } from "@/views/videos/types";

export type NoteItem = {
  id: string;
  title: string;
  content: string;
  icon?: string;
};

type IdPickerProps = {
  value?: string[];
  onChange?: (ids: string[]) => void;
  disabled?: boolean;
};

const snippet = (text: string) => {
  const t = text.replace(/[#>*_`\n]/g, " ").replace(/\s+/g, " ").trim();
  return t.length > 72 ? `${t.slice(0, 72)}…` : t;
};

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const i = result.indexOf(",");
      resolve(i >= 0 ? result.slice(i + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error("读取文件失败"));
    reader.readAsDataURL(file);
  });

export const ImagePicker = ({
  value: ids = [],
  onChange,
  disabled,
}: IdPickerProps) => {
  const { message } = AntdApp.useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<GeneratedImage[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const list = await invoke<GeneratedImage[]>("image_list");
    setItems(list);
    const next: Record<string, string> = {};
    await Promise.all(
      list.map(async (img) => {
        try {
          next[img.id] = await invoke<string>("image_data_url", {
            path: img.path,
          });
        } catch {
          /* skip */
        }
      }),
    );
    setPreviews(next);
  }, []);

  useEffect(() => {
    void load().catch(() => undefined);
  }, [load]);

  const selected = items.filter((i) => ids.includes(i.id));
  const openModal = () => {
    setDraft(ids);
    setOpen(true);
  };

  const onPickLocal = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!list.length) {
      message.warning("请选择图片文件");
      return;
    }
    setUploading(true);
    try {
      const createdIds: string[] = [];
      for (const file of list) {
        const dataBase64 = await fileToBase64(file);
        const item = await invoke<GeneratedImage>("image_upload", {
          dataBase64,
          filename: file.name,
          contentType: file.type || null,
        });
        createdIds.push(item.id);
      }
      await load();
      onChange?.([...ids, ...createdIds.filter((id) => !ids.includes(id))]);
      message.success(createdIds.length > 1 ? `已上传 ${createdIds.length} 张` : "已上传");
    } catch (e) {
      message.error(String(e) || "上传失败");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="creation-block">
      <div className="creation-block__head creation-block__head--actions">
        <button
          type="button"
          className="creation-block__link"
          disabled={disabled || uploading}
          onClick={openModal}
        >
          从工厂选择
        </button>
        <Link className="creation-block__link" to="/images">
          去图片工厂
        </Link>
      </div>
      <div className="creation-block__thumbs">
        {selected.map((img) => (
          <div key={img.id} className="creation-block__thumb">
            {previews[img.id] ? (
              <img src={previews[img.id]} alt={img.prompt || ""} />
            ) : (
              <span>…</span>
            )}
            {disabled ? null : (
              <button
                type="button"
                className="creation-pick__x"
                onClick={() => onChange?.(ids.filter((x) => x !== img.id))}
                aria-label="移除"
              >
                ×
              </button>
            )}
          </div>
        ))}
        {disabled ? null : (
          <button
            type="button"
            className="creation-block__add"
            disabled={uploading}
            title="本地上传"
            aria-label="本地上传图片"
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? "…" : "+"}
          </button>
        )}
      </div>
      {!selected.length ? (
        <p className="creation-block__hint">点 + 本地上传，或从工厂选择</p>
      ) : null}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => void onPickLocal(e.target.files)}
      />
      <Modal
        title="从图片工厂选择"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => {
          onChange?.(draft);
          setOpen(false);
        }}
        okText="确定"
        cancelText="取消"
        width={640}
      >
        {items.length ? (
          <div className="creation-pick__grid">
            {items.map((img) => {
              const on = draft.includes(img.id);
              return (
                <button
                  key={img.id}
                  type="button"
                  className={`creation-pick__cell${on ? " is-on" : ""}`}
                  onClick={() =>
                    setDraft((prev) =>
                      prev.includes(img.id)
                        ? prev.filter((x) => x !== img.id)
                        : [...prev, img.id],
                    )
                  }
                >
                  {previews[img.id] ? (
                    <img src={previews[img.id]} alt={img.prompt || ""} />
                  ) : (
                    <span>{img.prompt || img.id.slice(0, 6)}</span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="creation-pick__empty">
            图片工厂还是空的，
            <Link to="/images">去创作</Link>
          </p>
        )}
      </Modal>
    </div>
  );
};

export const VideoPicker = ({
  value: ids = [],
  onChange,
  disabled,
}: IdPickerProps) => {
  const { message } = AntdApp.useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<GeneratedVideo[]>([]);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const list = await invoke<GeneratedVideo[]>("video_list");
    setItems(list);
  }, []);

  useEffect(() => {
    void load().catch(() => undefined);
  }, [load]);

  const src = (path: string) => {
    try {
      return convertFileSrc(path);
    } catch {
      return "";
    }
  };

  const selected = items.filter((i) => ids.includes(i.id));
  const openModal = () => {
    setDraft(ids);
    setOpen(true);
  };

  const onPickLocal = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).filter((f) => f.type.startsWith("video/"));
    if (!list.length) {
      message.warning("请选择视频文件");
      return;
    }
    setUploading(true);
    try {
      const createdIds: string[] = [];
      for (const file of list) {
        const dataBase64 = await fileToBase64(file);
        const item = await invoke<GeneratedVideo>("video_upload", {
          dataBase64,
          filename: file.name,
          contentType: file.type || null,
        });
        createdIds.push(item.id);
      }
      await load();
      onChange?.([...ids, ...createdIds.filter((id) => !ids.includes(id))]);
      message.success(createdIds.length > 1 ? `已上传 ${createdIds.length} 个` : "已上传");
    } catch (e) {
      message.error(String(e) || "上传失败");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="creation-block">
      <div className="creation-block__head creation-block__head--actions">
        <button
          type="button"
          className="creation-block__link"
          disabled={disabled || uploading}
          onClick={openModal}
        >
          从工厂选择
        </button>
        <Link className="creation-block__link" to="/videos">
          去视频工厂
        </Link>
      </div>
      <div className="creation-block__thumbs">
        {selected.map((v) => (
          <div key={v.id} className="creation-block__thumb creation-block__thumb--video">
            {src(v.path) ? (
              <video src={src(v.path)} muted playsInline />
            ) : (
              <span>…</span>
            )}
            {disabled ? null : (
              <button
                type="button"
                className="creation-pick__x"
                onClick={() => onChange?.(ids.filter((x) => x !== v.id))}
                aria-label="移除"
              >
                ×
              </button>
            )}
          </div>
        ))}
        {disabled ? null : (
          <button
            type="button"
            className="creation-block__add"
            disabled={uploading}
            title="本地上传"
            aria-label="本地上传视频"
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? "…" : "+"}
          </button>
        )}
      </div>
      {!selected.length ? (
        <p className="creation-block__hint">点 + 本地上传，或从工厂选择</p>
      ) : null}
      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        multiple
        hidden
        onChange={(e) => void onPickLocal(e.target.files)}
      />
      <Modal
        title="从视频工厂选择"
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => {
          onChange?.(draft);
          setOpen(false);
        }}
        okText="确定"
        cancelText="取消"
        width={640}
      >
        {items.length ? (
          <div className="creation-pick__grid">
            {items.map((v) => {
              const on = draft.includes(v.id);
              const url = src(v.path);
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`creation-pick__cell${on ? " is-on" : ""}`}
                  onClick={() =>
                    setDraft((prev) =>
                      prev.includes(v.id)
                        ? prev.filter((x) => x !== v.id)
                        : [...prev, v.id],
                    )
                  }
                >
                  {url ? (
                    <video src={url} muted playsInline />
                  ) : (
                    <span>{v.prompt || "视频"}</span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="creation-pick__empty">
            视频工厂还是空的，
            <Link to="/videos">去创作</Link>
          </p>
        )}
      </Modal>
    </div>
  );
};

/** 封面：工厂选一张图，或手填 URL */
export const CoverPicker = ({
  value = "",
  onChange,
  disabled,
}: {
  value?: string;
  onChange?: (url: string) => void;
  disabled?: boolean;
}) => {
  const [items, setItems] = useState<GeneratedImage[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void invoke<GeneratedImage[]>("image_list")
      .then(async (list) => {
        setItems(list);
        const next: Record<string, string> = {};
        await Promise.all(
          list.map(async (img) => {
            try {
              next[img.id] = await invoke<string>("image_data_url", {
                path: img.path,
              });
            } catch {
              /* skip */
            }
          }),
        );
        setPreviews(next);
      })
      .catch(() => undefined);
  }, []);

  const previewSrc = (() => {
    if (!value) return "";
    if (value.startsWith("data:") || value.startsWith("http") || value.startsWith("asset:")) {
      return value;
    }
    try {
      return convertFileSrc(value);
    } catch {
      return value;
    }
  })();

  return (
    <div className="creation-cover">
      {previewSrc ? (
        <div className="creation-cover__preview">
          <img src={previewSrc} alt="封面" />
          {disabled ? null : (
            <button
              type="button"
              className="creation-pick__x"
              onClick={() => onChange?.("")}
              aria-label="清除封面"
            >
              ×
            </button>
          )}
        </div>
      ) : null}
      <div className="creation-block__actions">
        <button
          type="button"
          className="creation-block__link"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          从工厂选封面
        </button>
        <Link className="creation-block__link" to="/images">
          去图片工厂
        </Link>
      </div>
      <Input
        value={value}
        disabled={disabled}
        placeholder="或手填封面 URL / 本地路径"
        allowClear
        onChange={(e) => onChange?.(e.target.value)}
        style={{ marginTop: 8 }}
      />
      <Modal
        title="选择封面"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={640}
      >
        {items.length ? (
          <div className="creation-pick__grid">
            {items.map((img) => (
              <button
                key={img.id}
                type="button"
                className="creation-pick__cell"
                onClick={() => {
                  const url = previews[img.id] || convertFileSrc(img.path);
                  onChange?.(url);
                  setOpen(false);
                }}
              >
                {previews[img.id] ? (
                  <img src={previews[img.id]} alt={img.prompt || ""} />
                ) : (
                  <span>{img.prompt || img.id.slice(0, 6)}</span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <p className="creation-pick__empty">
            图片工厂还是空的，
            <Link to="/images">去创作</Link>
          </p>
        )}
      </Modal>
    </div>
  );
};

/** 从内容管理选一篇：笔记标题→动态标题，正文→内容 */
export const NoteFillBar = ({
  disabled,
  onPick,
}: {
  disabled?: boolean;
  onPick: (note: NoteItem) => void;
}) => {
  const [items, setItems] = useState<NoteItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void invoke<{ notes: NoteItem[] }>("notes_list")
      .then((b) => setItems(b.notes ?? []))
      .catch(() => undefined);
  }, []);

  return (
    <div className="creation-block__actions">
      <button
        type="button"
        className="creation-block__link"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        选用笔记
      </button>
      <Link className="creation-block__link" to="/content">
        去创作
      </Link>
      <Modal
        title="选择笔记"
        open={open}
        onCancel={() => setOpen(false)}
        footer={null}
        width={520}
      >
        {items.length ? (
          <div className="creation-pick__note-list">
            {items.map((n) => (
              <button
                key={n.id}
                type="button"
                className="creation-pick__note-opt"
                onClick={() => {
                  onPick(n);
                  setOpen(false);
                }}
              >
                <strong>
                  {n.icon || "📄"} {n.title?.trim() || "无标题"}
                </strong>
                {snippet(n.content) ? <p>{snippet(n.content)}</p> : null}
              </button>
            ))}
          </div>
        ) : (
          <p className="creation-pick__empty">
            内容管理还是空的，
            <Link to="/content">去创作</Link>
          </p>
        )}
      </Modal>
    </div>
  );
};
