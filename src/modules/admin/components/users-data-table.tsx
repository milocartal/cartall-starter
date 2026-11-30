"use client";

import type { ColumnDef, SortingState } from "@tanstack/react-table";
import Link from "next/link";
import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { StatusBadge } from "@/components/design-system";
import { Checkbox } from "@/components/ui/checkbox";
import type { RouterOutputs } from "@/trpc/react";

type UserRow = RouterOutputs["user"]["list"]["items"][number];

const columns: ColumnDef<UserRow>[] = [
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
        href={`/admin/users/${row.original.id}`}
      >
        {row.original.name}
      </Link>
    )
  },
  {
    accessorKey: "email",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Email" />
    )
  },
  {
    accessorKey: "role",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Rôle" />
    ),
    cell: ({ row }) => row.original.role ?? "user"
  },
  {
    id: "status",
    header: "État",
    accessorFn: (row) => (row.banned ? "Banni" : "Actif"),
    cell: ({ row }) => (
      <StatusBadge status={row.original.banned ? "danger" : "success"}>
        {row.original.banned ? "Banni" : "Actif"}
      </StatusBadge>
    ),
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

export function UsersDataTable({
  data,
  page,
  pageSize,
  total,
  search,
  sorting
}: {
  data: UserRow[];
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
      searchPlaceholder="Nom ou email…"
      initialSearch={search}
      initialPage={page}
      initialPageSize={pageSize}
      initialSorting={sorting}
      pageCount={Math.max(1, Math.ceil(total / pageSize))}
      rowCount={total}
      serverSide
      syncUrl
      enableSelection
      exportFileName="utilisateurs.csv"
      preferenceKey="admin-users"
    />
  );
}
