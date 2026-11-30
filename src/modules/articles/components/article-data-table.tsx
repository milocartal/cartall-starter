"use client";

import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from "@tanstack/react-table";
import { Eye, FilePen, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { DataTableBase, DataTableColumnHeader } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Link } from "@/components/ui/link";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";
import {
  getVisibilityDisplayName,
  type ArticleWithAll
} from "@/modules/articles/types";
import { api } from "@/trpc/react";

import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface ArticleDataTableProps {
  data: ArticleWithAll[];
  children?: React.ReactNode;
}

const ArticleDataTableCell: React.FC<{ article: ArticleWithAll }> = ({
  article
}) => {
  const router = useRouter();

  const deleteArticle = api.article.delete.useMutation({
    onSuccess: () => {
      router.refresh();
      toast.success("Article supprimé");
    },
    onError: () => {
      toast.error("Une erreur est survenue");
    }
  });

  async function handleDelete() {
    if (confirm("Êtes-vous sûr de vouloir supprimer cet article ?")) {
      try {
        await deleteArticle.mutateAsync({ id: article.id });
      } catch (error) {
        console.error("Delete article error:", error);
        toast.error(
          error instanceof Error ? error.message : "Une erreur est survenue"
        );
      }
    }
  }

  return (
    <section className="flex gap-1">
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={`/app/articles/${article.slug}`}
            variant={"icon"}
            size={"icon"}
            className="text-primary p-0"
          >
            <Eye className="h-4 w-4" />
          </Link>
        </TooltipTrigger>
        <TooltipContent>Aperçu</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={`/app/articles/${article.slug}/edit`}
            variant={"icon"}
            size={"icon"}
            className="text-primary p-0"
          >
            <FilePen className="h-4 w-4" />
          </Link>
        </TooltipTrigger>
        <TooltipContent>Modifier</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="icon"
            size={"icon"}
            className="text-destructive"
            onClick={handleDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent className="bg-destructive text-primary-foreground border-none">
          Supprimer
        </TooltipContent>
      </Tooltip>
    </section>
  );
};

const columns: ColumnDef<ArticleWithAll>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && "indeterminate")
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
        className="translate-y-0.5"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
        className="translate-y-0.5"
      />
    ),
    enableSorting: false,
    enableHiding: false
  },
  {
    accessorKey: "title",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Titre" />
    ),
    cell: ({ row }) => {
      return (
        <div className="max-w-75 truncate text-xs">{row.original.title}</div>
      );
    }
  },
  {
    accessorKey: "status",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Statut" />
    ),
    cell: ({ row }) => {
      const status = row.original.status;
      const variant =
        status === "PUBLISHED"
          ? "default"
          : status === "DRAFT"
            ? "secondary"
            : status === "HIDDEN"
              ? "outline"
              : "destructive";
      return (
        <Badge variant={variant} className="text-xs">
          {getVisibilityDisplayName(status)}
        </Badge>
      );
    },
    filterFn: (row, id, value: string[]) => {
      const status: string = row.getValue(id);
      return value.includes(status);
    }
  },
  {
    accessorKey: "author",
    header: "Auteur",
    cell: ({ row }) => {
      return <div className="text-xs">{row.original.author.name}</div>;
    }
  },
  {
    accessorKey: "publishedAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Publié le" />
    ),
    cell: ({ row }) => {
      const date = row.original.publishedAt;
      if (!date)
        return (
          <span className="text-muted-foreground text-xs">Non publié</span>
        );
      return (
        <div className="text-xs">
          {format(new Date(date), "dd MMM yyyy", { locale: fr })}
        </div>
      );
    }
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Créé le" />
    ),
    cell: ({ row }) => {
      return (
        <div className="text-xs">
          {format(new Date(row.original.createdAt), "dd MMM yyyy", {
            locale: fr
          })}
        </div>
      );
    }
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => {
      return <ArticleDataTableCell article={row.original} />;
    }
  }
];

const DataTableArticle: React.FC<ArticleDataTableProps> = ({
  data,
  children
}) => {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState({});

  // TanStack Table intentionally exposes mutable callback APIs; React Compiler skips this hook.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    enableMultiRowSelection: true,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection
    },
    getRowId: (row) => row.id
  });

  return (
    <DataTableBase table={table} columns={columns} selection>
      {children}
      <Input
        placeholder="Rechercher un article..."
        value={(table.getColumn("title")?.getFilterValue() as string) ?? ""}
        onChange={(event) =>
          table.getColumn("title")?.setFilterValue(event.target.value)
        }
        className="max-w-sm"
      />
    </DataTableBase>
  );
};

export { DataTableArticle };
