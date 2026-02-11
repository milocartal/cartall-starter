"use client";

import {
  ArrowDownIcon,
  CaretSortIcon,
  PlusCircledIcon
} from "@radix-ui/react-icons";
import {
  type Column,
  type ColumnDef,
  type Table as DataTable,
  flexRender
} from "@tanstack/react-table";
import { ArrowUpIcon, CheckIcon, ChevronDown } from "lucide-react";
import React, { Fragment } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Props pour le composant DataTableColumnHeader.
 * Utilisé pour définir l'en-tête d'une colonne de tableau avec tri et tooltip.
 *
 * @template TData - Type des données de la ligne du tableau
 * @template TValue - Type de la valeur de la cellule
 */
interface DataTableColumnHeaderProps<
  TData,
  TValue
> extends React.HTMLAttributes<HTMLDivElement> {
  /** La colonne du tableau (fournie par TanStack Table) */
  column: Column<TData, TValue>;
  /** Le titre à afficher dans l'en-tête */
  title: string;
  /** Texte optionnel du tooltip au survol (par défaut: title) */
  tooltip?: string;
}

/**
 * Composant d'en-tête de colonne pour un DataTable.
 * Affiche le titre de la colonne avec possibilité de tri (si activé) et un tooltip.
 *
 * @template TData - Type des données de la ligne du tableau
 * @template TValue - Type de la valeur de la cellule
 *
 * @param props - Les propriétés du composant
 * @returns Un en-tête de colonne interactif avec icône de tri
 *
 * @example
 * ```tsx
 * <DataTableColumnHeader
 *   column={column}
 *   title="Nom"
 *   tooltip="Nom de l'utilisateur"
 * />
 * ```
 */
