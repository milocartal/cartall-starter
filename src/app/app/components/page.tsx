import type { Metadata } from "next";
import {
  Breadcrumbs,
  PageContainer,
  PageHeader
} from "@/components/design-system";
import { Header } from "@/components/navigation";
import { ComponentGallery } from "@/modules/design-system/components/component-gallery";

export const metadata: Metadata = { title: "Galerie de composants" };

export default function ComponentsPage() {
  return (
    <>
      <Header title="Composants" />
      <PageContainer>
        <Breadcrumbs
          items={[
            { label: "Application", href: "/app" },
            { label: "Composants" }
          ]}
        />
        <PageHeader
          title="Design System"
          description="Galerie de référence des composants réutilisables Cart’All, en modes clair et sombre."
        />
        <ComponentGallery />
      </PageContainer>
    </>
  );
}
