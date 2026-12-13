"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import type z from "zod";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { articleInput } from "@/modules/articles/schemas";
import { api } from "@/trpc/react";
import { Visibility } from "@/generated/prisma";
import CustomLexicalEditor from "@/modules/editor/components/editor";
import { Suspense } from "react";

export const CreateArticle: React.FC<{ storageEnabled?: boolean }> = ({
  storageEnabled = false
}) => {
  const router = useRouter();
  const createArticle = api.article.create.useMutation({
    onSuccess: () => {
      toast.success("Article créé avec succès !");
      router.push("/app/articles");
      router.refresh();
    },
    onError: (error) => {
      toast.error(error.message ?? "Erreur lors de la création de l'article");
    }
  });

  const form = useForm<z.infer<typeof articleInput>>({
    resolver: zodResolver(articleInput),
    defaultValues: {
      title: "",
      bodyJson: "",
      bodyHtml: "",
      bodyTxt: "",
      status: Visibility.DRAFT
    }
  });

  async function onSubmit(values: z.infer<typeof articleInput>) {
    await createArticle.mutateAsync(values);
  }

  return (
    <form
      id="create-article-form"
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-6"
    >
      <FieldGroup className="md:flex-row">
        <Controller
          name="title"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="create-article-title">Titre</FieldLabel>
              <Input
                {...field}
                id="create-article-title"
                aria-invalid={fieldState.invalid}
                placeholder="Le titre de l'article"
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />

        <Controller
          name="status"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="create-article-status">
                Visibilité
              </FieldLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger id="create-article-status">
                  <SelectValue placeholder="Sélectionnez une visibilité" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={Visibility.DRAFT}>Brouillon</SelectItem>
                  <SelectItem value={Visibility.PUBLISHED}>Publié</SelectItem>
                  <SelectItem value={Visibility.HIDDEN}>Caché</SelectItem>
                  <SelectItem value={Visibility.ARCHIVED}>Archivé</SelectItem>
                </SelectContent>
              </Select>
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
      </FieldGroup>

      <Controller
        name="bodyJson"
        control={form.control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="create-article-body">Contenu</FieldLabel>
            <Suspense fallback={<div>Chargement de l&apos;éditeur...</div>}>
              <CustomLexicalEditor
                onChangeJSON={field.onChange}
                onChangeText={(text) => form.setValue("bodyTxt", text)}
                onChangeHTML={(html) => form.setValue("bodyHtml", html)}
                initialContent={field.value}
                placeholder="Le contenu complet de l'article..."
                storageEnabled={storageEnabled}
              />
            </Suspense>
            {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
          </Field>
        )}
      />

      <FieldGroup>
        <Field orientation="horizontal">
          <Button
            type="submit"
            disabled={createArticle.isPending}
            variant="default"
          >
            {createArticle.isPending ? "Création..." : "Créer l'article"}
          </Button>
          <Button type="button" onClick={() => form.reset()} variant="outline">
            Réinitialiser
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
};
