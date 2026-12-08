"use client";

import { CreditCard, ExternalLink } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/auth-client";
import { StatusBadge } from "@/components/design-system";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import type { BillingPlanName } from "@/modules/billing/plans";

type SubscriptionView = {
  id: string;
  plan: string;
  status: string;
  stripeSubscriptionId: string | null;
  periodEnd: Date | null;
  trialEnd: Date | null;
  cancelAtPeriodEnd: boolean | null;
  seats: number | null;
  billingInterval: string | null;
};

type PlanView = {
  name: BillingPlanName;
  label: string;
  description: string;
  entitlements: Record<string, boolean | number>;
};

function errorMessage(error: { message?: string } | null) {
  return error?.message ?? "L'opération de facturation a échoué.";
}

export function BillingSettings({
  enabled,
  canManage,
  organizationId,
  plans,
  subscriptions,
  entitlements
}: {
  enabled: boolean;
  canManage: boolean;
  organizationId?: string;
  plans: PlanView[];
  subscriptions: SubscriptionView[];
  entitlements: Record<string, boolean | number | string>;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const active = subscriptions[0];
  const scope = organizationId
    ? { referenceId: organizationId, customerType: "organization" as const }
    : { customerType: "user" as const };

  async function choosePlan(plan: BillingPlanName) {
    setPending(plan);
    const result = await authClient.subscription.upgrade({
      plan,
      ...scope,
      subscriptionId: active?.stripeSubscriptionId ?? undefined,
      successUrl: `${window.location.pathname}?billing=success`,
      cancelUrl: `${window.location.pathname}?billing=cancelled`
    });
    setPending(null);
    if (result.error) toast.error(errorMessage(result.error));
  }

  async function openPortal() {
    setPending("portal");
    const result = await authClient.subscription.billingPortal({
      ...scope,
      returnUrl: window.location.pathname
    });
    setPending(null);
    if (result.error) toast.error(errorMessage(result.error));
  }

  return (
    <div className="space-y-6">
      {!enabled ? (
        <Card>
          <CardHeader>
            <CardTitle>Billing désactivé</CardTitle>
            <CardDescription>
              Configurez Stripe côté serveur pour activer Checkout, le portail
              client et les abonnements.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Abonnement actuel</CardTitle>
          <CardDescription>
            Le statut affiché provient des webhooks Stripe vérifiés.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium capitalize">
                {active?.plan ?? "free"}
              </span>
              <StatusBadge status={active ? "success" : "neutral"}>
                {active?.status ?? "gratuit"}
              </StatusBadge>
            </div>
            {active?.periodEnd ? (
              <p className="text-muted-foreground mt-1 text-sm">
                {active.cancelAtPeriodEnd ? "Fin" : "Renouvellement"} le{" "}
                {active.periodEnd.toLocaleDateString("fr-FR")}
              </p>
            ) : null}
          </div>
          {enabled && active && canManage ? (
            <Button
              variant="outline"
              disabled={pending === "portal"}
              onClick={() => void openPortal()}
            >
              <CreditCard /> Gérer dans Stripe <ExternalLink />
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.name}>
            <CardHeader>
              <CardTitle>{plan.label}</CardTitle>
              <CardDescription>{plan.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="text-muted-foreground space-y-1 text-sm">
                {Object.entries(plan.entitlements).map(([key, value]) => (
                  <li key={key}>
                    {key} : {String(value)}
                  </li>
                ))}
              </ul>
              {plan.name !== "free" ? (
                <Button
                  className="w-full"
                  disabled={
                    !enabled ||
                    !canManage ||
                    pending !== null ||
                    active?.plan === plan.name
                  }
                  onClick={() => void choosePlan(plan.name)}
                >
                  {active ? "Changer de plan" : "Choisir ce plan"}
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Droits effectifs</CardTitle>
          <CardDescription>
            Calculés côté serveur à partir du plan actif et des attributions
            manuelles non expirées.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 sm:grid-cols-2">
            {Object.entries(entitlements).map(([key, value]) => (
              <div key={key} className="rounded-md border p-3">
                <dt className="text-muted-foreground text-xs">{key}</dt>
                <dd className="font-medium">{String(value)}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
