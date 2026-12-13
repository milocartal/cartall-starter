import { describe, expect, it } from "vitest";

const pdfEnabled = process.env.PDF_INTEGRATION === "true";
const describePdf = pdfEnabled ? describe : describe.skip;

describePdf("PDF generation with real Chromium", () => {
  it("returns a bounded PDF buffer from the controlled template", async () => {
    Object.assign(process.env, {
      PDF_PROVIDER: "puppeteer",
      PDF_CHROMIUM_EXECUTABLE_PATH: process.env.PDF_CHROMIUM_EXECUTABLE_PATH,
      PDF_MAX_CONCURRENT: "1",
      PDF_TIMEOUT_MS: "30000",
      PDF_MAX_HTML_KB: "256",
      PDF_MAX_OUTPUT_MB: "10",
      PDF_ALLOW_REMOTE_RESOURCES: "false"
    });
    const { examplePdfDocument, generateExamplePdf } =
      await import("@/modules/pdf/server/pdf.service");
    const pdf = await generateExamplePdf(examplePdfDocument, {
      format: "A4",
      landscape: false,
      headerText: "Test isolé",
      footerText: "Cart'All"
    });
    expect(pdf.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    expect(pdf.byteLength).toBeGreaterThan(1000);
    expect(pdf.byteLength).toBeLessThan(10 * 1024 * 1024);
  }, 40_000);
});
