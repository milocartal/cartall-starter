"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { authClient } from "@/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toFallback } from "@/lib/utils";
import { changeEmailSchema, profileSchema } from "@/modules/auth/schemas";
import { AvatarUpload } from "@/modules/storage/components/file-upload";

interface ProfileSettingsProps {
  name: string;
  email: string;
  image?: string | null;
  emailChangeEnabled: boolean;
  storageEnabled: boolean;
}

export function ProfileSettings({
  name,
  email,
  image,
  emailChangeEnabled,
  storageEnabled
}: ProfileSettingsProps) {
  const router = useRouter();
  const profileForm = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name }
  });
  const emailForm = useForm<z.infer<typeof changeEmailSchema>>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: { newEmail: email }
  });

  async function updateProfile(values: z.infer<typeof profileSchema>) {
    const result = await authClient.updateUser({ name: values.name });
    if (result.error) {
      toast.error(result.error.message ?? "Impossible de modifier le profil.");
      return;
    }
    toast.success("Profil mis à jour.");
    router.refresh();
  }

  async function changeEmail(values: z.infer<typeof changeEmailSchema>) {
    const result = await authClient.changeEmail({
      newEmail: values.newEmail,
      callbackURL: "/app/settings"
    });
    if (result.error) {
      toast.error(
        result.error.message ?? "Impossible de modifier l'adresse email."
      );
      return;
    }
    toast.success(
      "Demande enregistrée. Confirmez le changement depuis votre adresse actuelle."
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profil</CardTitle>
        <CardDescription>
          Informations visibles dans votre espace et vos contenus.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={image ?? undefined} alt={name} />
            <AvatarFallback>{toFallback(name)}</AvatarFallback>
          </Avatar>
          <div className="space-y-2">
            <AvatarUpload disabled={!storageEnabled} />
            <p className="text-muted-foreground text-xs">
              {storageEnabled
                ? "JPEG, PNG, WebP ou GIF. Le contenu est vérifié côté serveur."
                : "Activez le fournisseur Storage pour importer un avatar."}
            </p>
          </div>
        </div>

        <form
          className="space-y-4"
          onSubmit={profileForm.handleSubmit(updateProfile)}
        >
          <Controller
            control={profileForm.control}
            name="name"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="settings-name">Nom</FieldLabel>
                <Input {...field} id="settings-name" autoComplete="name" />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Button disabled={profileForm.formState.isSubmitting} type="submit">
            {profileForm.formState.isSubmitting && (
              <Loader2 className="animate-spin" />
            )}
            Enregistrer le nom
          </Button>
        </form>

        <form
          className="space-y-4 border-t pt-6"
          onSubmit={emailForm.handleSubmit(changeEmail)}
        >
          <Controller
            control={emailForm.control}
            name="newEmail"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="settings-email">Adresse email</FieldLabel>
                <Input
                  {...field}
                  id="settings-email"
                  type="email"
                  autoComplete="email"
                  disabled={!emailChangeEnabled}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
          <Button
            disabled={!emailChangeEnabled || emailForm.formState.isSubmitting}
            type="submit"
            variant="outline"
          >
            Modifier l&apos;adresse email
          </Button>
          {!emailChangeEnabled && (
            <p className="text-muted-foreground text-sm">
              Activez le fournisseur Email pour confirmer les changements
              d&apos;adresse en toute sécurité.
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
