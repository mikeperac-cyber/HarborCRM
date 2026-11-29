import { PrismaClient, Plan, ProjectStatus, MilestoneStatus, InvoiceStatus, MessageAuthorType } from "@prisma/client";
import crypto from "crypto";

const prisma = new PrismaClient();

function generateToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

async function main() {
  console.log("Seeding Harbor demo data...");

  // 1. Demo Workspace
  const workspace = await prisma.workspace.upsert({
    where: { slug: "northstar-studio" },
    update: {},
    create: {
      name: "Northstar Creative Studio",
      slug: "northstar-studio",
      plan: Plan.free,
    },
  });

  // 2. Demo Owner User
  const owner = await prisma.user.upsert({
    where: { email: "alex@northstar.studio" },
    update: { workspaceId: workspace.id },
    create: {
      email: "alex@northstar.studio",
      name: "Alex Rivera",
      role: "owner",
      workspaceId: workspace.id,
      emailVerified: new Date(),
    },
  });

  // 3. Two Demo Clients
  let acmeClient = await prisma.client.findFirst({
    where: { workspaceId: workspace.id, email: "maya@acmecorp.io" },
  });
  if (!acmeClient) {
    acmeClient = await prisma.client.create({
      data: {
        workspaceId: workspace.id,
        name: "Maya Chen",
        email: "maya@acmecorp.io",
        company: "Acme Corp",
        portalToken: generateToken(),
      },
    });
  }

  let solsticeClient = await prisma.client.findFirst({
    where: { workspaceId: workspace.id, email: "liam@solstice.co" },
  });
  if (!solsticeClient) {
    solsticeClient = await prisma.client.create({
      data: {
        workspaceId: workspace.id,
        name: "Liam O'Connor",
        email: "liam@solstice.co",
        company: "Solstice Coffee Roasters",
        portalToken: generateToken(),
      },
    });
  }

  // 4. Demo Project with Milestones, Sample Files, Invoice, and Messages
  let project = await prisma.project.findFirst({
    where: { workspaceId: workspace.id, name: "Acme Brand Refresh & Web Launch" },
  });

  if (!project) {
    project = await prisma.project.create({
      data: {
        workspaceId: workspace.id,
        clientId: acmeClient.id,
        name: "Acme Brand Refresh & Web Launch",
        status: ProjectStatus.in_progress,
        description:
          "Complete visual identity refresh, design system, and marketing site redesign ahead of Q2 product launch.",
        milestones: {
          create: [
            {
              title: "Discovery & Brand Strategy Deck",
              status: MilestoneStatus.done,
              dueDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            },
            {
              title: "Homepage & Design System Concepts",
              status: MilestoneStatus.in_progress,
              dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
            },
            {
              title: "Final Production Handoff & Assets",
              status: MilestoneStatus.pending,
              dueDate: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
            },
          ],
        },
        assets: {
          create: [
            {
              name: "Acme-Brand-Guidelines-v1.pdf",
              storageKey: `workspaces/${workspace.id}/seed/acme-brand-guidelines-v1.pdf`,
              mime: "application/pdf",
              size: 2_458_624,
              uploadedBy: owner.id,
            },
            {
              name: "Homepage-Wireframes.fig",
              storageKey: `workspaces/${workspace.id}/seed/homepage-wireframes.fig`,
              mime: "application/octet-stream",
              size: 5_120_000,
              uploadedBy: owner.id,
            },
          ],
        },
        messages: {
          create: [
            {
              authorType: MessageAuthorType.member,
              authorId: owner.id,
              body: "Welcome to your Harbor client portal! I've uploaded the v1 brand guidelines and wireframes for your review.",
            },
            {
              authorType: MessageAuthorType.client,
              authorId: acmeClient.id,
              body: "Thanks Alex! The typography direction looks super sharp. We'll leave feedback on the hero layout by Thursday.",
            },
          ],
        },
      },
    });
  }

  // 5. Sample Invoice
  await prisma.invoice.upsert({
    where: {
      workspaceId_number: {
        workspaceId: workspace.id,
        number: "INV-2026-001",
      },
    },
    update: {},
    create: {
      workspaceId: workspace.id,
      clientId: acmeClient.id,
      number: "INV-2026-001",
      amountCents: 450_000,
      currency: "usd",
      status: InvoiceStatus.sent,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  console.log("Seed complete!");
  console.log(`  Workspace: ${workspace.name} (${workspace.slug})`);
  console.log(`  Owner:     ${owner.email}`);
  console.log(`  Client 1:  ${acmeClient.name} -> /portal/${acmeClient.portalToken}`);
  console.log(`  Client 2:  ${solsticeClient.name} -> /portal/${solsticeClient.portalToken}`);
  console.log(`  Project:   ${project.name}`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
