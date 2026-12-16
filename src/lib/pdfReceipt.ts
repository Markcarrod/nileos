import { jsPDF } from "jspdf";

export interface PdfReceiptData {
  trackingCode: string;
  referenceCode?: string;
  fullName?: string;
  creatorName?: string;
  email?: string;
  compensationOption?: string;
  wigNames: string[];
  submittedAt?: string;
}

export function downloadGiveawayReceiptPdf(data: PdfReceiptData): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 48;
  const contentWidth = pageWidth - margin * 2;

  // Background cream tint
  doc.setFillColor(250, 246, 240);
  doc.rect(0, 0, pageWidth, doc.internal.pageSize.getHeight(), "F");

  // Botanical Luxury Emerald Header
  doc.setFillColor(22, 101, 75);
  doc.rect(0, 0, pageWidth, 128, "F");

  doc.setTextColor(212, 175, 55);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("NILE & QUILL BEAUTY", margin, 44);

  doc.setTextColor(250, 246, 240);
  doc.setFont("times", "bold");
  doc.setFontSize(21);
  doc.text("Creator Collaboration & Wig Seeding", margin, 74);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    "Official Submission Receipt & Tracking Guide · Zero Shipping Cost",
    margin,
    98
  );

  // Unique Entry ID Box
  let y = 156;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(200, 162, 74);
  doc.setLineWidth(1.5);
  doc.roundedRect(margin, y, contentWidth, 86, 10, 10, "FD");

  doc.setTextColor(22, 101, 75);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("YOUR UNIQUE TRACKING ID (KEEP SAFE)", margin + 20, y + 26);

  doc.setTextColor(17, 17, 17);
  doc.setFont("courier", "bold");
  doc.setFontSize(24);
  doc.text(data.trackingCode, margin + 20, y + 58);

  y += 110;

  // Applicant & Campaign Info
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(34, 34, 34);
  if (data.fullName) {
    doc.text(
      `Creator: ${data.fullName}${data.creatorName ? ` (${data.creatorName})` : ""}`,
      margin,
      y
    );
    y += 17;
  }
  if (data.email) {
    doc.text(`Email: ${data.email}`, margin, y);
    y += 17;
  }
  if (data.referenceCode) {
    doc.text(`Verified Reference Code: ${data.referenceCode}`, margin, y);
    y += 17;
  }
  if (data.compensationOption) {
    const wrappedComp = doc.splitTextToSize(
      `Reward Preference: ${data.compensationOption}`,
      contentWidth
    );
    doc.text(wrappedComp, margin, y);
    y += wrappedComp.length * 14 + 4;
  }
  doc.text(
    `Date Submitted: ${data.submittedAt || new Date().toLocaleDateString()}`,
    margin,
    y
  );
  y += 26;

  // Seeding Package Summary
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(22, 101, 75);
  doc.text("Seeding Package & Style Notes", margin, y);
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(17, 17, 17);
  data.wigNames.forEach((name, idx) => {
    const wrapped = doc.splitTextToSize(`${idx + 1}. ${name}`, contentWidth - 16);
    doc.text(wrapped, margin + 8, y);
    y += wrapped.length * 14 + 3;
  });

  y += 14;

  // How to Track Your Collaboration Box
  doc.setFillColor(245, 239, 230);
  doc.setDrawColor(200, 162, 74);
  doc.setLineWidth(1);
  doc.roundedRect(margin, y, contentWidth, 140, 10, 10, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(22, 101, 75);
  doc.text("How to Track Your Seeding Package", margin + 18, y + 26);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(34, 34, 34);
  const trackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/track`
      : "https://nileandquill.com/track";
  const steps = [
    `1. Visit the Track Status page: ${trackUrl}`,
    `2. Enter your Unique Tracking ID (${data.trackingCode}) and your email address.`,
    "3. Follow your live status: Received -> Under Review -> Approved -> Shipped -> Delivered.",
    "4. Once approved, we will share your full styling/shot brief and dispatch your 3-wig seeding box at zero cost.",
  ];
  let stepY = y + 48;
  for (const step of steps) {
    const wrapped = doc.splitTextToSize(step, contentWidth - 36);
    doc.text(wrapped, margin + 18, stepY);
    stepY += wrapped.length * 14 + 4;
  }

  y += 166;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(22, 101, 75);
  doc.text(
    "Zero Shipping Costs: Our dispatch rider delivers and picks up returnable wigs at zero cost to you.",
    margin,
    y
  );

  doc.save(`Nile-Quill-Collab-${data.trackingCode}.pdf`);
}
