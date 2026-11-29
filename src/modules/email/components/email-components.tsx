import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text
} from "react-email";
import { appConfig } from "@/config/app";

export function EmailLayout({
  preview,
  children
}: {
  preview: string;
  children: React.ReactNode;
}) {
  return (
    <Html lang={appConfig.language}>
      <Head />
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: "#f4f4f5",
          fontFamily: "Arial, sans-serif",
          margin: 0
        }}
      >
        <Container
          style={{
            backgroundColor: "#ffffff",
            margin: "32px auto",
            maxWidth: "600px",
            padding: "32px",
            borderRadius: "8px"
          }}
        >
          {children}
        </Container>
      </Body>
    </Html>
  );
}

export function EmailHeader({ children }: { children: React.ReactNode }) {
  return (
    <Heading style={{ color: "#18181b", fontSize: "24px", margin: "0 0 24px" }}>
      {children}
    </Heading>
  );
}

export function EmailFooter() {
  return (
    <>
      <Hr style={{ borderColor: "#e4e4e7", margin: "28px 0 16px" }} />
      <Text style={{ color: "#71717a", fontSize: "12px", margin: 0 }}>
        {appConfig.name}
      </Text>
    </>
  );
}

export function EmailButton({
  href,
  children
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Section style={{ margin: "28px 0" }}>
      <Button
        href={href}
        style={{
          backgroundColor: "#18181b",
          borderRadius: "6px",
          color: "#ffffff",
          padding: "12px 18px",
          textDecoration: "none"
        }}
      >
        {children}
      </Button>
    </Section>
  );
}

export function EmailText({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{ color: "#3f3f46", fontSize: "15px", lineHeight: "24px" }}>
      {children}
    </Text>
  );
}
