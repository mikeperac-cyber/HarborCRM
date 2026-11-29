import NextAuth from "next-auth";
import type { NextAuthConfig } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Google from "next-auth/providers/google";
import Resend from "next-auth/providers/resend";
import { Resend as ResendClient } from "resend";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email: string;
      name?: string | null;
      image?: string | null;
      workspaceId: string | null;
      role: UserRole;
    };
  }
}

export const isGoogleAuthEnabled = Boolean(
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
);

const providers: NextAuthConfig["providers"] = [
  Resend({
    apiKey: process.env.RESEND_API_KEY || "re_dev_placeholder",
    from: process.env.EMAIL_FROM || "Harbor <noreply@harbor.local>",
    async sendVerificationRequest({ identifier: email, url, provider }) {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey || apiKey === "re_dev_placeholder") {
        // Local dev convenience: print the magic link to server logs when Resend isn't configured yet.
        console.info("\n====================================================");
        console.info(`[Harbor Auth] Magic sign-in link for ${email}:`);
        console.info(url);
        console.info("====================================================\n");
        return;
      }

      const resend = new ResendClient(apiKey);
      const { error } = await resend.emails.send({
        from: provider.from || "Harbor <noreply@harbor.local>",
        to: email,
        subject: "Sign in to Harbor",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #0f172a;">
            <h1 style="font-size: 20px; font-weight: 600; margin-bottom: 12px;">Sign in to Harbor</h1>
            <p style="font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px;">
              Click the button below to securely sign in to your workspace. This link expires in 24 hours.
            </p>
            <a href="${url}" style="display: inline-block; background-color: #0f172a; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 12px 20px; border-radius: 8px;">
              Sign in to Harbor
            </a>
            <p style="font-size: 12px; color: #94a3b8; margin-top: 24px;">
              If you didn't request this email, you can safely ignore it.
            </p>
          </div>
        `,
      });

      if (error) {
        throw new Error(`Failed to send verification email: ${error.message}`);
      }
    },
  }),
];

if (isGoogleAuthEnabled) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID!,
      clientSecret: process.env.AUTH_GOOGLE_SECRET!,
      allowDangerousEmailAccountLinking: true,
    })
  );
}

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "database",
  },
  pages: {
    signIn: "/login",
    verifyRequest: "/login/verify",
    error: "/login",
  },
  providers,
  callbacks: {
    async session({ session, user }) {
      const adapterUser = user as typeof user & {
        workspaceId?: string | null;
        role?: UserRole;
      };

      let workspaceId = adapterUser.workspaceId;
      let role = adapterUser.role;

      if (workspaceId === undefined || role === undefined) {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { workspaceId: true, role: true },
        });
        workspaceId = dbUser?.workspaceId ?? null;
        role = dbUser?.role ?? "owner";
      }

      if (session.user) {
        session.user.id = user.id;
        session.user.workspaceId = workspaceId;
        session.user.role = role;
      }

      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
