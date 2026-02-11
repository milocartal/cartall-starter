import { HydrateClient, api } from "@/trpc/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import {
  BookOpen,
  Users,
  TrendingUp,
  Sparkles,
  ArrowRight,
  FileText,
  Settings,
  User
} from "lucide-react";
import { Header } from "@/components/navigation";
import { getSession } from "@/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";

/**
 * Page du tableau de bord principal de l'application.
 * Affiche un aperçu des statistiques, des actions rapides et du contenu récent.
 * Redirige les administrateurs vers le dashboard admin.
 *
 * @returns {Promise<JSX.Element>} La page du dashboard
 */
export default async function DashboardPage() {
  const session = await getSession();

  // Récupérer les données réelles
  const [articles, users] = await Promise.all([
    api.article.getAll(),
    api.user.list()
  ]);

  // Calculer les statistiques
  const publishedArticles = articles.filter(
    (article) => article.status === "PUBLISHED"
  );

  // Calculer la croissance ce mois (articles publiés ce mois vs total)
  const now = new Date();
  const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const articlesThisMonth = publishedArticles.filter((article) => {
    if (!article.publishedAt) return false;
    return new Date(article.publishedAt) >= firstDayOfMonth;
  });

  const articlesLastMonth = publishedArticles.filter((article) => {
    if (!article.publishedAt) return false;
    const publishDate = new Date(article.publishedAt);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = firstDayOfMonth;
    return publishDate >= lastMonthStart && publishDate < lastMonthEnd;
  });

  const growthRate =
    articlesLastMonth.length > 0
      ? Math.round(
          ((articlesThisMonth.length - articlesLastMonth.length) /
            articlesLastMonth.length) *
            100
        )
      : articlesThisMonth.length > 0
        ? 100
        : 0;

  // Statistiques générales
  const stats = [
    {
      title: "Articles publiés",
      value: publishedArticles.length.toString(),
      description: `+${articlesThisMonth.length} ce mois`,
      icon: BookOpen,
      color: "text-blue-600",
      bgColor: "bg-blue-50 dark:bg-blue-950"
    },
    {
      title: "Utilisateurs",
      value: users.length.toString(),
      description:
        users.length > 1 ? "Utilisateurs actifs" : "Utilisateur actif",
      icon: Users,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-950"
    },
    {
      title: "Croissance",
      value: `${growthRate > 0 ? "+" : ""}${growthRate}%`,
      description: "Ce mois",
      icon: TrendingUp,
      color: "text-purple-600",
      bgColor: "bg-purple-50 dark:bg-purple-950"
    }
  ];

  // Actions rapides
  const quickActions = [
    {
      title: "Nouvel article",
      description: "Créer un nouveau contenu",
      icon: FileText,
      href: "/app/articles/new",
      color: "text-blue-600"
    },
    {
      title: "Profil",
      description: "Gérer votre compte",
      icon: User,
      href: "/app/profile",
      color: "text-green-600"
    },
    {
      title: "Paramètres",
      description: "Configurer l'application",
      icon: Settings,
      href: "/app/settings",
      color: "text-purple-600"
    }
  ];

  return (
    <HydrateClient>
      <Header title="Tableau de bord" />
      <main className="container mx-auto space-y-8 p-6 pt-28">
        {/* Message de bienvenue */}
        <div className="space-y-2">
          <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
            <Sparkles className="h-8 w-8 text-yellow-500" />
            Bienvenue, {session?.user?.name ?? session?.user?.email} !
          </h1>
          <p className="text-muted-foreground">
            Voici un aperçu de votre espace personnel
          </p>
        </div>

        {/* Statistiques */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {stats.map((stat) => (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <div className={`rounded-full p-2 ${stat.bgColor}`}>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <p className="text-muted-foreground text-xs">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Actions rapides */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">
              Actions rapides
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((action) => (
              <Link key={action.title} href={action.href}>
                <Card className="transition-all hover:shadow-md hover:border-primary cursor-pointer h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div
                          className={`rounded-full p-3 w-fit ${action.color === "text-blue-600" ? "bg-blue-50 dark:bg-blue-950" : action.color === "text-green-600" ? "bg-green-50 dark:bg-green-950" : "bg-purple-50 dark:bg-purple-950"}`}
                        >
                          <action.icon className={`h-5 w-5 ${action.color}`} />
                        </div>
                        <CardTitle className="text-lg">
                          {action.title}
                        </CardTitle>
                        <CardDescription>{action.description}</CardDescription>
                      </div>
                      <ArrowRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        {/* Guide de démarrage */}
        <Card className="border-dashed">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-500" />
              Guide de démarrage
            </CardTitle>
            <CardDescription>
              Découvrez les fonctionnalités principales de votre application
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3">
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">
                  1
                </Badge>
                <div className="space-y-1">
                  <p className="font-medium">Personnalisez votre profil</p>
                  <p className="text-muted-foreground text-sm">
                    Ajoutez une photo et complétez vos informations personnelles
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">
                  2
                </Badge>
                <div className="space-y-1">
                  <p className="font-medium">Créez votre premier article</p>
                  <p className="text-muted-foreground text-sm">
                    Utilisez l&apos;éditeur riche pour partager votre contenu
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Badge variant="outline" className="mt-0.5">
                  3
                </Badge>
                <div className="space-y-1">
                  <p className="font-medium">Explorez les paramètres</p>
                  <p className="text-muted-foreground text-sm">
                    Configurez l&apos;application selon vos préférences
                  </p>
                </div>
              </div>
            </div>
            <div className="flex gap-3 pt-4">
              <Button asChild>
                <Link href="/app/articles/new">
                  Créer un article
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/app/profile">Voir mon profil</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Section activité récente - À personnaliser selon vos besoins */}
        <Card>
          <CardHeader>
            <CardTitle>Activité récente</CardTitle>
            <CardDescription>
              Vos dernières actions sur la plateforme
            </CardDescription>
          </CardHeader>
          <CardContent>
            {publishedArticles.length > 0 ? (
              <div className="space-y-4">
                {publishedArticles
                  .sort((a, b) => {
                    if (!a.publishedAt || !b.publishedAt) return 0;
                    return (
                      new Date(b.publishedAt).getTime() -
                      new Date(a.publishedAt).getTime()
                    );
                  })
                  .slice(0, 5)
                  .map((article) => (
                    <div
                      key={article.id}
                      className="flex items-start gap-3 border-b last:border-0 pb-3 last:pb-0"
                    >
                      <div className="rounded-full p-2 bg-blue-50 dark:bg-blue-950">
                        <BookOpen className="h-4 w-4 text-blue-600" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="font-medium text-sm">{article.title}</p>
                        <p className="text-muted-foreground text-xs">
                          Publié le{" "}
                          {article.publishedAt
                            ? new Date(article.publishedAt).toLocaleDateString(
                                "fr-FR",
                                {
                                  day: "numeric",
                                  month: "long",
                                  year: "numeric"
                                }
                              )
                            : "Date inconnue"}
                        </p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {article.status === "PUBLISHED"
                          ? "Publié"
                          : article.status}
                      </Badge>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <p className="text-muted-foreground text-sm">
                  Aucune activité récente pour le moment
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </HydrateClient>
  );
}
