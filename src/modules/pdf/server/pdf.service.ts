import "server-only";
import { Buffer } from "node:buffer";
import { getPdfEnv } from "@/env";
import {
  examplePdfDataSchema,
  pdfOptionsSchema,
  type ExamplePdfData,
  type PdfOptions
} from "@/modules/pdf/schemas";
import { sendMail } from "@/lib/mailer";
import { storeServerGeneratedFile } from "@/modules/storage/server/storage.service";
import { assertSafeRemoteResource } from "./resource-policy";
import { escapeHtml, renderExamplePdfTemplate } from "./template";

let activeGenerations = 0;
const waiters: Array<() => void> = [];

async function acquireSlot(maxConcurrent: number, timeoutMs: number) {
  if (activeGenerations >= maxConcurrent) {
    await new Promise<void>((resolve, reject) => {
      const waiter = () => {
        clearTimeout(timeout);
        resolve();
      };
      const timeout = setTimeout(() => {
        const index = waiters.indexOf(waiter);
        if (index >= 0) waiters.splice(index, 1);
        reject(new Error("PDF generation queue timed out."));
      }, timeoutMs);
      waiters.push(waiter);
    });
  }
  activeGenerations += 1;
  return () => {
    activeGenerations -= 1;
    waiters.shift()?.();
  };
}

function chromeTemplate(text: string, footer = false) {
  const pageNumber = footer
    ? ' · <span class="pageNumber"></span>/<span class="totalPages"></span>'
    : "";
  return `<div style="font:9px Arial;color:#667085;padding:0 14mm;width:100%;">${escapeHtml(text)}${pageNumber}</div>`;
}

async function generatePdf(html: string, options: PdfOptions) {
  const config = getPdfEnv();
  if (!config) throw new Error("PDF module is disabled.");
  if (Buffer.byteLength(html, "utf8") > config.maxHtmlBytes) {
    throw new Error("PDF HTML exceeds the configured limit.");
  }
  const release = await acquireSlot(config.maxConcurrent, config.timeoutMs);
  let browser:
    | Awaited<ReturnType<(typeof import("puppeteer-core"))["launch"]>>
    | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const operation = async () => {
      const { launch } = await import("puppeteer-core");
      browser = await launch({
        executablePath: config.executablePath,
        headless: true,
        args: [
          "--disable-dev-shm-usage",
          "--no-sandbox",
          "--js-flags=--max-old-space-size=128"
        ]
      });
      const page = await browser.newPage();
      await page.setJavaScriptEnabled(false);
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        void (async () => {
          const url = request.url();
          if (/^(?:about:|data:|blob:)/.test(url)) return request.continue();
          if (!config.allowRemoteResources)
            return request.abort("blockedbyclient");
          try {
            await assertSafeRemoteResource(url, config.allowedRemoteHosts);
            await request.continue();
          } catch {
            await request.abort("blockedbyclient");
          }
        })();
      });
      await page.setContent(html, {
        waitUntil: "domcontentloaded",
        timeout: config.timeoutMs
      });
      await page.waitForNetworkIdle({
        idleTime: 500,
        timeout: config.timeoutMs
      });
      const output = await page.pdf({
        format: options.format,
        landscape: options.landscape,
        printBackground: true,
        preferCSSPageSize: false,
        displayHeaderFooter: Boolean(options.headerText || options.footerText),
        headerTemplate: chromeTemplate(options.headerText ?? ""),
        footerTemplate: chromeTemplate(options.footerText ?? "", true),
        margin: {
          top: `${options.marginTopMm}mm`,
          right: `${options.marginRightMm}mm`,
          bottom: `${options.marginBottomMm}mm`,
          left: `${options.marginLeftMm}mm`
        }
      });
      if (output.byteLength > config.maxOutputBytes) {
        throw new Error("Generated PDF exceeds the configured limit.");
      }
      return Buffer.from(output);
    };
    return await Promise.race([
      operation(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("PDF generation timed out.")),
          config.timeoutMs
        );
      })
    ]);
  } finally {
    if (timeout) clearTimeout(timeout);
    await browser?.close().catch(() => undefined);
    release();
  }
}

export async function generateExamplePdf(
  rawData: ExamplePdfData,
  rawOptions: Partial<PdfOptions> = {}
) {
  const data = examplePdfDataSchema.parse(rawData);
  const options = pdfOptionsSchema.parse(rawOptions);
  return generatePdf(renderExamplePdfTemplate(data), options);
}

export async function generateAndStoreExamplePdf(input: {
  userId: string;
  organizationId?: string;
  name: string;
  data: ExamplePdfData;
  options?: Partial<PdfOptions>;
}) {
  const pdf = await generateExamplePdf(input.data, input.options);
  return storeServerGeneratedFile(input.userId, {
    name: input.name,
    mimeType: "application/pdf",
    bytes: pdf,
    organizationId: input.organizationId
  });
}

export async function generateAndEmailExamplePdf(input: {
  to: string;
  subject: string;
  filename: string;
  data: ExamplePdfData;
  options?: Partial<PdfOptions>;
}) {
  const pdf = await generateExamplePdf(input.data, input.options);
  return sendMail({
    to: input.to,
    subject: input.subject,
    html: "<p>Votre document PDF sécurisé est joint à cet email.</p>",
    text: "Votre document PDF sécurisé est joint à cet email.",
    attachments: [{ filename: input.filename, content: pdf }]
  });
}

export const examplePdfDocument: ExamplePdfData = {
  title: "Rapport Cart'All Starter",
  summary:
    "Exemple de document produit depuis un template HTML maîtrisé, sans navigation vers une page fournie par l'utilisateur.",
  rows: [
    { label: "Générateur", value: "Puppeteer Core" },
    { label: "Ressources externes", value: "Bloquées par défaut" },
    { label: "Stockage", value: "Intégration S3 privée optionnelle" }
  ]
};
