import { describe, expect, it } from "vitest";
import { parseTablePagination, parseTableSort } from "@/lib/table-query";

describe("table URL parameters", () => {
  it("normalizes invalid pagination values", () => {
    expect(parseTablePagination({ page: "-3", pageSize: "999" })).toEqual({
      page: 1,
      pageSize: 20
    });
    expect(parseTablePagination({ page: "4", pageSize: "50" })).toEqual({
      page: 4,
      pageSize: 50
    });
  });

  it("allows only explicit sortable columns", () => {
    expect(
      parseTableSort(
        { sort: "password", order: "asc" },
        ["name", "createdAt"] as const,
        "createdAt"
      )
    ).toEqual({ sort: "createdAt", order: "asc" });
  });
});
