"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ConfirmDialog,
  CopyButton,
  DatePicker,
  DateRangePicker,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  PasswordInput,
  PermissionGuard,
  SearchInput,
  SectionHeader,
  SettingsSection,
  StatusBadge,
  SubmitButton
} from "@/components/design-system";

export function ComponentGallery() {
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <SectionHeader
          title="Actions et statuts"
          description="États sémantiques et actions accessibles au clavier."
        />
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status="success">Actif</StatusBadge>
          <StatusBadge status="warning">En attente</StatusBadge>
          <StatusBadge status="danger">Bloqué</StatusBadge>
          <StatusBadge status="info">Information</StatusBadge>
          <CopyButton value="Cart’All Starter V2" />
          <SubmitButton>Enregistrer</SubmitButton>
          <SubmitButton pending>Enregistrer</SubmitButton>
          <ConfirmDialog
            trigger={<Button variant="destructive">Supprimer</Button>}
            title="Supprimer cet élément ?"
            description="Cette démonstration n’effectue aucune suppression."
            destructive
            onConfirm={() => undefined}
          />
        </div>
      </section>

      <SettingsSection
        title="Champs de formulaire"
        description="Contrôles natifs, libellés explicites et focus visible."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <FormField label="Mot de passe" id="gallery-password">
            <PasswordInput id="gallery-password" autoComplete="new-password" />
          </FormField>
          <FormField label="Date" id="gallery-date">
            <DatePicker id="gallery-date" />
          </FormField>
          <FormField label="Recherche" id="gallery-search">
            <SearchInput
              id="gallery-search"
              value={search}
              onValueChange={setSearch}
              placeholder="Rechercher…"
            />
          </FormField>
          <DateRangePicker
            from={from}
            to={to}
            onFromChange={setFrom}
            onToChange={setTo}
          />
        </div>
      </SettingsSection>

      <section className="space-y-4">
        <SectionHeader title="États de contenu" />
        <div className="grid gap-4 lg:grid-cols-3">
          <EmptyState
            title="Aucun résultat"
            description="Modifiez les filtres ou créez un premier élément."
          />
          <ErrorState description="Le contenu n’a pas pu être chargé." />
          <LoadingState rows={2} />
        </div>
      </section>

      <PermissionGuard
        allowed={false}
        fallback={
          <p className="text-muted-foreground text-sm">
            Le contenu protégé est masqué dans cette démonstration.
          </p>
        }
      >
        <p>Contenu protégé</p>
      </PermissionGuard>
    </div>
  );
}
