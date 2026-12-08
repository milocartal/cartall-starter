"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Visibility } from "@/generated/prisma";
import { useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";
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
import type { ArticleWithAll } from "@/modules/articles/types";
import { api } from "@/trpc/react";
import CustomLexicalEditor from "@/modules/editor/components/editor";

interface UpdateArticleProps {
  article: ArticleWithAll;
  storageEnabled?: boolean;
}

export const UpdateArticle: React.FC<UpdateArticleProps> = ({
  article,
  storageEnabled = false
}) => {
  const router = useRouter();
  const updateArticle = api.article.update.useMutation({
    onSuccess: () => {
      toast.success("Article modifié avec succès !");
      router.refresh();
    },
    onError: (error) => {
      toast.error(
        error.message ?? "Erreur lors de la modification de l'article"
      );
    }
  });

  const form = useForm<z.infer<typeof articleInput>>({
    resolver: zodResolver(articleInput),
    defaultValues: {
      title: article.title,
      bodyJson: article.bodyJson ?? "",
      bodyHtml: article.bodyHtml ?? "",
      bodyTxt: article.bodyTxt ?? "",
      status: article.status
    }
  });

  useEffect(() => {
    form.reset({
      title: article.title,
      bodyJson: article.bodyJson ?? "",
      bodyHtml: article.bodyHtml ?? "",
      bodyTxt: article.bodyTxt ?? "",
      status: article.status
    });
  }, [article, form]);

  async function onSubmit(values: z.infer<typeof articleInput>) {
    await updateArticle.mutateAsync({
      id: article.id,
      ...values
    });
  }

  return (
    <form
      id="update-article-form"
      onSubmit={form.handleSubmit(onSubmit)}
      className="space-y-6"
    >
      <FieldGroup className="md:flex-row">
        <Controller
          name="title"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="update-article-title">Titre</FieldLabel>
              <Input
                {...field}
                id="update-article-title"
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
              <FieldLabel htmlFor="update-article-status">
                Visibilité
              </FieldLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger id="update-article-status">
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
            <FieldLabel htmlFor="update-article-body">Contenu</FieldLabel>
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
            disabled={updateArticle.isPending}
            variant="default"
          >
            {updateArticle.isPending ? "Modification..." : "Modifier l'article"}
          </Button>
          <Button
            type="button"
            onClick={() => router.push("/app/articles")}
            variant="outline"
          >
            Annuler
          </Button>
        </Field>
      </FieldGroup>
    </form>
  );
};
