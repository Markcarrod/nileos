import { Resend } from "resend";
import { ENTRY_STATUS_LABELS, type EntryStatus } from "./types";

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function getFromEmail(): string {
  return process.env.RESEND_FROM_EMAIL || "Nile & Quill Beauty <onboarding@resend.dev>";
}

function getAppUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function emailLayout(title: string, bodyHtml: string): string {
  const appUrl = getAppUrl();
  return `
  <!DOCTYPE html>
  <html>
    <body style="margin:0;padding:0;background:#FAF6F0;font-family:Georgia, 'Times New Roman', serif;color:#111111;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#FAF6F0;padding:32px 16px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid #E5D7BC;border-radius:16px;overflow:hidden;">
              <tr>
                <td style="background:#16654B;padding:28px 32px;text-align:center;">
                  <p style="margin:0;font-family:Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#D4AF37;">Nile &amp; Quill Beauty</p>
                  <h1 style="margin:10px 0 0;font-size:24px;font-weight:normal;color:#FAF6F0;">${escapeHtml(title)}</h1>
                </td>
              </tr>
              <tr>
                <td style="padding:32px;font-family:Arial,sans-serif;font-size:15px;line-height:1.65;color:#222222;">
                  ${bodyHtml}
                </td>
              </tr>
              <tr>
                <td style="background:#F5EFE6;padding:20px 32px;text-align:center;font-family:Arial,sans-serif;font-size:12px;color:#555555;border-top:1px solid #E5D7BC;">
                  <p style="margin:0 0 6px;">Nile &amp; Quill Beauty — Creator Collaboration &amp; Wig Seeding</p>
                  <p style="margin:0;">Zero shipping or return pickup fees.</p>
                  <p style="margin:8px 0 0;"><a href="${appUrl}/track" style="color:#16654B;font-weight:bold;">Check Approval &amp; Track Package</a></p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
}

export async function sendEntryConfirmationEmail(params: {
  to: string;
  fullName: string;
  trackingCode: string;
  wigName: string;
  wigNames?: string[];
}): Promise<{ sent: boolean; error?: string }> {
  const resend = getResendClient();
  const appUrl = getAppUrl();
  const trackUrl = `${appUrl}/track?code=${encodeURIComponent(params.trackingCode)}&email=${encodeURIComponent(params.to)}`;
  const displayWigs =
    params.wigNames && params.wigNames.length > 0
      ? params.wigNames.join(", ")
      : params.wigName;

  if (!resend) {
    console.info(
      `[Resend skipped - no RESEND_API_KEY] Collab confirmation for ${params.to}: ${params.trackingCode}`
    );
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  const html = emailLayout(
    "Creator Collaboration Form Received",
    `
      <p>Dear ${escapeHtml(params.fullName)},</p>
      <p>Thank you for submitting your <strong>Creator Collaboration &amp; Wig Seeding Form</strong>. Please check back within <strong>24 hours</strong> to see your approval status.</p>
      <p style="background:#FAF6F0;border-left:3px solid #C8A24A;padding:12px 16px;margin:16px 0;">
        <strong>Seeding Package / Preferences:</strong> ${escapeHtml(displayWigs)}
      </p>
      <p>Save your Unique Tracking ID below. Once approved, your full styling/shot brief and dispatch tracking link will appear on your tracking page:</p>
      <div style="text-align:center;margin:24px 0;padding:18px;background:#16654B;border-radius:12px;color:#FAF6F0;">
        <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#D4AF37;">Your Tracking ID</div>
        <div style="font-size:26px;font-weight:bold;letter-spacing:3px;margin-top:6px;font-family:monospace;">${escapeHtml(params.trackingCode)}</div>
      </div>
      <p style="text-align:center;margin:24px 0;">
        <a href="${trackUrl}" style="display:inline-block;background:#C8A24A;color:#111111;text-decoration:none;font-weight:bold;padding:12px 26px;border-radius:999px;">Check Status &amp; Track Package</a>
      </p>
    `
  );

  try {
    await resend.emails.send({
      from: getFromEmail(),
      to: params.to,
      subject: `Nile & Quill Creator Collab ID: ${params.trackingCode}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error("Resend confirmation email failed:", err);
    return { sent: false, error: err instanceof Error ? err.message : "Email send failed" };
  }
}

