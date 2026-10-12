/** 脚本包编码：仅大写字母、数字、下划线 */
export const normalizeScriptCode = (raw: string): string =>
  raw.toUpperCase().replace(/[^A-Z0-9_]/g, "");

/** 从列表项提取去重排序后的平台名 */
export const collectPlatforms = (
  items: { platform?: string | null }[],
): string[] =>
  Array.from(
    new Set(
      items
        .map((i) => i.platform?.trim())
        .filter((p): p is string => !!p),
    ),
  ).sort();

/** 合并已有平台选项与新一批 */
export const mergePlatformOptions = (
  prev: string[],
  next: string[],
): string[] => Array.from(new Set([...prev, ...next])).sort();
