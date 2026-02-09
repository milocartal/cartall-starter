import { createAuthClient } from "better-auth/client";
import type { auth } from "@/auth";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { env } from "@/env";
import router from "next/router";

export const authClient = createAuthClient({
  baseURL: env.NEXT_PUBLIC_APP_URL,
  plugins: [inferAdditionalFields<typeof auth>()]
});

export type Session = typeof authClient.$Infer.Session;

export function getSession() {
  return authClient.getSession();
}

export async function signUpEmail({
  name,
  email,
  password,
  image
}: {
  name: string;
  email: string;
  password: string;
  image?: string;
}) {
  const { data, error } = await authClient.signUp.email(
    {
      name,
      email,
      password,
      image,
      callbackURL: `${env.NEXT_PUBLIC_APP_URL}/login`
    },
    {
      onError: (ctx) => {
        // Handle the error
        if (ctx.error.status === 403) {
          alert("Please verify your email address");
        }
        //you can also show the original error message
        alert(ctx.error.message);
      }
    }
  );
  if (error) {
    throw new Error(
      error.message || "Une erreur est survenue lors de l'inscription"
    );
  }
  return data;
}

export async function signInEmail({
  email,
  password,
  rememberMe = false
}: {
  email: string;
  password: string;
  rememberMe?: boolean;
}) {
  const result = await authClient.signIn.email({
    email,
    password,
    rememberMe,
    callbackURL: `${env.NEXT_PUBLIC_APP_URL}/dashboard`
  });

  return result;
}

export async function sendVerificationEmail(email: string) {
  const { error } = await authClient.sendVerificationEmail({
    email,
    callbackURL: "/"
  });
  if (error) {
    throw new Error(
      error.message || "Une erreur est survenue lors de la connexion"
    );
  }
}

export async function signOut({ callback }: { callback?: string } = {}) {
  if (callback) {
    return await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push(callback);
        }
      }
    });
  } else {
    return await authClient.signOut();
  }
}

export async function requestPasswordReset(email: string) {
  const { data, error } = await authClient.requestPasswordReset({
    email
  });
  if (error) {
    throw new Error(
      error.message ||
        "Une erreur est survenue lors de la demande de réinitialisation"
    );
  }
  return data;
}
