"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShieldCheck } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { authClient } from "@/auth-client";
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
import { changePasswordSchema } from "@/modules/auth/schemas";

export function SecuritySettings() {
  const form = useForm<z.infer<typeof changePasswordSchema>>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: ""
    }
  });

  async function onSubmit(values: z.infer<typeof changePasswordSchema>) {
    const result = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: true
    });
    if (result.error) {
      toast.error(
        result.error.message ?? "Impossible de modifier le mot de passe."
      );
      return;
    }
    form.reset();
    toast.success("Mot de passe modifié et autres sessions révoquées.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="size-5" /> Sécurité
        </CardTitle>
        <CardDescription>
          Le nouveau mot de passe doit comporter entre 12 et 128 caractères.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          {(
            [
              ["currentPassword", "Mot de passe actuel", "current-password"],
              ["newPassword", "Nouveau mot de passe", "new-password"],
              ["confirmPassword", "Confirmation", "new-password"]
            ] as const
          ).map(([name, label, autoComplete]) => (
            <Controller
              key={name}
              control={form.control}
              name={name}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={`settings-${name}`}>{label}</FieldLabel>
                  <Input
                    {...field}
                    id={`settings-${name}`}
                    type="password"
                    autoComplete={autoComplete}
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          ))}
          <Button disabled={form.formState.isSubmitting} type="submit">
            {form.formState.isSubmitting && (
              <Loader2 className="animate-spin" />
            )}
            Modifier le mot de passe
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
