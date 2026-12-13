# Module Billing

Billing est optionnel (`BILLING_PROVIDER=disabled|stripe`) et n'instancie aucun client Stripe lorsqu'il est désactivé. L'intégration utilise le plugin officiel `@better-auth/stripe` 1.7 avec `stripe` côté serveur uniquement. Les secrets ne sont jamais importés dans les composants client.

## Responsabilités et flux

- Checkout, changement de plan, portail client, résiliation, restauration, essais et renouvellements utilisent les endpoints natifs Better Auth sous `/api/auth/subscription/*`.
- Le webhook officiel est `/api/auth/stripe/webhook`. Il vérifie `stripe-signature` avant tout traitement.
- Le wrapper Next.js revendique l'identifiant Stripe dans `billing_webhook_event` avant le plugin. Une livraison déjà `PROCESSED` reçoit un succès sans rejouer les effets ; une livraison concurrente `CLAIMED` reçoit 409 afin que Stripe la retente. Un échec du plugin libère le claim.
- Les abonnements individuels utilisent l'identifiant User comme `referenceId`. Les abonnements d'organisation utilisent l'identifiant Organization et `customerType=organization`.
- `authorizeReference` refuse toute référence utilisateur étrangère. Pour une organisation, la permission Better Auth personnalisée `billing:read|manage` est exigée ; seuls owner/admin la possèdent.
- Une organisation ou un utilisateur avec abonnement actif, en essai, impayé ou suspendu ne peut pas être supprimé avant clôture.

Les plans `free`, `pro` et `business` sont décrits dans `src/modules/billing/plans.ts`. Les identifiants Price Stripe de Pro et Business viennent de l'environnement. Les changements de plan transmettent l'identifiant de l'abonnement existant pour éviter un abonnement concurrent. Stripe reste l'autorité sur les montants, périodes, annulations et renouvellements ; la table locale est mise à jour par webhook.

## Droits métier

`getBillingOverview` calcule toujours les droits côté serveur : base gratuite, maxima des plans `active`/`trialing`, puis attributions manuelles actives. Les clients ne transmettent jamais leurs propres limites comme autorité.

`ManualEntitlement` est indépendant de `Subscription`. Un administrateur global peut attribuer une valeur booléenne, numérique ou textuelle à un utilisateur ou une organisation, avec une date d'expiration obligatoire dans l'interface. Cela ne crée ni Customer, ni Subscription, ni objet Stripe. Attribution et audit sont dans la même transaction PostgreSQL ; la révocation est idempotente.

Les opérations natives Checkout, portail, résiliation et restauration sont auditées par le hook Better Auth après succès, sans données de paiement. Les événements webhook et droits manuels ont aussi leurs événements d'audit dédiés.

## Modèles et migration

- champs `stripeCustomerId` optionnels et uniques sur User et Organization ;
- `Subscription`, au format attendu par le plugin officiel ;
- `ManualEntitlement`, avec contrainte SQL imposant exactement un bénéficiaire ;
- `BillingWebhookEvent`, registre idempotent `CLAIMED|PROCESSED`.

Les migrations `20261207130000_add_billing` et `20261207131000_add_billing_webhook_claims` sont additives. Elles ne représentent jamais un accès offert par un faux abonnement.

## Variables

- `BILLING_PROVIDER=disabled|stripe`
- `STRIPE_SECRET_KEY=sk_test_…|sk_live_…`
- `STRIPE_WEBHOOK_SECRET=whsec_…`
- `STRIPE_PRO_PRICE_ID=price_…`
- `STRIPE_BUSINESS_PRICE_ID=price_…`
- `BILLING_TRIAL_DAYS` (0 à 365, 14 par défaut)

Quand le fournisseur vaut `stripe`, toutes les variables Stripe sont validées au démarrage serveur. Dans Stripe, abonner le webhook aux événements exigés par le plugin : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated` et `customer.subscription.deleted`.

## Interface, tests et retrait

- `/app/billing` : abonnement individuel, plans, portail et droits effectifs ;
- `/app/organizations/[id]/billing` : même gestion, sous permission d'organisation ;
- `/admin/entitlements` : attribution et révocation des droits manuels.

Les tests PostgreSQL couvrent permissions, calcul des droits, expiration/révocation, audit et absence de faux abonnement. Le test webhook produit une signature Stripe locale avec le SDK officiel, vérifie le rejet d'une mauvaise signature et la déduplication, sans appeler un service externe ni une base de production.

Points d'assemblage : packages `@better-auth/stripe` et `stripe`, plugin serveur/client Auth, champs Prisma User/Organization, schéma Billing, route Auth, routeur tRPC `billing`, pages, navigation, variables et tests. Pour retirer Billing d'une nouvelle configuration, retirer ensemble ces points ; dans une application déjà migrée, conserver l'historique SQL et créer une migration de retrait explicite seulement après traitement des abonnements.
