/** CabinX 表格默认每页条数 */
export const DEFAULT_PAGE_SIZE = 20;

/** 前端列表切片分页（与 CabinX paging 约定对齐） */
export const slicePage = <T>(
  list: T[],
  params?: { pageNum?: number; pageSize?: number },
) => {
  const pageNum = Math.max(1, params?.pageNum ?? 1);
  const pageSize = Math.max(1, params?.pageSize ?? DEFAULT_PAGE_SIZE);
  const start = (pageNum - 1) * pageSize;
  return {
    list: list.slice(start, start + pageSize),
    total: list.length,
    pageNum,
    pageSize,
  };
};