export async function sendStatusUpdateEmail(params: {
  to: string;
  fullName: string;
  trackingCode: string;
  wigName: string;
  status: EntryStatus;
  note?: string | null;
  logisticsCompany?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
}): Promise<{ sent: boolean; error?: string }> {
  const resend = getResendClient();
  const appUrl = getAppUrl();
  const statusLabel = ENTRY_STATUS_LABELS[params.status] || params.status;
  const trackUrl = `${appUrl}/track?code=${encodeURIComponent(params.trackingCode)}&email=${encodeURIComponent(params.to)}`;

  if (!resend) {
    console.info(
      `[Resend skipped - no RESEND_API_KEY] Status update (${params.status}) for ${params.to}: ${params.trackingCode}`
    );
    return { sent: false, error: "RESEND_API_KEY not configured" };
  }

  let extraSection = "";
  if (params.status === "approved") {
    extraSection = `
      <div style="background:#ECFDF5;border:1px solid #16654B;border-radius:12px;padding:16px;margin:18px 0;">
        <strong style="color:#16654B;">Congratulations — Approved!</strong>
        <p style="margin:6px 0 0;">Your Creator Collaboration &amp; Wig Seeding application has been approved! Visit your tracking page to view your seeding details and upcoming dispatch rider tracking link.</p>
      </div>
    `;
  }

  if (params.status === "shipped" || params.status === "delivered") {
    const safeUrl =
      params.trackingUrl && /^https?:\/\//i.test(params.trackingUrl)
        ? params.trackingUrl
        : null;
    extraSection = `
      <div style="background:#FAF6F0;border:1px solid #C8A24A;border-radius:12px;padding:16px;margin:18px 0;">
        <p style="margin:0 0 6px;"><strong>Dispatch &amp; Courier Details</strong></p>
        ${params.logisticsCompany ? `<p style="margin:4px 0;">Logistics / Dispatch: ${escapeHtml(params.logisticsCompany)}</p>` : ""}
        ${params.trackingNumber ? `<p style="margin:4px 0;">Tracking Number: <code>${escapeHtml(params.trackingNumber)}</code></p>` : ""}
        ${
          safeUrl
            ? `<p style="margin:12px 0 0;"><a href="${escapeHtml(safeUrl)}" style="display:inline-block;background:#16654B;color:#FAF6F0;text-decoration:none;font-weight:bold;padding:10px 20px;border-radius:999px;">Track Your Package</a></p>`
            : ""
        }
      </div>
    `;
  }

  const noteHtml = params.note
    ? `<p style="background:#F5EFE6;border-left:3px solid #16654B;padding:12px 16px;margin:16px 0;"><strong>Brief / Note from Nile &amp; Quill:</strong><br/>${escapeHtml(params.note)}</p>`
    : "";

  const html = emailLayout(
    `Collaboration Update: ${statusLabel}`,
    `
      <p>Dear ${escapeHtml(params.fullName)},</p>
      <p>There is an update on your <strong>Nile &amp; Quill Beauty</strong> Creator Collaboration (<strong>${escapeHtml(params.trackingCode)}</strong>).</p>
      <p>Current Status: <span style="display:inline-block;background:#16654B;color:#FAF6F0;padding:4px 12px;border-radius:999px;font-weight:bold;font-size:13px;">${escapeHtml(statusLabel)}</span></p>
      ${extraSection}
      ${noteHtml}
      <p style="text-align:center;margin:24px 0;">
        <a href="${trackUrl}" style="display:inline-block;background:#C8A24A;color:#111111;text-decoration:none;font-weight:bold;padding:12px 26px;border-radius:999px;">View Collaboration Status</a>
      </p>
    `
  );

  try {
    await resend.emails.send({
      from: getFromEmail(),
      to: params.to,
      subject: `[${params.trackingCode}] Collaboration Status: ${statusLabel}`,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error("Resend status email failed:", err);
    return { sent: false, error: err instanceof Error ? err.message : "Email send failed" };
  }
}
