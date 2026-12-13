"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { authClient } from "@/auth-client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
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
import { deleteAccountSchema } from "@/modules/auth/schemas";

export function DeleteAccountSettings({
  articleCount,
  soleOwnedOrganizations
}: {
  articleCount: number;
  soleOwnedOrganizations: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const form = useForm<z.infer<typeof deleteAccountSchema>>({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: "" }
  });

  async function deleteAccount(values: z.infer<typeof deleteAccountSchema>) {
    const result = await authClient.deleteUser({
      password: values.password,
      callbackURL: "/"
    });
    if (result.error) {
      toast.error(result.error.message ?? "Impossible de supprimer le compte.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <Card className="border-destructive/50">
      <CardHeader>
        <CardTitle className="text-destructive">Zone dangereuse</CardTitle>
        <CardDescription>
          La suppression est définitive. Les comptes possédant des articles ne
          peuvent pas être supprimés avant nettoyage ou futur transfert.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              disabled={articleCount > 0 || soleOwnedOrganizations.length > 0}
            >
              <Trash2 /> Supprimer mon compte
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Supprimer définitivement le compte ?
              </AlertDialogTitle>
              <AlertDialogDescription>
                Saisissez votre mot de passe pour confirmer. Cette action ne
                peut pas être annulée.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <form
              className="space-y-4"
              onSubmit={form.handleSubmit(deleteAccount)}
            >
              <Controller
                control={form.control}
                name="password"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="delete-account-password">
                      Mot de passe
                    </FieldLabel>
                    <Input
                      {...field}
                      id="delete-account-password"
                      type="password"
                      autoComplete="current-password"
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <AlertDialogFooter>
                <AlertDialogCancel type="button">Annuler</AlertDialogCancel>
                <AlertDialogAction
                  type="submit"
                  variant="destructive"
                  disabled={form.formState.isSubmitting}
                >
                  Confirmer la suppression
                </AlertDialogAction>
              </AlertDialogFooter>
            </form>
          </AlertDialogContent>
        </AlertDialog>
        {articleCount > 0 && (
          <p className="text-destructive mt-3 text-sm">
            Suppression bloquée : votre compte possède {articleCount} article
            {articleCount > 1 ? "s" : ""}.
          </p>
        )}
        {soleOwnedOrganizations.length > 0 && (
          <p className="text-destructive mt-3 text-sm">
            Suppression bloquée : transférez la propriété ou supprimez{" "}
            {soleOwnedOrganizations.length > 1
              ? "les organisations"
              : "l'organisation"}{" "}
            {soleOwnedOrganizations.map(({ name }) => name).join(", ")}.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
