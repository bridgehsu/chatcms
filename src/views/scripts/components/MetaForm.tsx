import { AutoComplete, Input, Select } from "antd";
import { normalizeScriptCode } from "@/utils/scriptCode";

type Props = {
  platform: string;
  name: string;
  code: string;
  entryPath: string;
  notes: string;
  platformOptions: string[];
  entryOptions: { value: string; label: string }[];
  onPlatformChange: (v: string) => void;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onEntryPathChange: (v: string) => void;
  onNotesChange: (v: string) => void;
};

/** 脚本包基本信息表单 */
export const MetaForm = ({
  platform,
  name,
  code,
  entryPath,
  notes,
  platformOptions,
  entryOptions,
  onPlatformChange,
  onNameChange,
  onCodeChange,
  onEntryPathChange,
  onNotesChange,
}: Props) => (
  <section className="script-pkg-block">
    <h4 className="script-pkg-block__label">基本信息</h4>
    <div className="script-pkg-side__fields">
      <div className="script-pkg-field">
        <label className="script-pkg-field__label">平台</label>
        <AutoComplete
          value={platform}
          options={platformOptions.map((p) => ({ value: p }))}
          onChange={onPlatformChange}
          placeholder="如 BOSS直聘"
          filterOption={(input, option) =>
            (option?.value ?? "")
              .toLowerCase()
              .includes(input.trim().toLowerCase())
          }
        />
      </div>
      <div className="script-pkg-field">
        <label className="script-pkg-field__label">名称</label>
        <Input
          value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder="脚本名称"
        />
      </div>
      <div className="script-pkg-field">
        <label className="script-pkg-field__label">编码</label>
        <Input
          value={code}
          className="script-pkg-field__mono"
          placeholder="如 JOB_BOSS_GREET"
          onChange={(e) => onCodeChange(normalizeScriptCode(e.target.value))}
        />
      </div>
      <div className="script-pkg-field">
        <label className="script-pkg-field__label">入口文件</label>
        <Select
          value={entryPath}
          options={entryOptions}
          onChange={onEntryPathChange}
          style={{ width: "100%" }}
        />
      </div>
      <div className="script-pkg-field">
        <label className="script-pkg-field__label">备注</label>
        <Input.TextArea
          rows={3}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="可选说明"
          className="script-pkg-field__notes"
        />
      </div>
    </div>
  </section>
);

export default MetaForm;
