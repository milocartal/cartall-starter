export function parseTablePagination(params: {
  page?: string;
  pageSize?: string;
}) {
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const requestedSize = Number.parseInt(params.pageSize ?? "20", 10);
  const pageSize = [5, 10, 15, 20, 30, 40, 50, 100].includes(requestedSize)
    ? requestedSize
    : 20;
  return { page, pageSize };
}

export function parseTableSort<const T extends readonly string[]>(
  params: { sort?: string; order?: string },
  allowed: T,
  fallback: T[number]
) {
  const sort = allowed.includes(params.sort ?? "")
    ? (params.sort as T[number])
    : fallback;
  const order = params.order === "asc" ? "asc" : "desc";
  return { sort, order } as const;
}
