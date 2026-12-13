import Link from "next/link";
import { api } from "@/trpc/server";
import { Header } from "@/components/navigation";
import {
  PageContainer,
  PageHeader,
  StatCard
} from "@/components/design-system";
import { Building2, Users } from "lucide-react";

export default async function AdminPage() {
  const [users, organizations] = await Promise.all([
    api.user.list({ page: 1, pageSize: 1 }),
    api.organization.adminList({ page: 1, pageSize: 1 })
  ]);
  return (
    <>
      <Header title="Administration" />
      <PageContainer className="max-w-6xl">
        <PageHeader
          title="Administration"
          description="Vue globale de la plateforme. Les rôles d’organisation sont distincts."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/admin/users"
            className="rounded-xl focus-visible:ring-2 focus-visible:outline-none"
          >
            <StatCard
              title="Utilisateurs"
              value={users.total}
              icon={Users}
              className="h-full transition-shadow hover:shadow-md"
            />
          </Link>
          <Link
            href="/admin/organizations"
            className="rounded-xl focus-visible:ring-2 focus-visible:outline-none"
          >
            <StatCard
              title="Organisations"
              value={organizations.total}
              icon={Building2}
              className="h-full transition-shadow hover:shadow-md"
            />
          </Link>
        </div>
      </PageContainer>
    </>
  );
}
