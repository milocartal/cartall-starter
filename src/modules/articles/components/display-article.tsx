"use client";

import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar, User } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { ArticleWithAuthor } from "@/modules/articles/types";
import { makeExcerpt } from "@/lib/utils";

interface DisplayArticleProps {
  article: Pick<
    ArticleWithAuthor,
    "title" | "publishedAt" | "bodyHtml" | "author"
  >;
}

export const DisplayArticle: React.FC<DisplayArticleProps> = ({ article }) => {
  return (
    <article className="mx-auto max-w-4xl space-y-6">
      {/* En-tête */}
      <header className="space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">{article.title}</h1>

        {/* Métadonnées */}
        <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4" />
            <span>{article.author.name}</span>
          </div>

          {article.publishedAt && (
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <time
                dateTime={format(new Date(article.publishedAt), "yyyy-MM-dd")}
              >
                {format(new Date(article.publishedAt), "dd MMMM yyyy", {
                  locale: fr
                })}
              </time>
            </div>
          )}
        </div>
      </header>

      <Separator />

      {/* Contenu */}
      <div className="prose prose-lg dark:prose-invert max-w-none">
        {article.bodyHtml ? (
          <div
            className="lexical-content"
            dangerouslySetInnerHTML={{ __html: article.bodyHtml }}
          />
        ) : (
          <p className="text-muted-foreground">
            Aucun contenu disponible pour cet article.
          </p>
        )}
      </div>
    </article>
  );
};

interface DisplayArticleCardProps {
  article: ArticleWithAuthor;
}

export const DisplayArticleCard: React.FC<DisplayArticleCardProps> = ({
  article
}) => {
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-lg">
      <div className="space-y-3 p-6">
        <h3 className="line-clamp-2 text-xl font-semibold">{article.title}</h3>
        {article.bodyTxt && (
          <p className="text-muted-foreground line-clamp-3 text-sm">
            {makeExcerpt(article.bodyTxt, 100)}
          </p>
        )}
        <div className="text-muted-foreground flex items-center gap-4 text-xs">
          <span>{article.author.name}</span>
          {article.publishedAt && (
            <time
              dateTime={format(new Date(article.publishedAt), "yyyy-MM-dd")}
            >
              {format(new Date(article.publishedAt), "dd MMM yyyy", {
                locale: fr
              })}
            </time>
          )}
        </div>
      </div>
    </Card>
  );
};
