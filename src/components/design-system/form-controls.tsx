"use client";

import {
  Check,
  Clipboard,
  Eye,
  EyeOff,
  LoaderCircle,
  Search,
  X
} from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function PasswordInput({
  className,
  ...props
}: React.ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        className={cn("pr-10", className)}
        type={visible ? "text" : "password"}
        {...props}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-1/2 right-1 -translate-y-1/2"
        aria-label={
          visible ? "Masquer le mot de passe" : "Afficher le mot de passe"
        }
        aria-pressed={visible}
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff /> : <Eye />}
      </Button>
    </div>
  );
}

export function FormField({
  label,
  description,
  error,
  required,
  id: providedId,
  children,
  className
}: {
  label: string;
  description?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  return (
    <div className={cn("space-y-2", className)} data-invalid={Boolean(error)}>
      <Label htmlFor={id}>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </Label>
      <div id={id}>{children}</div>
      {description && !error ? (
        <p className="text-muted-foreground text-sm">{description}</p>
      ) : null}
      {error ? (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({
  pending = false,
  pendingLabel = "Enregistrement…",
  children,
  disabled,
  ...props
}: React.ComponentProps<typeof Button> & {
  pending?: boolean;
  pendingLabel?: string;
}) {
  return (
    <Button type="submit" disabled={disabled || pending} {...props}>
      {pending ? <LoaderCircle className="animate-spin" /> : null}
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function DatePicker(
  props: Omit<React.ComponentProps<typeof Input>, "type">
) {
  return <Input type="date" {...props} />;
}

export function DateRangePicker({
  from,
  to,
  onFromChange,
  onToChange,
  className
}: {
  from?: string;
  to?: string;
  onFromChange?: (value: string) => void;
  onToChange?: (value: string) => void;
  className?: string;
}) {
  return (
    <fieldset className={cn("grid gap-3 sm:grid-cols-2", className)}>
      <legend className="sr-only">Période</legend>
      <Label className="space-y-2">
        <span>Du</span>
        <DatePicker
          value={from}
          max={to}
          onChange={(event) => onFromChange?.(event.target.value)}
        />
      </Label>
      <Label className="space-y-2">
        <span>Au</span>
        <DatePicker
          value={to}
          min={from}
          onChange={(event) => onToChange?.(event.target.value)}
        />
      </Label>
    </fieldset>
  );
}

export function SearchInput({
  value,
  onValueChange,
  onClear,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "type" | "onChange"> & {
  value?: string;
  onValueChange?: (value: string) => void;
  onClear?: () => void;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search
        aria-hidden="true"
        className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
      />
      <Input
        type="search"
        className="pr-9 pl-9"
        value={value}
        onChange={(event) => onValueChange?.(event.target.value)}
        {...props}
      />
      {value ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="absolute top-1/2 right-1 -translate-y-1/2"
          aria-label="Effacer la recherche"
          onClick={() => {
            onValueChange?.("");
            onClear?.();
          }}
        >
          <X />
        </Button>
      ) : null}
    </div>
  );
}

export function CopyButton({
  value,
  label = "Copier",
  className
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={className}
      onClick={copy}
      aria-live="polite"
    >
      {copied ? <Check /> : <Clipboard />}
      {copied ? "Copié" : label}
    </Button>
  );
}
