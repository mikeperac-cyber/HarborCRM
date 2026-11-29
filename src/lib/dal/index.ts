import crypto from "crypto";
import { cache } from "react";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import type {
  InvoiceStatus,
  MilestoneStatus,
  ProjectStatus,
  User,
  Workspace,
} from "@prisma/client";

export const FREE_PLAN_CLIENT_LIMIT = 3;

export type AuthenticatedUser = Pick<
  User,
  "id" | "email" | "name" | "image" | "role" | "workspaceId"
>;

export type WorkspaceContext = {
  user: AuthenticatedUser;
  workspace: Workspace;
  workspaceId: string;
};

export function generatePortalToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

/**
 * Verifies the caller has an active Auth.js session and returns their user record.
 * Cached per-request so layout + page don't duplicate DB queries.
 * Redirects to /login when unauthenticated.
 */
export const requireAuth = cache(async (): Promise<AuthenticatedUser> => {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      workspaceId: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  return user;
});

/**
 * Verifies the caller is authenticated AND belongs to a Workspace.
 * Cached per-request so layout + page share the same resolved context.
 * Redirects to /onboarding if they have not created a Workspace yet.
 * Use this at the entry point of every dashboard page, Server Action, and API route.
 */
export const requireWorkspace = cache(async (): Promise<WorkspaceContext> => {
  const user = await requireAuth();

  if (!user.workspaceId) {
    redirect("/onboarding");
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: user.workspaceId },
  });

  if (!workspace) {
    redirect("/onboarding");
  }

  return {
    user,
    workspace,
    workspaceId: workspace.id,
  };
});

/**
 * Non-redirecting workspace auth helper for API Route Handlers.
 * Returns null if unauthenticated or if the user has no workspace yet.
 */
export async function getWorkspaceContextForApi(): Promise<WorkspaceContext | null> {
  const session = await auth();
  if (!session?.user?.id) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      workspaceId: true,
    },
  });

  if (!user?.workspaceId) return null;

  const workspace = await prisma.workspace.findUnique({
    where: { id: user.workspaceId },
  });

  if (!workspace) return null;

  return {
    user,
    workspace,
    workspaceId: workspace.id,
  };
}

/**
 * Creates a new Workspace and binds the current user to it as owner in a single transaction.
 */
export async function createWorkspaceForUser(
  userId: string,
  input: { name: string; slug?: string }
): Promise<Workspace> {
  const existingUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { workspaceId: true },
  });

  if (existingUser?.workspaceId) {
    const existing = await prisma.workspace.findUnique({
      where: { id: existingUser.workspaceId },
    });
    if (existing) {
      return existing;
    }
  }

  const baseSlug = slugify(input.slug || input.name) || "workspace";
  let candidateSlug = baseSlug;
  let suffix = 1;

  for (let attempt = 0; attempt < 25; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const workspace = await tx.workspace.create({
          data: {
            name: input.name,
            slug: candidateSlug,
            plan: "free",
          },
        });

        await tx.user.update({
          where: { id: userId },
          data: {
            workspaceId: workspace.id,
            role: "owner",
          },
        });

        return workspace;
      });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        candidateSlug = `${baseSlug}-${suffix}`;
        suffix += 1;
        continue;
      }
      throw err;
    }
  }

  throw new Error("Could not allocate a unique workspace slug.");
}

/**
 * Single tenant-scoped Data Access Layer.
 * Every query is bound to `workspaceId` so cross-tenant reads/writes are impossible by construction.
 */
