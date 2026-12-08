"use client";

import { Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog, StatusBadge } from "@/components/design-system";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import type { RouterInputs } from "@/trpc/react";
import { api } from "@/trpc/react";
import { FileUpload } from "./file-upload";

type Purpose = RouterInputs["storage"]["createUpload"]["purpose"];

function formatBytes(size: bigint) {
  const bytes = Number(size);
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function FileManager({
  organizationId,
  purpose = "GENERIC",
  allowUpload = true
}: {
  organizationId?: string;
  purpose?: Purpose;
  allowUpload?: boolean;
}) {
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const files = api.storage.list.useQuery({
    organizationId,
    purpose,
    page,
    pageSize
  });
  const utils = api.useUtils();
  const remove = api.storage.delete.useMutation({
    onSuccess: async (result) => {
      await files.refetch();
      toast[result.pending ? "info" : "success"](
        result.pending
          ? "Suppression planifiée, elle sera rejouée automatiquement."
          : "Fichier supprimé."
      );
    }
  });
  const totalPages = Math.max(
    1,
    Math.ceil((files.data?.total ?? 0) / pageSize)
  );

  async function openDownload(fileId: string) {
    const result = await utils.storage.downloadUrl.fetch({ fileId });
    window.location.assign(result);
  }

  return (
    <div className="space-y-4">
      {allowUpload ? (
        <FileUpload
          purpose={purpose}
          organizationId={organizationId}
          onUploaded={() => files.refetch().then(() => undefined)}
        />
      ) : null}
      <div className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fichier</TableHead>
              <TableHead>État</TableHead>
              <TableHead>Taille</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {files.isLoading ? (
              <TableRow>
                <TableCell colSpan={4}>Chargement…</TableCell>
              </TableRow>
            ) : files.data?.items.length ? (
              files.data.items.map((file) => (
                <TableRow key={file.id}>
                  <TableCell>
                    <p className="max-w-72 truncate font-medium">{file.name}</p>
                    <p className="text-muted-foreground text-xs">
                      {file.detectedMimeType ?? file.mimeType}
                    </p>
                  </TableCell>
                  <TableCell>
                    <StatusBadge
                      status={
                        file.status === "READY"
                          ? "success"
                          : file.status === "FAILED"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {file.status}
                    </StatusBadge>
                  </TableCell>
                  <TableCell>{formatBytes(file.size)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Télécharger ${file.name}`}
                        disabled={file.status !== "READY"}
                        onClick={() => void openDownload(file.id)}
                      >
                        <Download />
                      </Button>
                      <ConfirmDialog
                        destructive
                        title="Supprimer ce fichier ?"
                        description="L’objet privé et ses références seront supprimés."
                        confirmLabel="Supprimer"
                        disabled={remove.isPending}
                        trigger={
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Supprimer ${file.name}`}
                          >
                            <Trash2 />
                          </Button>
                        }
                        onConfirm={async () => {
                          await remove.mutateAsync({ fileId: file.id });
                        }}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4}>Aucun fichier.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      {totalPages > 1 ? (
        <div className="flex items-center justify-end gap-2">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => setPage((value) => value - 1)}
          >
            Précédent
          </Button>
          <span className="text-muted-foreground text-sm">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={page === totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            Suivant
          </Button>
        </div>
      ) : null}
    </div>
  );
}
