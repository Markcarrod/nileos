import crypto from "node:crypto";

const REF_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function normalizeReferenceCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export function generateReferenceCode(prefix = "NQ-SEED"): string {
  const cleanPrefix = prefix
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .replace(/-+$/, "");
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += REF_ALPHABET[crypto.randomInt(0, REF_ALPHABET.length)];
  }
  return cleanPrefix ? `${cleanPrefix}-${suffix}` : suffix;
}

export interface ParsedCsvReferenceCode {
  code: string;
  creatorName: string | null;
  creatorEmail: string | null;
  maxUses: number;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === "," || ch === ";") && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseReferenceCodesCsv(csvText: string): ParsedCsvReferenceCode[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstCols = splitCsvLine(lines[0]).map((c) => c.toLowerCase());
  const hasHeader =
    firstCols[0] === "code" ||
    firstCols[0] === "reference_code" ||
    firstCols[0] === "reference code" ||
    firstCols[0] === "ref_code";

  const startIdx = hasHeader ? 1 : 0;
  const seen = new Set<string>();
  const parsed: ParsedCsvReferenceCode[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const rawCode = cols[0] || "";
    const code = normalizeReferenceCode(rawCode);
    if (!code || code.length < 3 || code.length > 64) continue;
    if (seen.has(code)) continue;
    seen.add(code);

    const creatorName = cols[1] ? cols[1].slice(0, 120) : null;
    const creatorEmail = cols[2] ? cols[2].slice(0, 180) : null;
    const rawMax = cols[3] ? Number(cols[3]) : 1;
    const maxUses =
      Number.isInteger(rawMax) && rawMax >= 1 && rawMax <= 10000 ? rawMax : 1;

    parsed.push({
      code,
      creatorName: creatorName || null,
      creatorEmail: creatorEmail || null,
      maxUses,
    });
  }

  return parsed;
}