export function scopedDal(workspaceId: string) {
  return {
    workspace: {
      get: () =>
        prisma.workspace.findUniqueOrThrow({
          where: { id: workspaceId },
        }),
      updateSettings: (data: {
        name: string;
        brandColor: string;
        logoUrl?: string | null;
      }) =>
        prisma.workspace.update({
          where: { id: workspaceId },
          data: {
            name: data.name,
            brandColor: data.brandColor,
            logoUrl: data.logoUrl || null,
          },
        }),
      setStripeCustomerId: (stripeCustomerId: string) =>
        prisma.workspace.update({
          where: { id: workspaceId },
          data: { stripeCustomerId },
        }),
      getRecentActivity: async () => {
        const [recentMessages, upcomingMilestones] = await Promise.all([
          prisma.message.findMany({
            where: { project: { workspaceId } },
            include: {
              project: {
                select: {
                  id: true,
                  name: true,
                  client: { select: { id: true, name: true } },
                },
              },
            },
            orderBy: { createdAt: "desc" },
            take: 5,
          }),
          prisma.milestone.findMany({
            where: {
              project: {
                workspaceId,
                status: { not: "archived" },
              },
              status: { not: "done" },
            },
            include: {
              project: {
                select: {
                  id: true,
                  name: true,
                  client: { select: { id: true, name: true } },
                },
              },
            },
            orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
            take: 5,
          }),
        ]);

        return { recentMessages, upcomingMilestones };
      },
      getStats: async () => {
        const [clientCount, projectCount, assetCount, activeProjectCount] =
          await Promise.all([
            prisma.client.count({ where: { workspaceId } }),
            prisma.project.count({ where: { workspaceId } }),
            prisma.asset.count({
              where: { project: { workspaceId } },
            }),
            prisma.project.count({
              where: {
                workspaceId,
                status: { in: ["in_progress", "review"] },
              },
            }),
          ]);

        return {
          clientCount,
          projectCount,
          assetCount,
          activeProjectCount,
        };
      },
    },

    clients: {
      list: () =>
        prisma.client.findMany({
          where: { workspaceId },
          include: {
            _count: {
              select: { projects: true, invoices: true },
            },
          },
          orderBy: { createdAt: "desc" },
        }),

      listOptions: () =>
        prisma.client.findMany({
          where: { workspaceId },
          select: { id: true, name: true, company: true },
          orderBy: { createdAt: "desc" },
        }),

      getById: (clientId: string) =>
        prisma.client.findFirst({
          where: { id: clientId, workspaceId },
          include: {
            projects: {
              orderBy: { updatedAt: "desc" },
              include: {
                _count: {
                  select: { milestones: true, assets: true, messages: true },
                },
              },
            },
            invoices: {
              orderBy: { createdAt: "desc" },
            },
          },
        }),

      count: () => prisma.client.count({ where: { workspaceId } }),

      create: async (data: {
        name: string;
        email: string;
        company?: string | null;
      }) => {
        return prisma.client.create({
          data: {
            workspaceId,
            name: data.name,
            email: data.email,
            company: data.company || null,
            portalToken: generatePortalToken(),
          },
        });
      },

      createWithinLimit: async (
        limit: number,
        data: {
          name: string;
          email: string;
          company?: string | null;
        }
      ) => {
        return prisma.$transaction(
          async (tx) => {
            const existingCount = await tx.client.count({
              where: { workspaceId },
            });
            if (existingCount >= limit) {
              return null;
            }
            return tx.client.create({
              data: {
                workspaceId,
                name: data.name,
                email: data.email,
                company: data.company || null,
                portalToken: generatePortalToken(),
              },
            });
          },
          { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
        );
      },

      update: async (
        clientId: string,
        data: { name: string; email: string; company?: string | null }
      ) => {
        const result = await prisma.client.updateMany({
          where: { id: clientId, workspaceId },
          data: {
            name: data.name,
            email: data.email,
            company: data.company || null,
          },
        });
        return result.count > 0;
      },

      regeneratePortalToken: async (clientId: string) => {
        const nextToken = generatePortalToken();
        const result = await prisma.client.updateMany({
          where: { id: clientId, workspaceId },
          data: { portalToken: nextToken },
        });
        return result.count > 0 ? nextToken : null;
      },

      delete: async (clientId: string) => {
        const result = await prisma.client.deleteMany({
          where: { id: clientId, workspaceId },
        });
        return result.count > 0;
      },
    },

    projects: {
      list: (filters?: { status?: ProjectStatus; clientId?: string }) =>
        prisma.project.findMany({
          where: {
            workspaceId,
            ...(filters?.status ? { status: filters.status } : {}),
            ...(filters?.clientId ? { clientId: filters.clientId } : {}),
          },
          include: {
            client: {
              select: { id: true, name: true, company: true, portalToken: true },
            },
            _count: {
              select: { milestones: true, assets: true, messages: true },
            },
          },
          orderBy: { updatedAt: "desc" },
        }),

      exists: async (projectId: string) => {
        const found = await prisma.project.findFirst({
          where: { id: projectId, workspaceId },
          select: { id: true },
        });
        return Boolean(found);
      },

      getById: (projectId: string) =>
        prisma.project.findFirst({
          where: { id: projectId, workspaceId },
          include: {
            client: {
              select: {
                id: true,
                name: true,
                email: true,
                company: true,
                portalToken: true,
              },
            },
            milestones: {
              orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
            },
            assets: {
              orderBy: { createdAt: "desc" },
            },
            messages: {
              orderBy: { createdAt: "asc" },
            },
          },
        }),

      create: async (data: {
        clientId: string;
        name: string;
        status: ProjectStatus;
        description?: string | null;
      }) => {
        // Verify client belongs to the same workspace before creating project.
        const client = await prisma.client.findFirst({
          where: { id: data.clientId, workspaceId },
          select: { id: true },
        });
        if (!client) {
          throw new Error("Client not found in this workspace.");
        }

        return prisma.project.create({
          data: {
            workspaceId,
            clientId: client.id,
            name: data.name,
            status: data.status,
            description: data.description || null,
          },
        });
      },

      update: async (
        projectId: string,
        data: {
          clientId: string;
          name: string;
          status: ProjectStatus;
          description?: string | null;
        }
      ) => {
        const client = await prisma.client.findFirst({
          where: { id: data.clientId, workspaceId },
          select: { id: true },
        });
        if (!client) {
          throw new Error("Client not found in this workspace.");
        }

        const result = await prisma.project.updateMany({
          where: { id: projectId, workspaceId },
          data: {
            clientId: client.id,
            name: data.name,
            status: data.status,
            description: data.description || null,
          },
        });
        return result.count > 0;
      },

      updateStatus: async (projectId: string, status: ProjectStatus) => {
        const result = await prisma.project.updateMany({
          where: { id: projectId, workspaceId },
          data: { status },
        });
        return result.count > 0;
      },

      delete: async (projectId: string) => {
        const result = await prisma.project.deleteMany({
          where: { id: projectId, workspaceId },
        });
        return result.count > 0;
      },
    },

    milestones: {
      create: async (
        projectId: string,
        data: { title: string; dueDate?: Date | null }
      ) => {
        const project = await prisma.project.findFirst({
          where: { id: projectId, workspaceId },
          select: { id: true },
        });
        if (!project) {
          throw new Error("Project not found in this workspace.");
        }

        return prisma.milestone.create({
          data: {
            projectId: project.id,
            title: data.title,
            dueDate: data.dueDate ?? null,
          },
        });
      },

      updateStatus: async (milestoneId: string, status: MilestoneStatus) => {
        const result = await prisma.milestone.updateMany({
          where: {
            id: milestoneId,
            project: { workspaceId },
          },
          data: { status },
        });
        return result.count > 0;
      },

      delete: async (milestoneId: string) => {
        const result = await prisma.milestone.deleteMany({
          where: {
            id: milestoneId,
            project: { workspaceId },
          },
        });
        return result.count > 0;
      },
    },

    assets: {
      listByWorkspace: () =>
        prisma.asset.findMany({
          where: { project: { workspaceId } },
          include: {
            project: {
              select: {
                id: true,
                name: true,
                client: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),

      getById: (assetId: string) =>
        prisma.asset.findFirst({
          where: {
            id: assetId,
            project: { workspaceId },
          },
          include: {
            project: {
              select: { id: true, workspaceId: true },
            },
          },
        }),

      create: async (data: {
        projectId: string;
        name: string;
        storageKey: string;
        mime: string;
        size: number;
        uploadedBy: string;
      }) => {
        const project = await prisma.project.findFirst({
          where: { id: data.projectId, workspaceId },
          select: { id: true },
        });
        if (!project) {
          throw new Error("Project not found in this workspace.");
        }

        return prisma.asset.create({
          data: {
            projectId: project.id,
            name: data.name,
            storageKey: data.storageKey,
            mime: data.mime,
            size: data.size,
            uploadedBy: data.uploadedBy,
          },
        });
      },

      delete: async (assetId: string) => {
        const asset = await prisma.asset.findFirst({
          where: { id: assetId, project: { workspaceId } },
          select: { id: true, projectId: true, storageKey: true },
        });
        if (!asset) return null;

        await prisma.asset.delete({ where: { id: asset.id } });
        return asset;
      },
    },

    messages: {
      createAsMember: async (data: {
        projectId: string;
        userId: string;
        body: string;
      }) => {
        const project = await prisma.project.findFirst({
          where: { id: data.projectId, workspaceId },
          include: {
            client: {
              select: { id: true, name: true, email: true, portalToken: true },
            },
          },
        });
        if (!project) {
          throw new Error("Project not found in this workspace.");
        }

        const message = await prisma.message.create({
          data: {
            projectId: project.id,
            authorType: "member",
            authorId: data.userId,
            body: data.body,
          },
        });

        return { message, project };
      },
    },

    invoices: {
      list: (status?: InvoiceStatus) =>
        prisma.invoice.findMany({
          where: {
            workspaceId,
            ...(status ? { status } : {}),
          },
          include: {
            client: {
              select: {
                id: true,
                name: true,
                email: true,
                company: true,
                portalToken: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        }),

      create: async (data: {
        clientId: string;
        number: string;
        amountCents: number;
        currency: string;
        status: InvoiceStatus;
        dueDate?: Date | null;
      }) => {
        const client = await prisma.client.findFirst({
          where: { id: data.clientId, workspaceId },
          select: { id: true, name: true, email: true, portalToken: true },
        });
        if (!client) {
          throw new Error("Client not found in this workspace.");
        }

        const invoice = await prisma.invoice.create({
          data: {
            workspaceId,
            clientId: client.id,
            number: data.number,
            amountCents: data.amountCents,
            currency: data.currency,
            status: data.status,
            dueDate: data.dueDate ?? null,
          },
        });

        return { invoice, client };
      },

      updateStatus: async (invoiceId: string, status: InvoiceStatus) => {
        const existing = await prisma.invoice.findFirst({
          where: { id: invoiceId, workspaceId },
          include: {
            client: {
              select: { id: true, name: true, email: true, portalToken: true },
            },
          },
        });
        if (!existing) return null;

        const updated = await prisma.invoice.update({
          where: { id: existing.id },
          data: { status },
        });

        return { invoice: updated, client: existing.client, previousStatus: existing.status };
      },

      delete: async (invoiceId: string) => {
        const result = await prisma.invoice.deleteMany({
          where: { id: invoiceId, workspaceId },
        });
        return result.count > 0;
      },
    },
  };
}

/**
 * Passwordless client portal read query, strictly scoped to a single Client via portalToken.
 * Cached per-request so generateMetadata and the page component share one query.
 */
export const getClientPortalByToken = cache(async (portalToken: string) => {
  if (!portalToken || portalToken.length < 16) return null;

  return prisma.client.findUnique({
    where: { portalToken },
    select: {
      id: true,
      name: true,
      email: true,
      company: true,
      portalToken: true,
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
          brandColor: true,
          logoUrl: true,
        },
      },
      projects: {
        where: {
          status: { not: "archived" },
        },
        orderBy: { updatedAt: "desc" },
        include: {
          milestones: {
            orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
          },
          assets: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              name: true,
              mime: true,
              size: true,
              createdAt: true,
            },
          },
          messages: {
            orderBy: { createdAt: "asc" },
          },
        },
      },
      invoices: {
        where: {
          status: { in: ["sent", "paid"] },
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          number: true,
          amountCents: true,
          currency: true,
          status: true,
          dueDate: true,
          createdAt: true,
        },
      },
    },
  });
});

/**
 * Passwordless client message creation, verifying the project belongs to the portalToken's client.
 */
export async function createClientPortalMessage(data: {
  portalToken: string;
  projectId: string;
  body: string;
}) {
  const project = await prisma.project.findFirst({
    where: {
      id: data.projectId,
      client: { portalToken: data.portalToken },
    },
    include: {
      client: {
        select: { id: true, name: true, email: true, portalToken: true },
      },
      workspace: {
        select: {
          id: true,
          name: true,
          brandColor: true,
          users: {
            select: { email: true, name: true },
            take: 5,
          },
        },
      },
    },
  });

  if (!project) {
    return null;
  }

  const message = await prisma.message.create({
    data: {
      projectId: project.id,
      authorType: "client",
      authorId: project.client.id,
      body: data.body,
    },
  });

  return { message, project };
}

/**
 * Syncs Workspace billing plan from verified Stripe webhook events.
 */
export async function syncWorkspaceSubscription(params: {
  workspaceId?: string | null;
  stripeCustomerId?: string | null;
  stripeSubId?: string | null;
  plan: "free" | "pro";
}) {
  if (params.workspaceId) {
    await prisma.workspace.updateMany({
      where: { id: params.workspaceId },
      data: {
        plan: params.plan,
        ...(params.stripeCustomerId
          ? { stripeCustomerId: params.stripeCustomerId }
          : {}),
        stripeSubId: params.stripeSubId ?? null,
      },
    });
    return;
  }

  if (params.stripeCustomerId) {
    await prisma.workspace.updateMany({
      where: { stripeCustomerId: params.stripeCustomerId },
      data: {
        plan: params.plan,
        stripeSubId: params.stripeSubId ?? null,
      },
    });
  }
}
