import { Resend } from "resend";
import { getAppUrl } from "@/lib/stripe";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHexColor(color?: string | null): string {
  if (color && /^#[0-9a-fA-F]{6}$/.test(color)) return color;
  return "#0f172a";
}

function getEmailFrom(): string {
  return process.env.EMAIL_FROM || "Harbor <noreply@harbor.local>";
}

async function sendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  previewLink?: string;
}): Promise<{ delivered: boolean; mode: "resend" | "console"; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey === "re_dev_placeholder") {
    console.info("\n====================================================");
    console.info(
      `[Harbor Email] To: ${Array.isArray(params.to) ? params.to.join(", ") : params.to}`
    );
    console.info(`[Harbor Email] Subject: ${params.subject}`);
    if (params.previewLink) {
      console.info(`[Harbor Email] Link: ${params.previewLink}`);
    }
    console.info("====================================================\n");
    return { delivered: true, mode: "console" };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: getEmailFrom(),
      to: params.to,
      subject: params.subject,
      html: params.html,
    });

    if (error) {
      console.error("[email] Resend error:", error);
      return { delivered: false, mode: "resend", error: error.message };
    }

    return { delivered: true, mode: "resend" };
  } catch (err) {
    console.error("[email] Failed to send email:", err);
    return {
      delivered: false,
      mode: "resend",
      error: err instanceof Error ? err.message : "Unknown email error",
    };
  }
}

export async function sendClientPortalInviteEmail(params: {
  to: string;
  clientName: string;
  workspaceName: string;
  portalToken: string;
  brandColor?: string | null;
}) {
  const portalUrl = `${getAppUrl()}/portal/${params.portalToken}`;
  const safeClient = escapeHtml(params.clientName);
  const safeWorkspace = escapeHtml(params.workspaceName);
  const accent = safeHexColor(params.brandColor);

  return sendEmail({
    to: params.to,
    subject: `Here's your client portal — ${params.workspaceName}`,
    previewLink: portalUrl,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; color: #0f172a;">
        <p style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin: 0 0 8px;">
          ${safeWorkspace}
        </p>
        <h1 style="font-size: 22px; font-weight: 600; margin: 0 0 12px;">
          Here's your client portal
        </h1>
        <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 24px;">
          Hi ${safeClient},<br/><br/>
          ${safeWorkspace} has shared a private client portal where you can check live project status, review milestones, download deliverables, and leave messages—no password required.
        </p>
        <a href="${portalUrl}" style="display: inline-block; background-color: ${accent}; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 12px 22px; border-radius: 8px;">
          Open Client Portal
        </a>
        <p style="font-size: 12px; color: #94a3b8; margin-top: 28px; line-height: 1.5;">
          Bookmark this private link for easy access:<br/>
          <a href="${portalUrl}" style="color: #475569;">${portalUrl}</a>
        </p>
      </div>
    `,
  });
}

export async function sendProjectReplyEmail(params: {
  to: string | string[];
  recipientName: string;
  senderName: string;
  workspaceName: string;
  projectName: string;
  messageBody: string;
  ctaUrl: string;
  ctaLabel: string;
  brandColor?: string | null;
}) {
  const safeRecipient = escapeHtml(params.recipientName);
  const safeSender = escapeHtml(params.senderName);
  const safeWorkspace = escapeHtml(params.workspaceName);
  const safeProject = escapeHtml(params.projectName);
  const accent = safeHexColor(params.brandColor);
  const snippet =
    params.messageBody.length > 400
      ? `${params.messageBody.slice(0, 400)}...`
      : params.messageBody;
  const safeBody = escapeHtml(snippet).replace(/\n/g, "<br/>");

  return sendEmail({
    to: params.to,
    subject: `New reply on ${params.projectName} — ${params.workspaceName}`,
    previewLink: params.ctaUrl,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; color: #0f172a;">
        <p style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin: 0 0 8px;">
          ${safeWorkspace}
        </p>
        <h1 style="font-size: 20px; font-weight: 600; margin: 0 0 12px;">
          New reply on ${safeProject}
        </h1>
        <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 16px;">
          Hi ${safeRecipient}, <strong>${safeSender}</strong> posted a new message:
        </p>
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px 16px; font-size: 14px; line-height: 1.6; color: #1e293b; margin-bottom: 24px;">
          ${safeBody}
        </div>
        <a href="${params.ctaUrl}" style="display: inline-block; background-color: ${accent}; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 12px 22px; border-radius: 8px;">
          ${escapeHtml(params.ctaLabel)}
        </a>
      </div>
    `,
  });
}

export async function sendInvoiceSentEmail(params: {
  to: string;
  clientName: string;
  workspaceName: string;
  invoiceNumber: string;
  formattedAmount: string;
  dueDateLabel?: string | null;
  portalToken: string;
  brandColor?: string | null;
}) {
  const portalUrl = `${getAppUrl()}/portal/${params.portalToken}`;
  const safeClient = escapeHtml(params.clientName);
  const safeWorkspace = escapeHtml(params.workspaceName);
  const safeNumber = escapeHtml(params.invoiceNumber);
  const safeAmount = escapeHtml(params.formattedAmount);
  const accent = safeHexColor(params.brandColor);
  const dueLine = params.dueDateLabel
    ? `<p style="font-size: 13px; color: #64748b; margin: 4px 0 0;">Due ${escapeHtml(params.dueDateLabel)}</p>`
    : "";

  return sendEmail({
    to: params.to,
    subject: `Invoice ${params.invoiceNumber} (${params.formattedAmount}) — ${params.workspaceName}`,
    previewLink: portalUrl,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; color: #0f172a;">
        <p style="font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin: 0 0 8px;">
          ${safeWorkspace}
        </p>
        <h1 style="font-size: 20px; font-weight: 600; margin: 0 0 12px;">
          Invoice ${safeNumber}
        </h1>
        <p style="font-size: 14px; line-height: 1.6; color: #475569; margin: 0 0 18px;">
          Hi ${safeClient}, ${safeWorkspace} has posted a new invoice to your client portal.
        </p>
        <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
          <p style="font-size: 24px; font-weight: 600; margin: 0; color: #0f172a;">${safeAmount}</p>
          ${dueLine}
        </div>
        <a href="${portalUrl}" style="display: inline-block; background-color: ${accent}; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 12px 22px; border-radius: 8px;">
          View in Client Portal
        </a>
      </div>
    `,
  });
}
