import { getSession } from "@/auth";
import {
  examplePdfDocument,
  generateExamplePdf
} from "@/modules/pdf/server/pdf.service";

export async function GET() {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  try {
    const pdf = await generateExamplePdf(examplePdfDocument, {
      footerText: "Cart'All Starter"
    });
    return new Response(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": 'attachment; filename="cartall-example.pdf"',
        "cache-control": "private, no-store"
      }
    });
  } catch {
    return new Response("PDF generation unavailable", { status: 503 });
  }
}
