"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  KeyRound,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { ReferenceCode } from "@/lib/types";

interface AdminReferenceCodesPanelProps {
  onChanged: () => void;
  showMsg: (type: "ok" | "err", text: string) => void;
}

export function AdminReferenceCodesPanel({
  onChanged,
  showMsg,
}: AdminReferenceCodesPanelProps) {
  const [codes, setCodes] = useState<ReferenceCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Single code form
  const [singleCode, setSingleCode] = useState("");
  const [singleCreatorName, setSingleCreatorName] = useState("");
  const [singleCreatorEmail, setSingleCreatorEmail] = useState("");
  const [singleMaxUses, setSingleMaxUses] = useState(1);
  const [savingSingle, setSavingSingle] = useState(false);

  // Bulk generate form
  const [genCount, setGenCount] = useState(10);
  const [genPrefix, setGenPrefix] = useState("NQ-SEED");
  const [genLabel, setGenLabel] = useState("");
  const [genMaxUses, setGenMaxUses] = useState(1);
  const [generating, setGenerating] = useState(false);

  // CSV upload / paste form
  const [csvText, setCsvText] = useState("");
  const [importingCsv, setImportingCsv] = useState(false);

  const loadCodes = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    const res = await fetch(`/api/admin/reference-codes?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { codes: ReferenceCode[] };
      setCodes(data.codes);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    async function init() {
      await loadCodes();
      if (active) setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadCodes]);

  async function handleAddSingle(e: React.FormEvent) {
    e.preventDefault();
    setSavingSingle(true);
    try {
      const res = await fetch("/api/admin/reference-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          code: singleCode,
          creatorName: singleCreatorName || null,
          creatorEmail: singleCreatorEmail || null,
          maxUses: singleMaxUses,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showMsg("err", data.error || "Failed to add reference code.");
      } else {
        showMsg("ok", `Reference code "${singleCode.toUpperCase()}" is now valid!`);
        setSingleCode("");
        setSingleCreatorName("");
        setSingleCreatorEmail("");
        setSingleMaxUses(1);
        await loadCodes();
        onChanged();
      }
    } finally {
      setSavingSingle(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/reference-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate",
          count: genCount,
          prefix: genPrefix,
          creatorName: genLabel || null,
          maxUses: genMaxUses,
        }),
      });
      const data = (await res.json()) as {
        createdCount?: number;
        error?: string;
      };
      if (!res.ok) {
        showMsg("err", data.error || "Failed to generate reference codes.");
      } else {
        showMsg(
          "ok",
          `Generated ${data.createdCount || genCount} valid reference code(s)!`
        );
        await loadCodes();
        onChanged();
      }
    } finally {
      setGenerating(false);
    }
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    if (!csvText.trim()) {
      showMsg("err", "Please upload a CSV file or paste codes first.");
      return;
    }
    setImportingCsv(true);
    try {
      const res = await fetch("/api/admin/reference-codes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "csv",
          csvText,
        }),
      });
      const data = (await res.json()) as {
        createdCount?: number;
        error?: string;
      };
      if (!res.ok) {
        showMsg("err", data.error || "CSV import failed.");
      } else {
        showMsg(
          "ok",
          `Imported ${data.createdCount} valid reference code(s) from CSV!`
        );
        setCsvText("");
        await loadCodes();
        onChanged();
      }
    } finally {
      setImportingCsv(false);
    }
  }

  async function handleToggleActive(rc: ReferenceCode) {
    const res = await fetch(`/api/admin/reference-codes/${rc.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !rc.is_active }),
    });
    if (res.ok) {
      showMsg(
        "ok",
        `${rc.code} is now ${!rc.is_active ? "Active" : "Disabled"}.`
      );
      await loadCodes();
      onChanged();
    } else {
      showMsg("err", "Could not update code status.");
    }
  }

  async function handleDelete(rc: ReferenceCode) {
    const res = await fetch(`/api/admin/reference-codes/${rc.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showMsg("ok", `Deleted reference code ${rc.code}.`);
      await loadCodes();
      onChanged();
    } else {
      showMsg("err", "Could not delete code.");
    }
  }

  const exportCsvUrl = `/api/admin/reference-codes?${new URLSearchParams({
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    format: "csv",
  }).toString()}`;

  return (
    <div className="space-y-6">
      {/* 3 Creation Modes: Single, Bulk Generate, CSV Upload */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 1. Add Single Custom Code */}
        <form
          onSubmit={handleAddSingle}
          className="flex flex-col justify-between rounded-3xl border border-[#C8A24A]/35 bg-white p-6 shadow-sm"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#16654B]">
              <Plus className="h-4 w-4 text-[#C8A24A]" />
              <h3 className="font-serif text-xl font-semibold text-[#111111]">
                Add Single Code
              </h3>
            </div>
            <p className="text-xs text-[#111111]/65">
              Create a custom invite code for a specific creator or campaign.
            </p>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                Reference Code *
              </label>
              <input
                type="text"
                required
                value={singleCode}
                onChange={(e) => setSingleCode(e.target.value.toUpperCase())}
                placeholder="e.g. NQ-AMARA-VIP"
                className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 font-mono text-xs uppercase"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                Creator Name / Note (Optional)
              </label>
              <input
                type="text"
                value={singleCreatorName}
                onChange={(e) => setSingleCreatorName(e.target.value)}
                placeholder="Amara Okafor"
                className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={singleCreatorEmail}
                  onChange={(e) => setSingleCreatorEmail(e.target.value)}
                  placeholder="creator@mail.com"
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                  Max Uses
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={singleMaxUses}
                  onChange={(e) => setSingleMaxUses(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSingle}
            className="mt-4 w-full rounded-full bg-[#16654B] py-2.5 text-xs font-bold text-[#FAF6F0] hover:bg-[#1E7D5E] disabled:opacity-60"
          >
            {savingSingle ? "Adding…" : "Add Valid Code"}
          </button>
        </form>

        {/* 2. Generate Random Batch */}
        <form
          onSubmit={handleGenerate}
          className="flex flex-col justify-between rounded-3xl border border-[#C8A24A]/35 bg-white p-6 shadow-sm"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#16654B]">
              <Sparkles className="h-4 w-4 text-[#C8A24A]" />
              <h3 className="font-serif text-xl font-semibold text-[#111111]">
                Auto-Generate Codes
              </h3>
            </div>
            <p className="text-xs text-[#111111]/65">
              Instantly generate unique, hard-to-guess creator invite codes.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                  How Many *
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  required
                  value={genCount}
                  onChange={(e) => setGenCount(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                  Prefix
                </label>
                <input
                  type="text"
                  value={genPrefix}
                  onChange={(e) => setGenPrefix(e.target.value.toUpperCase())}
                  placeholder="NQ-SEED"
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 font-mono text-xs uppercase"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                  Batch Note
                </label>
                <input
                  type="text"
                  value={genLabel}
                  onChange={(e) => setGenLabel(e.target.value)}
                  placeholder="Dec Seeding Wave 1"
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-[#111111]/70">
                  Uses / Code
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={genMaxUses}
                  onChange={(e) => setGenMaxUses(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={generating}
            className="mt-4 w-full rounded-full bg-[#16654B] py-2.5 text-xs font-bold text-[#FAF6F0] hover:bg-[#1E7D5E] disabled:opacity-60"
          >
            {generating ? "Generating…" : `Generate ${genCount} Valid Code(s)`}
          </button>
        </form>

        {/* 3. Upload or Paste CSV */}
        <form
          onSubmit={handleCsvImport}
          className="flex flex-col justify-between rounded-3xl border border-[#C8A24A]/35 bg-white p-6 shadow-sm"
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-[#16654B]">
              <FileSpreadsheet className="h-4 w-4 text-[#C8A24A]" />
              <h3 className="font-serif text-xl font-semibold text-[#111111]">
                Import CSV of Codes
              </h3>
            </div>
            <p className="text-xs text-[#111111]/65">
              Upload a <code>.csv</code> or paste one code per line (or{" "}
              <code>code,creator_name,email,max_uses</code>).
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#16654B] bg-[#FAF6F0] px-3.5 py-1.5 text-xs font-semibold text-[#16654B] hover:bg-[#16654B] hover:text-white">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Choose .CSV File
              <input
                type="file"
                accept=".csv,text/csv,text/plain"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === "string") {
                      setCsvText(reader.result);
                    }
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={"NQ-CREATOR-101,Tems Beauty,tems@mail.com,1\nNQ-CREATOR-102,Zainab Glow,,1"}
              className="w-full rounded-xl border border-[#111111]/20 p-2.5 font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={importingCsv}
            className="mt-4 w-full rounded-full bg-[#16654B] py-2.5 text-xs font-bold text-[#FAF6F0] hover:bg-[#1E7D5E] disabled:opacity-60"
          >
            {importingCsv ? "Importing CSV…" : "Import & Activate CSV Codes"}
          </button>
        </form>
      </div>

      {/* Filter & Export Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#C8A24A]/30 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#111111]/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference code, creator name, or email…"
            className="w-full rounded-xl border border-[#111111]/15 bg-[#FAF6F0]/40 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#16654B]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#111111]/15 bg-white px-3 py-2.5 text-sm"
        >
          <option value="all">All Reference Codes</option>
          <option value="available">Valid / Available</option>
          <option value="used">Fully Redeemed</option>
          <option value="inactive">Disabled</option>
        </select>
        <a
          href={exportCsvUrl}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16654B] px-4 py-2.5 text-xs font-semibold text-[#FAF6F0]"
        >
          <Download className="h-4 w-4 text-[#D4AF37]" />
          Export Codes CSV
        </a>
      </div>

      {/* Reference Codes Table */}
      <div className="overflow-x-auto rounded-3xl border border-[#C8A24A]/30 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#FAF6F0] text-xs uppercase text-[#111111]/55">
              <th className="p-4">Reference Code</th>
              <th className="p-4">Creator / Note</th>
              <th className="p-4">Usage</th>
              <th className="p-4">State</th>
              <th className="p-4">Created</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#FAF6F0]">
            {loading ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-[#111111]/55">
                  Loading reference codes…
                </td>
              </tr>
            ) : codes.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-sm text-[#111111]/55">
                  No reference codes found. Generate or import a CSV above.
                </td>
              </tr>
            ) : (
              codes.map((rc) => {
                const isExhausted = rc.times_used >= rc.max_uses;
                return (
                  <tr key={rc.id} className="hover:bg-[#FAF6F0]/40">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-3.5 w-3.5 text-[#C8A24A]" />
                        <span className="font-mono text-xs font-bold text-[#16654B]">
                          {rc.code}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(rc.code);
                              setCopiedId(rc.id);
                              setTimeout(() => setCopiedId(null), 2000);
                            } catch {
                              // ignore
                            }
                          }}
                          title="Copy code"
                          className="rounded p-1 text-[#111111]/50 hover:bg-[#FAF6F0] hover:text-[#16654B]"
                        >
                          {copiedId === rc.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="p-4 text-xs">
                      <div className="font-semibold text-[#111111]">
                        {rc.creator_name || "—"}
                      </div>
                      {rc.creator_email && (
                        <div className="text-[#111111]/60">{rc.creator_email}</div>
                      )}
                    </td>
                    <td className="p-4 font-mono text-xs">
                      {rc.times_used} / {rc.max_uses}
                    </td>
                    <td className="p-4">
                      {!rc.is_active ? (
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                          Disabled
                        </span>
                      ) : isExhausted ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900">
                          Redeemed
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900">
                          Valid
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-xs text-[#111111]/60">
                      {new Date(rc.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(rc)}
                          className="rounded-full border border-[#111111]/20 px-3 py-1 text-xs font-semibold text-[#111111] hover:bg-[#FAF6F0]"
                        >
                          {rc.is_active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(rc)}
                          aria-label={`Delete ${rc.code}`}
                          className="rounded-full p-1.5 text-[#111111]/45 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
