import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { Select } from "antd";
import { invoke } from "@/hooks/useTauri";

export type TagItem = {
  id: string;
  name: string;
  color?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
};

type Props = {
  value?: string[];
  onChange?: (names: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  /** 允许输入新标签（保存时会写入标签库） */
  creatable?: boolean;
  style?: CSSProperties;
};

/** 跨页标签选择：选项来自标签管理；可新建名称 */
export const TagSelect = ({
  value,
  onChange,
  placeholder = "选择或输入标签",
  disabled,
  creatable = true,
  style,
}: Props) => {
  const [options, setOptions] = useState<{ label: string; value: string }[]>(
    [],
  );

  const reload = useCallback(async () => {
    try {
      const list = await invoke<TagItem[]>("tag_list");
      setOptions(list.map((t) => ({ label: t.name, value: t.name })));
    } catch {
      setOptions([]);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <Select
      mode={creatable ? "tags" : "multiple"}
      allowClear
      showSearch
      optionFilterProp="label"
      tokenSeparators={creatable ? [",", "，"] : undefined}
      placeholder={placeholder}
      options={options}
      value={value}
      onChange={(v) => onChange?.(v as string[])}
      disabled={disabled}
      style={{ width: "100%", ...style }}
      onDropdownVisibleChange={(open) => {
        if (open) void reload();
      }}
    />
  );
};

export default TagSelect;
