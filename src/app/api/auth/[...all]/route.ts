import { auth } from "@/auth";
import { toNextJsHandler } from "better-auth/next-js";
import {
  claimVerifiedStripeWebhook,
  releaseStripeWebhookClaim
} from "@/modules/billing/server/billing-webhook";

const handlers = toNextJsHandler(auth);

export const GET = handlers.GET;

export async function POST(request: Request) {
  if (new URL(request.url).pathname.endsWith("/stripe/webhook")) {
    const claim = await claimVerifiedStripeWebhook(request);
    if (claim?.state === "duplicate") {
      return Response.json({ success: true });
    }
    if (claim?.state === "processing") {
      return Response.json(
        { success: false, error: "Webhook processing in progress." },
        { status: 409 }
      );
    }
    const response = await handlers.POST(request);
    if (claim?.state === "claimed" && !response.ok) {
      await releaseStripeWebhookClaim(claim.event.id);
    }
    return response;
  }
  return handlers.POST(request);
}