export function DataTableColumnHeader<TData, TValue>({
  column,
  title,
  className,
  tooltip
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort()) {
    return (
      <Tooltip>
        <TooltipTrigger className={cn(className)}>{title}</TooltipTrigger>
        <TooltipContent align="center" side="top">
          <p>{tooltip ?? title}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className={cn("flex items-center space-x-2", className)}>
          <Button
            className="data-[state=open]:bg-accent -ml-3 h-8 text-sm"
            onClick={() => column.toggleSorting(undefined, true)}
            size="sm"
            variant="ghost"
          >
            <span>{title}</span>
            {column.getIsSorted() === "desc" ? (
              <ArrowDownIcon className="ml-2 h-4 w-4" />
            ) : column.getIsSorted() === "asc" ? (
              <ArrowUpIcon className="ml-2 h-4 w-4" />
            ) : (
              <CaretSortIcon className="ml-2 h-4 w-4" />
            )}
          </Button>
        </div>
      </TooltipTrigger>
      <TooltipContent align="center" side="top">
        <p>{tooltip ?? title}</p>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Props pour le composant DataTableBase.
 * Configure l'affichage et le comportement du tableau de données.
 *
 * @template TData - Type des données des lignes du tableau
 */
interface DataTableProps<TData> {
  /** Instance de table TanStack avec les données et la configuration */
  table: DataTable<TData>;
  /** Définition des colonnes du tableau */
  columns: ColumnDef<TData>[];
  /** Éléments React à afficher au-dessus du tableau (ex: filtres, actions) */
  children?: React.ReactNode;
  /** Active/désactive la pagination (défaut: true) */
  pagination?: boolean;
  /** Active/désactive l'affichage du compteur de sélection (défaut: false) */
  selection?: boolean;
  /** Contenu personnalisé à afficher quand le tableau est vide */
  empty?: React.ReactNode;
  /** Callback appelé lors du changement de taille de page */
  onPageSizeChange?: (size: number) => void;
}

/**
 * Composant principal pour afficher un tableau de données interactif.
 * Inclut le tri, la pagination, la sélection de colonnes visibles et les filtres.
 *
 * @template TData - Type des données des lignes du tableau
 *
 * @param props - Les propriétés du composant
 * @returns Un tableau de données complet avec toutes les fonctionnalités
 *
 * @example
 * ```tsx
 * const table = useReactTable({
 *   data,
 *   columns,
 *   getCoreRowModel: getCoreRowModel(),
 * });
 *
 * <DataTableBase
 *   table={table}
 *   columns={columns}
 *   pagination={true}
 *   selection={true}
 * >
 *   <Input placeholder="Rechercher..." />
 * </DataTableBase>
 * ```
 */
export function DataTableBase<TData>({
  table,
  columns,
  children,
  pagination = true,
  selection,
  empty,
  onPageSizeChange
}: DataTableProps<TData>) {
  return (
    <TooltipProvider>
      <div className="w-full pb-4">
        <div className="flex flex-col items-center gap-4 py-4 xl:flex-row">
          {children}

          {table.getAllColumns().filter((column) => column.getCanHide())
            .length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="ml-auto w-full xl:w-auto" variant="outline">
                  Colonnes <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => {
                    return (
                      <DropdownMenuCheckboxItem
                        checked={column.getIsVisible()}
                        className="capitalize"
                        key={column.id}
                        onCheckedChange={(value) =>
                          column.toggleVisibility(!!value)
                        }
                      >
                        {column.id}
                      </DropdownMenuCheckboxItem>
                    );
                  })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <React.Suspense fallback={<Skeleton className="h-48 w-full" />}>
          <div className="rounded-md border">
            <Table className="rounded-md bg-white">
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead
                          className="text-secondary-foreground"
                          key={header.id}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows?.length ? (
                  table.getRowModel().rows.map((row, index) => (
                    <TableRow
                      className={index % 2 === 0 ? "bg-muted/20" : ""}
                      data-state={row.getIsSelected() && "selected"}
                      key={row.id}
                    >
                      {row.getVisibleCells().map((cell, index) => (
                        <TableCell
                          className={
                            index === row.getVisibleCells().length - 1
                              ? "w-37.5"
                              : ""
                          }
                          key={cell.id}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      className="h-24 text-center"
                      colSpan={columns.length}
                    >
                      {empty ?? "Aucune donnée à afficher."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </React.Suspense>

        <div className="flex flex-col items-center justify-end gap-2 space-x-2 py-4 xl:flex-row">
          {selection && (
            <div className="text-muted-foreground flex-1 text-sm">
              {table.getFilteredSelectedRowModel().rows.length} sur{" "}
              {table.getFilteredRowModel().rows.length} ligne(s)
              sélectionnée(s).
            </div>
          )}
          {pagination && (
            <Fragment>
              <div className="flex items-center space-x-2">
                <p className="text-sm font-medium">Lignes par page</p>
                <Select
                  onValueChange={(value) => {
                    if (onPageSizeChange) {
                      onPageSizeChange(Number(value));
                    }
                    table.setPageSize(Number(value));
                  }}
                  value={`${table.getState().pagination.pageSize}`}
                >
                  <SelectTrigger className="h-8 w-17.5 bg-white">
                    <SelectValue
                      placeholder={table.getState().pagination.pageSize}
                    />
                  </SelectTrigger>
                  <SelectContent side="top">
                    {[5, 10, 15, 20, 30, 40, 50, 100].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex w-25 items-center justify-center text-sm font-medium">
                Page {table.getState().pagination.pageIndex + 1} sur{" "}
                {table.getPageCount()}
              </div>
              <div className="flex w-full space-x-2 lg:w-auto">
                <Button
                  className="w-1/2 lg:w-auto"
                  disabled={!table.getCanPreviousPage()}
                  onClick={() => table.previousPage()}
                  size="sm"
                  variant="outline"
                >
                  Précédent
                </Button>
                <Button
                  className="w-1/2 lg:w-auto"
                  disabled={!table.getCanNextPage()}
                  onClick={() => table.nextPage()}
                  size="sm"
                  variant="outline"
                >
                  Suivant
                </Button>
              </div>
            </Fragment>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}

/**
 * Props pour le composant DataTableFacetedFilter.
 * Permet de filtrer une colonne par sélection multiple de valeurs.
 *
 * @template TData - Type des données de la ligne du tableau
 * @template TValue - Type de la valeur de la cellule
 */
interface DataTableFacetedFilterProps<TData, TValue> {
  /** La colonne à filtrer (fournie par TanStack Table) */
  column?: Column<TData, TValue>;
  /** Titre du filtre affiché sur le bouton */
  title?: string;
  /** Liste des options de filtrage disponibles */
  options: {
    /** Libellé affiché pour l'option */
    label: string;
    /** Valeur utilisée pour le filtrage */
    value: string;
    /** Icône optionnelle à afficher à côté du libellé */
    icon?: React.ComponentType<{ className?: string }>;
  }[];
}

/**
 * Composant de filtre à facettes pour un DataTable.
 * Permet de filtrer une colonne en sélectionnant plusieurs valeurs parmi une liste.
 * Affiche le nombre de valeurs sélectionnées et les badges correspondants.
 *
 * @template TData - Type des données de la ligne du tableau
 * @template TValue - Type de la valeur de la cellule
 *
 * @param props - Les propriétés du composant
 * @returns Un bouton avec popover contenant les options de filtre
 *
 * @example
 * ```tsx
 * <DataTableFacetedFilter
 *   column={table.getColumn("status")}
 *   title="Statut"
 *   options={[
 *     { label: "Actif", value: "active", icon: CheckIcon },
 *     { label: "Inactif", value: "inactive", icon: XIcon },
 *   ]}
 * />
 * ```
 */
export function DataTableFacetedFilter<TData, TValue>({
  column,
  title,
  options
}: DataTableFacetedFilterProps<TData, TValue>) {
  const facets = column?.getFacetedUniqueValues();
  const selectedValues = new Set(column?.getFilterValue() as string[]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          className="h-8 w-full border-dashed xl:w-auto"
          size="sm"
          variant="outline"
        >
          <PlusCircledIcon className="mr-2 h-4 w-4" />
          {title}
          {selectedValues?.size > 0 && (
            <Fragment>
              <Separator className="mx-2 h-4" orientation="vertical" />
              <Badge
                className="rounded-sm px-1 font-normal lg:hidden"
                variant="secondary"
              >
                {selectedValues.size}
              </Badge>
              <div className="hidden space-x-1 lg:flex">
                {selectedValues.size > 2 ? (
                  <Badge
                    className="rounded-sm px-1 font-normal"
                    variant="secondary"
                  >
                    {selectedValues.size} sélectionnés
                  </Badge>
                ) : (
                  options
                    .filter((option) => selectedValues.has(option.value))
                    .map((option) => (
                      <Badge
                        className="rounded-sm px-1 font-normal"
                        key={option.value}
                        variant="secondary"
                      >
                        {option.label}
                      </Badge>
                    ))
                )}
              </div>
            </Fragment>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-50 p-0">
        <Command>
          <CommandInput placeholder={title} />
          <CommandList>
            <CommandEmpty>Pas de résultat.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selectedValues.has(option.value);
                return (
                  <CommandItem
                    key={option.value}
                    onSelect={() => {
                      if (isSelected) {
                        selectedValues.delete(option.value);
                      } else {
                        selectedValues.add(option.value);
                      }
                      const filterValues = Array.from(selectedValues);
                      column?.setFilterValue(
                        filterValues.length ? filterValues : undefined
                      );
                    }}
                  >
                    <div
                      className={cn(
                        "border-primary mr-2 flex h-4 w-4 items-center justify-center rounded-sm border",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "opacity-50 [&_svg]:invisible"
                      )}
                    >
                      <CheckIcon className={cn("h-4 w-4")} />
                    </div>
                    {option.icon && (
                      <option.icon className="text-muted-foreground mr-2 h-4 w-4" />
                    )}
                    <span>{option.label}</span>
                    {facets?.get(option.value) && (
                      <span className="ml-auto flex h-4 w-4 items-center justify-center font-mono text-xs">
                        {facets.get(option.value)}
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {selectedValues.size > 0 && (
              <Fragment>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    className="justify-center text-center"
                    onSelect={() => column?.setFilterValue(undefined)}
                  >
                    Enlever les filtres
                  </CommandItem>
                </CommandGroup>
              </Fragment>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
