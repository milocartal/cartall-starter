"use client";

import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { CopyButton } from "@/components/design-system";
import type { RouterOutputs } from "@/trpc/react";

type AuditRow = RouterOutputs["audit"]["list"]["items"][number];

const columns: ColumnDef<AuditRow>[] = [
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Date" />
    ),
    cell: ({ row }) => row.original.createdAt.toLocaleString("fr-FR")
  },
  {
    id: "actor",
    accessorFn: (row) => row.actor?.name ?? "Système",
    header: "Acteur",
    enableSorting: false
  },
  {
    accessorKey: "action",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Action" />
    ),
    cell: ({ row }) => <code className="text-xs">{row.original.action}</code>
  },
  {
    accessorKey: "resourceType",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Ressource" />
    )
  },
  {
    accessorKey: "resourceId",
    header: "Identifiant",
    cell: ({ row }) =>
      row.original.resourceId ? (
        <div className="flex items-center gap-2">
          <code className="max-w-40 truncate text-xs">
            {row.original.resourceId}
          </code>
          <CopyButton value={row.original.resourceId} label="" />
        </div>
      ) : (
        "—"
      ),
    enableSorting: false
  },
  {
    accessorKey: "organizationId",
    header: "Organisation",
    cell: ({ row }) =>
      row.original.organizationId ? (
        <code className="text-xs">{row.original.organizationId}</code>
      ) : (
        "—"
      ),
    enableSorting: false
  }
];

export function AuditDataTable({
  data,
  page,
  pageSize,
  total,
  search,
  resourceType,
  sorting
}: {
  data: AuditRow[];
  page: number;
  pageSize: number;
  total: number;
  search?: string;
  resourceType?: string;
  sorting: SortingState;
}) {
  return (
    <DataTable
      data={data}
      columns={columns}
      getRowId={(row) => row.id}
      searchColumn="action"
      searchPlaceholder="Action, ressource ou identifiant…"
      initialSearch={search}
      initialPage={page}
      initialPageSize={pageSize}
      initialSorting={sorting}
      pageCount={Math.max(1, Math.ceil(total / pageSize))}
      rowCount={total}
      serverSide
      syncUrl
      exportFileName="journal-audit.csv"
      preferenceKey="admin-audit"
      filters={[
        {
          key: "resourceType",
          label: "Ressource",
          value: resourceType,
          options: [
            { label: "Utilisateur", value: "user" },
            { label: "Article", value: "article" },
            { label: "Organisation", value: "organization" },
            { label: "Membre", value: "member" },
            { label: "Invitation", value: "invitation" },
            { label: "Équipe", value: "team" },
            { label: "Session", value: "session" }
          ]
        }
      ]}
    />
  );
}
