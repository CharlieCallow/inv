import type { NextAuthConfig } from "next-auth";

// Edge-safe config. Do NOT import bcrypt, Prisma, or anything Node-only here —
// this config is used by middleware, which runs on the Edge runtime.
export const authConfig = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [], // real providers live in lib/auth.ts
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.id = (user as { id: string }).id;
        token.role = (user as { role: "admin" | "broker" | "viewer" }).role;
        token.organizationId = (user as { organizationId: string }).organizationId;
      }
      return token;
    },
    session: ({ session, token }) => {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "admin" | "broker" | "viewer";
        session.user.organizationId = token.organizationId as string;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
