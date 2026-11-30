# Design System

Le socle UI repose sur Tailwind 4, les variables de couleur Shadcn et les primitives Radix déjà installées. Les composants réutilisables sont exportés par `src/components/design-system`, tandis que les primitives sans règle métier restent dans `src/components/ui`. La galerie authentifiée `/app/components` sert de référence visuelle en modes clair et sombre.

## Composants et intégrations

- Structure : `AppShell`, `AppSidebar`, `AppHeader`, `PageContainer`, `PageHeader`, `SectionHeader` et `Breadcrumbs`.
- Navigation : configuration unique dans `src/config/navigation.ts`, `UserMenu` et `OrganizationSwitcher`.
- États : `StatCard`, `EmptyState`, `ErrorState`, `LoadingState`, `StatusBadge` et `PermissionGuard`.
- Actions : `ConfirmDialog`, `SubmitButton`, `CopyButton`, `ThemeSwitcher`.
- Formulaires : `PasswordInput`, `FormField`, `SearchInput`, `DatePicker` et `DateRangePicker`. Les sélecteurs de date utilisent les contrôles HTML natifs afin de conserver accessibilité, clavier et localisation sans ajouter une dépendance calendrier.
- Paramètres : `SettingsSection` fournit la structure commune sans embarquer de logique de formulaire.

Les composants acceptent `className` lorsqu'une adaptation de mise en page est utile, mais ne masquent pas les primitives sous des couches métier. `PermissionGuard` améliore seulement l'affichage : toute autorisation reste obligatoirement vérifiée côté serveur. Les layouts application et administration utilisent le même shell responsive et la même navigation latérale. Les couleurs sont exclusivement sémantiques, ce qui rend le dark mode automatique.

## Dépendances

Le Design System dépend de React, Next.js, Tailwind, Lucide, Shadcn/Radix et `next-themes`. Il ne dépend d'aucun routeur tRPC ni modèle Prisma. `OrganizationSwitcher`, `UserMenu` et la persistance du thème sont des points d'intégration Auth séparés des composants visuels génériques.
