import "server-only";
import type { ExamplePdfData } from "@/modules/pdf/schemas";

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function renderExamplePdfTemplate(data: ExamplePdfData) {
  const rows = data.rows
    .map(
      (row) =>
        `<tr><th>${escapeHtml(row.label)}</th><td>${escapeHtml(row.value)}</td></tr>`
    )
    .join("");
  const logo = data.logoDataUrl
    ? `<img class="logo" alt="" src="${data.logoDataUrl}">`
    : "";
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><style>
@page { size: auto; }
* { box-sizing: border-box; }
body { color: #172033; font: 14px/1.5 Arial, sans-serif; margin: 0; }
header { align-items: center; border-bottom: 2px solid #6d5dfc; display: flex; gap: 18px; margin-bottom: 24px; padding-bottom: 16px; }
.logo { max-height: 56px; max-width: 160px; object-fit: contain; }
h1 { font-size: 28px; margin: 0; }
.summary { color: #4b5563; white-space: pre-wrap; }
table { border-collapse: collapse; margin-top: 24px; width: 100%; }
tr { break-inside: avoid; }
th, td { border-bottom: 1px solid #dfe3ea; padding: 10px 8px; text-align: left; vertical-align: top; }
th { width: 35%; }
.page-break { break-before: page; }
</style></head><body><header>${logo}<h1>${escapeHtml(data.title)}</h1></header>
<p class="summary">${escapeHtml(data.summary)}</p><table><tbody>${rows}</tbody></table>
</body></html>`;
}
