import { describe, expect, it } from "vitest";
import { examplePdfDataSchema, pdfOptionsSchema } from "@/modules/pdf/schemas";
import {
  assertSafeRemoteResource,
  isPrivateOrReservedAddress
} from "@/modules/pdf/server/resource-policy";
import { renderExamplePdfTemplate } from "@/modules/pdf/server/template";

describe("PDF templates and resource policy", () => {
  it("escapes every user-controlled template value", () => {
    const html = renderExamplePdfTemplate({
      title: '<script>alert("x")</script>',
      summary: "<img src=x onerror=alert(1)>",
      rows: [{ label: "<b>Label</b>", value: "&value" }]
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&amp;value");
  });

  it("bounds document data and PDF layout options", () => {
    expect(() =>
      examplePdfDataSchema.parse({ title: "", summary: "ok", rows: [] })
    ).toThrow();
    expect(() => pdfOptionsSchema.parse({ marginTopMm: 101 })).toThrow();
  });

  it("blocks loopback, private, link-local and documentation networks", () => {
    for (const address of [
      "127.0.0.1",
      "10.0.0.1",
      "169.254.169.254",
      "172.16.0.1",
      "192.168.1.1",
      "::1",
      "fd00::1",
      "2001:db8::1",
      "198.51.100.10"
    ]) {
      expect(isPrivateOrReservedAddress(address)).toBe(true);
    }
    expect(isPrivateOrReservedAddress("1.1.1.1")).toBe(false);
  });

  it("rejects hosts outside the explicit allowlist before DNS access", async () => {
    await expect(
      assertSafeRemoteResource(
        "https://localhost/private",
        new Set(["cdn.example.com"])
      )
    ).rejects.toThrow("not allowed");
  });
});
