"use client";

import { type ColumnDef, type SortingState } from "@tanstack/react-table";
import { Eye, FilePen, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import type React from "react";
import { toast } from "sonner";

import { DataTable, DataTableColumnHeader } from "@/components/data-table";
import { ConfirmDialog } from "@/components/design-system";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  page: number;
  pageSize: number;
  total: number;
  search?: string;
  status?: string;
  sorting?: SortingState;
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
    try {
      await deleteArticle.mutateAsync({ id: article.id });
    } catch (error) {
      console.error("Delete article error:", error);
      toast.error(
        error instanceof Error ? error.message : "Une erreur est survenue"
      );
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

      <ConfirmDialog
        trigger={
          <Button
            variant="icon"
            size="icon"
            className="text-destructive"
            aria-label={`Supprimer ${article.title}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        }
        title="Supprimer cet article ?"
        description="Cette action est définitive."
        confirmLabel="Supprimer"
        destructive
        disabled={deleteArticle.isPending}
        onConfirm={handleDelete}
      />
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
  page,
  pageSize,
  total,
  search,
  status,
  sorting,
  children
}) => {
  return (
    <DataTable
      data={data}
      columns={columns}
      getRowId={(row) => row.id}
      searchColumn="title"
      searchPlaceholder="Rechercher un article…"
      initialSearch={search}
      initialPage={page}
      initialPageSize={pageSize}
      initialSorting={sorting}
      pageCount={Math.max(1, Math.ceil(total / pageSize))}
      rowCount={total}
      serverSide
      syncUrl
      enableSelection
      toolbarActions={children}
      exportFileName="articles.csv"
      preferenceKey="articles"
      filters={[
        {
          key: "status",
          label: "Statut",
          value: status,
          options: [
            { label: "Brouillon", value: "DRAFT" },
            { label: "Publié", value: "PUBLISHED" },
            { label: "Caché", value: "HIDDEN" },
            { label: "Archivé", value: "ARCHIVED" }
          ]
        }
      ]}
    />
  );
};

export { DataTableArticle };
