import { ChevronRight } from "lucide-react";
import Link from "next/link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({
  items,
  ariaLabel = "Fil d’Ariane"
}: {
  items: BreadcrumbItem[];
  ariaLabel?: string;
}) {
  return (
    <nav aria-label={ariaLabel}>
      <ol className="text-muted-foreground flex flex-wrap items-center gap-1 text-sm">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          return (
            <li
              className="flex items-center gap-1"
              key={`${item.label}-${index}`}
            >
              {index > 0 ? (
                <ChevronRight aria-hidden="true" className="size-4" />
              ) : null}
              {item.href && !current ? (
                <Link
                  className="hover:text-foreground focus-visible:ring-2 focus-visible:outline-none"
                  href={item.href}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={current ? "page" : undefined}
                  className={
                    current ? "text-foreground font-medium" : undefined
                  }
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
