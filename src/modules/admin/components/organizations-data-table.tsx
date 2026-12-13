"use client";

import type { ColumnDef, SortingState } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { Checkbox } from "@/components/ui/checkbox";
import type { RouterOutputs } from "@/trpc/react";

type OrganizationRow =
  RouterOutputs["organization"]["adminList"]["items"][number];

const columns: ColumnDef<OrganizationRow>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Sélectionner la page"
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) =>
          table.toggleAllPageRowsSelected(Boolean(value))
        }
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Sélectionner ${row.original.name}`}
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
      />
    ),
    enableSorting: false,
    enableHiding: false
  },
  {
    accessorKey: "name",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Nom" />
    ),
    cell: ({ row }) => (
      <Link
        className="font-medium hover:underline"
        href={`/admin/organizations/${row.original.id}`}
      >
        {row.original.name}
      </Link>
    )
  },
  {
    accessorKey: "slug",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Slug" />
    )
  },
  {
    id: "members",
    accessorFn: (row) => row._count.members,
    header: "Membres",
    enableSorting: false
  },
  {
    id: "teams",
    accessorFn: (row) => row._count.teams,
    header: "Équipes",
    enableSorting: false
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Création" />
    ),
    cell: ({ row }) => row.original.createdAt.toLocaleDateString("fr-FR")
  }
];

export function OrganizationsDataTable({
  data,
  page,
  pageSize,
  total,
  search,
  sorting
}: {
  data: OrganizationRow[];
  page: number;
  pageSize: number;
  total: number;
  search?: string;
  sorting: SortingState;
}) {
  return (
    <DataTable
      data={data}
      columns={columns}
      getRowId={(row) => row.id}
      searchColumn="name"
      searchPlaceholder="Nom ou slug…"
      initialSearch={search}
      initialPage={page}
      initialPageSize={pageSize}
      initialSorting={sorting}
      pageCount={Math.max(1, Math.ceil(total / pageSize))}
      rowCount={total}
      serverSide
      syncUrl
      enableSelection
      exportFileName="organisations.csv"
      preferenceKey="admin-organizations"
    />
  );
}
