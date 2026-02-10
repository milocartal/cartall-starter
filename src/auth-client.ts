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
  const result = await authClient.signUp.email(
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

  return result;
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
    callbackURL: `/dashboard`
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
  const result = await authClient.requestPasswordReset({
    email
  });

  return result;
}

export async function resetPassword({
  token,
  newPassword
}: {
  token: string;
  newPassword: string;
}) {
  const result = await authClient.resetPassword({
    newPassword,
    token
  });

  return result;
}

export async function verifyEmail(token: string) {
  const result = await authClient.verifyEmail({
    query: { token }
  });

  return result;
}
