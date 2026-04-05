import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

import type { AuthResponse, UserTier } from "@/lib/types";

const API_BASE_URL =
  process.env.BACKEND_API_URL ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "http://127.0.0.1:8000/api/v1";

const isProduction = process.env.NODE_ENV === "production";
const authSecret = process.env.NEXTAUTH_SECRET ?? "resumelift-dev-session-secret";

if (!process.env.NEXTAUTH_SECRET) {
  process.env.NEXTAUTH_SECRET = authSecret;
}

if (!process.env.NEXTAUTH_URL && !isProduction) {
  process.env.NEXTAUTH_URL = "http://localhost:3000";
}

async function exchangeGoogleToken(idToken: string): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id_token: idToken })
  });

  if (!response.ok) {
    throw new Error("Google sign-in could not be completed.");
  }

  return (await response.json()) as AuthResponse;
}

export const authOptions: NextAuthOptions = {
  secret: authSecret,
  session: {
    strategy: "jwt"
  },
  cookies: {
    sessionToken: {
      name: isProduction ? "__Secure-resumelift.session-token" : "resumelift.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProduction
      }
    }
  },
  pages: {
    signIn: "/sign-in"
  },
  providers: [
    CredentialsProvider({
      id: "backend-token",
      name: "ResumeLift Session",
      credentials: {
        id: { label: "Id", type: "text" },
        email: { label: "Email", type: "email" },
        name: { label: "Name", type: "text" },
        tier: { label: "Tier", type: "text" },
        accessToken: { label: "Access token", type: "text" }
      },
      async authorize(credentials) {
        if (
          !credentials?.id ||
          !credentials.email ||
          !credentials.name ||
          !credentials.tier ||
          !credentials.accessToken
        ) {
          return null;
        }
        return {
          id: credentials.id,
          email: credentials.email,
          name: credentials.name,
          tier: credentials.tier as UserTier,
          accessToken: credentials.accessToken
        };
      }
    }),
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET
          })
        ]
      : [])
  ],
  callbacks: {
    async jwt({ token, user, account }) {
      if (account?.provider === "google") {
        const idToken = account.id_token;
        if (!idToken) {
          throw new Error("Google did not return an ID token.");
        }
        const payload = await exchangeGoogleToken(idToken);
        token.id = payload.user.id;
        token.email = payload.user.email;
        token.name = payload.user.full_name;
        token.accessToken = payload.access_token;
        token.tier = payload.user.tier;
        return token;
      }

      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.accessToken = (user as { accessToken?: string }).accessToken;
        token.tier = (user as { tier?: UserTier }).tier;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.name = token.name as string;
        session.user.tier = token.tier as "free" | "pro" | "premium";
        session.accessToken = token.accessToken as string;
      }
      return session;
    }
  }
};
