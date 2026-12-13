"use client";

import { Building2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/auth-client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

export function OrganizationSwitcher() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [activeOrganizationId, setActiveOrganizationId] = useState<string>();

  useEffect(() => {
    void Promise.all([
      authClient.organization.list(),
      authClient.getSession()
    ]).then(([organizationResult, sessionResult]) => {
      setOrganizations(organizationResult.data ?? []);
      setActiveOrganizationId(
        sessionResult.data?.session.activeOrganizationId ?? undefined
      );
    });
  }, []);

  async function selectOrganization(organizationId: string) {
    await authClient.organization.setActive({ organizationId });
    setActiveOrganizationId(organizationId);
    router.push(`/app/organizations/${organizationId}/settings`);
    router.refresh();
  }

  if (!organizations.length) return null;

  return (
    <div className="px-2 pb-2 group-data-[collapsible=icon]:hidden">
      <Select value={activeOrganizationId} onValueChange={selectOrganization}>
        <SelectTrigger className="w-full">
          <Building2 className="size-4" />
          <SelectValue placeholder="Choisir une organisation" />
        </SelectTrigger>
        <SelectContent>
          {organizations.map((organization) => (
            <SelectItem key={organization.id} value={organization.id}>
              {organization.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
