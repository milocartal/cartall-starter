"use client";

import { LoaderCircle, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, type RouterInputs } from "@/trpc/react";

type Purpose = RouterInputs["storage"]["createUpload"]["purpose"];

export function FileUpload({
  purpose = "GENERIC",
  organizationId,
  accept = "image/jpeg,image/png,image/webp,image/gif,application/pdf",
  label = "Importer un fichier",
  onUploaded,
  disabled
}: {
  purpose?: Purpose;
  organizationId?: string;
  accept?: string;
  label?: string;
  onUploaded?: (fileId: string) => void | Promise<void>;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const createUpload = api.storage.createUpload.useMutation();
  const completeUpload = api.storage.completeUpload.useMutation();

  async function upload(file: File) {
    setUploading(true);
    try {
      const signed = await createUpload.mutateAsync({
        name: file.name,
        mimeType: file.type,
        size: file.size,
        purpose,
        organizationId
      });
      const response = await fetch(signed.uploadUrl, {
        method: "PUT",
        body: file,
        headers: signed.headers
      });
      if (!response.ok) throw new Error(`Upload HTTP ${response.status}`);
      await completeUpload.mutateAsync({ fileId: signed.fileId });
      await onUploaded?.(signed.fileId);
      toast.success("Fichier importé et vérifié.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Échec de l’upload."
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <>
      <input
        ref={inputRef}
        className="sr-only"
        type="file"
        accept={accept}
        disabled={disabled || uploading}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />
      <Button
        type="button"
        variant="outline"
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? <LoaderCircle className="animate-spin" /> : <Upload />}
        {uploading ? "Vérification…" : label}
      </Button>
    </>
  );
}

export function AvatarUpload({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const setAvatar = api.storage.setAvatar.useMutation();
  return (
    <FileUpload
      purpose="USER_AVATAR"
      accept="image/jpeg,image/png,image/webp,image/gif"
      label="Ajouter un avatar"
      disabled={disabled}
      onUploaded={async (fileId) => {
        await setAvatar.mutateAsync({ fileId });
        router.refresh();
      }}
    />
  );
}

export function OrganizationLogoUpload({
  organizationId,
  disabled
}: {
  organizationId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const setLogo = api.storage.setOrganizationLogo.useMutation();
  return (
    <FileUpload
      purpose="ORGANIZATION_LOGO"
      organizationId={organizationId}
      accept="image/jpeg,image/png,image/webp,image/gif"
      label="Importer un logo"
      disabled={disabled}
      onUploaded={async (fileId) => {
        await setLogo.mutateAsync({ organizationId, fileId });
        router.refresh();
      }}
    />
  );
}
