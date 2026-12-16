"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Check,
  Download,
  History,
  KeyRound,
  LogOut,
  Package,
  Plus,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { AdminReferenceCodesPanel } from "./AdminReferenceCodesPanel";
import {
  ENTRY_STATUS_LABELS,
  type AdminAuditLog,
  type CampaignSettings,
  type EntryStatus,
  type GiveawayEntry,
  type Wig,
} from "@/lib/types";

interface AdminStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  shipped: number;
  delivered: number;
}

interface AdminDashboardClientProps {
  adminEmail: string;
  adminName: string;
}

type TabKey = "overview" | "codes" | "entries" | "wigs" | "campaign" | "audit";

export function AdminDashboardClient({
  adminEmail,
  adminName,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const [stats, setStats] = useState<AdminStats>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    shipped: 0,
    delivered: 0,
  });
  const [refStats, setRefStats] = useState({
    totalCodes: 0,
    availableCodes: 0,
    redeemedCodes: 0,
  });
  const [wigs, setWigs] = useState<Wig[]>([]);
  const [campaign, setCampaign] = useState<CampaignSettings | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  // Entries state
  const [entries, setEntries] = useState<GiveawayEntry[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [wigFilter, setWigFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkNote, setBulkNote] = useState("");

  // Active entry modal
  const [editingEntry, setEditingEntry] = useState<GiveawayEntry | null>(null);
  const [entryForm, setEntryForm] = useState({
    status: "received" as EntryStatus,
    adminNote: "",
    logisticsCompany: "",
    trackingNumber: "",
    trackingUrl: "",
  });
  const [savingEntry, setSavingEntry] = useState(false);

  // Editing wig
  const [editingWig, setEditingWig] = useState<Wig | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingWig, setSavingWig] = useState(false);
  const [wigModalMsg, setWigModalMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Campaign form
  const [campaignForm, setCampaignForm] = useState({
    title: "",
    banner_text: "",
    open_at: "",
    close_at: "",
    is_paused: false,
  });
  const [savingCampaign, setSavingCampaign] = useState(false);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    const data = (await res.json()) as {
      stats: AdminStats;
      refStats?: {
        totalCodes: number;
        availableCodes: number;
        redeemedCodes: number;
      };
      wigs: Wig[];
      campaign: CampaignSettings;
      auditLogs: AdminAuditLog[];
    };
    setStats(data.stats);
    if (data.refStats) setRefStats(data.refStats);
    setWigs(data.wigs);
    setCampaign(data.campaign);
    setAuditLogs(data.auditLogs);
    setCampaignForm({
      title: data.campaign.title,
      banner_text: data.campaign.banner_text,
      open_at: new Date(data.campaign.open_at).toISOString().slice(0, 16),
      close_at: new Date(data.campaign.close_at).toISOString().slice(0, 16),
      is_paused: data.campaign.is_paused,
    });
  }, [router]);

  const loadEntries = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (wigFilter !== "all") params.set("wigId", wigFilter);
    const res = await fetch(`/api/admin/entries?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { entries: GiveawayEntry[] };
      setEntries(data.entries);
    }
  }, [search, statusFilter, wigFilter]);

  useEffect(() => {
    let active = true;
    async function init() {
      await Promise.all([loadOverview(), loadEntries()]);
      if (active) setLoading(false);
    }
    void init();
    return () => {
      active = false;
    };
  }, [loadOverview, loadEntries]);

  function showMsg(type: "ok" | "err", text: string) {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function openEntryModal(entry: GiveawayEntry) {
    setEditingEntry(entry);
    setEntryForm({
      status: entry.status,
      adminNote: entry.admin_note || "",
      logisticsCompany: entry.logistics_company || "",
      trackingNumber: entry.tracking_number || "",
      trackingUrl: entry.tracking_url || "",
    });
  }

  async function saveSingleEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEntry) return;
    setSavingEntry(true);
    try {
      const res = await fetch(`/api/admin/entries/${editingEntry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(entryForm),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; emailSent?: boolean };
      if (!res.ok) {
        showMsg("err", data.error || "Failed to update entry.");
      } else {
        showMsg(
          "ok",
          `Updated ${editingEntry.tracking_code}.${
            data.emailSent ? " Notification email sent." : ""
          }`
        );
        setEditingEntry(null);
        await Promise.all([loadOverview(), loadEntries()]);
      }
    } finally {
      setSavingEntry(false);
    }
  }

  async function handleBulk(action: "approve" | "reject") {
    if (selectedIds.length === 0) return;
    const res = await fetch("/api/admin/entries/bulk", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entryIds: selectedIds,
        action,
        note: bulkNote.trim() || null,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      updatedCount?: number;
      error?: string;
    };
    if (!res.ok) {
      showMsg("err", data.error || "Bulk update failed.");
    } else {
      showMsg(
        "ok",
        `Successfully updated ${data.updatedCount} entr${
          data.updatedCount === 1 ? "y" : "ies"
        } and sent email notifications.`
      );
      setSelectedIds([]);
      setBulkNote("");
      await Promise.all([loadOverview(), loadEntries()]);
    }
  }

  async function compressImageFile(file: File): Promise<File> {
    if (typeof window === "undefined") return file;
    return new Promise((resolve) => {
      const img = new window.Image();
      const objectUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        const maxDim = 1100;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(file);
              return;
            }
            const cleanBase = file.name.replace(/\.[^.]+$/, "") || "wig-photo";
            resolve(
              new File([blob], `${cleanBase}.webp`, { type: "image/webp" })
            );
          },
          "image/webp",
          0.86
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      };
      img.src = objectUrl;
    });
  }

  async function handleWigUpload(file: File) {
    if (!editingWig) return;
    const currentWigSnapshot = { ...editingWig };
    setUploadingImage(true);
    setWigModalMsg(null);

    try {
      const optimizedFile = await compressImageFile(file);
      const fd = new FormData();
      fd.append("file", optimizedFile);

      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      let data: { url?: string; error?: string } = {};
      try {
        data = (await res.json()) as { url?: string; error?: string };
      } catch {
        setWigModalMsg({
          type: "err",
          text: `Upload failed (HTTP ${res.status}). Try a smaller JPEG/PNG/WebP image.`,
        });
        return;
      }

      if (!res.ok || !data.url) {
        setWigModalMsg({
          type: "err",
          text: data.error || "Image upload failed.",
        });
        return;
      }

      const newUrl = data.url;
      setEditingWig((prev) => (prev ? { ...prev, image_url: newUrl } : null));

      // Auto-persist the new image immediately if editing an existing wig
      if (currentWigSnapshot.id > 0) {
        const saveRes = await fetch(`/api/admin/wigs/${currentWigSnapshot.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: currentWigSnapshot.name,
            description: currentWigSnapshot.description,
            length: currentWigSnapshot.length,
            texture: currentWigSnapshot.texture,
            color: currentWigSnapshot.color,
            price_worth: currentWigSnapshot.price_worth || "$350",
            lace_type: currentWigSnapshot.lace_type,
            image_url: newUrl,
            quantity_available: currentWigSnapshot.quantity_available,
            is_active: currentWigSnapshot.is_active,
          }),
        });

        if (saveRes.ok) {
          await loadOverview();
          setWigModalMsg({
            type: "ok",
            text: "New photo uploaded and saved! Preview updated above.",
          });
        } else {
          setWigModalMsg({
            type: "ok",
            text: "Photo uploaded! Click Save Wig below to publish.",
          });
        }
      } else {
        setWigModalMsg({
          type: "ok",
          text: "Photo uploaded! Fill in the details below and click Add Wig.",
        });
      }
    } catch {
      setWigModalMsg({
        type: "err",
        text: "Network error uploading photo. Please try again.",
      });
    } finally {
      setUploadingImage(false);
    }
  }

  async function saveWig(e: React.FormEvent) {
    e.preventDefault();
    if (!editingWig) return;
    setSavingWig(true);
    setWigModalMsg(null);
    try {
      const isCreating = editingWig.id === 0;
      const res = await fetch(
        isCreating ? "/api/admin/wigs" : `/api/admin/wigs/${editingWig.id}`,
        {
          method: isCreating ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editingWig.name,
            description: editingWig.description,
            length: editingWig.length,
            texture: editingWig.texture,
            color: editingWig.color,
            price_worth: editingWig.price_worth || "$350",
            lace_type: editingWig.lace_type,
            image_url: editingWig.image_url,
            quantity_available: editingWig.quantity_available,
            is_active: editingWig.is_active,
          }),
        }
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setWigModalMsg({
          type: "err",
          text: data.error || "Failed to save wig.",
        });
      } else {
        showMsg(
          "ok",
          isCreating
            ? `Added new wig "${editingWig.name}".`
            : `Saved changes for ${editingWig.name}.`
        );
        setEditingWig(null);
        await loadOverview();
      }
    } finally {
      setSavingWig(false);
    }
  }

  async function saveCampaign(e: React.FormEvent) {
    e.preventDefault();
    setSavingCampaign(true);
    try {
      const res = await fetch("/api/admin/campaign", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: campaignForm.title,
          banner_text: campaignForm.banner_text,
          open_at: new Date(campaignForm.open_at).toISOString(),
          close_at: new Date(campaignForm.close_at).toISOString(),
          is_paused: campaignForm.is_paused,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        showMsg("err", data.error || "Failed to update campaign settings.");
      } else {
        showMsg("ok", "Campaign dates and settings updated.");
        await loadOverview();
      }
    } finally {
      setSavingCampaign(false);
    }
  }

  const csvUrl = `/api/admin/entries?${new URLSearchParams({
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
    ...(wigFilter !== "all" ? { wigId: wigFilter } : {}),
    format: "csv",
  }).toString()}`;

  if (loading) {
    return (
      <div className="py-20 text-center text-sm text-[#111111]/60">
        Loading Nile &amp; Quill Admin Dashboard…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-[#16654B] p-6 text-[#FAF6F0] sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
            Nile &amp; Quill Beauty · Admin Console
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold">
            Welcome, {adminName}
          </h1>
          <p className="text-xs text-[#FAF6F0]/75">{adminEmail}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 self-start rounded-full border border-[#D4AF37]/50 px-4 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-[#111111] sm:self-auto"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {banner && (
        <div
          className={`rounded-2xl border px-5 py-3.5 text-sm font-medium ${
            banner.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-950"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "overview", label: "Dashboard", icon: Sparkles },
            {
              id: "codes",
              label: `Reference Codes (${refStats.availableCodes} Valid)`,
              icon: KeyRound,
            },
            { id: "entries", label: `Submissions (${stats.total})`, icon: Package },
            { id: "wigs", label: `Manage Wigs (${wigs.length})`, icon: Sparkles },
            { id: "campaign", label: "Campaign Dates", icon: Calendar },
            { id: "audit", label: "Audit Log", icon: History },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === item.id
                ? "bg-[#16654B] text-[#FAF6F0]"
                : "border border-[#C8A24A]/35 bg-white text-[#111111] hover:bg-[#FAF6F0]"
            }`}
          >
            <item.icon className="h-3.5 w-3.5 text-[#C8A24A]" />
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: OVERVIEW */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: "Total Entries", value: stats.total },
              { label: "Pending", value: stats.pending },
              { label: "Approved", value: stats.approved },
              { label: "Rejected", value: stats.rejected },
              { label: "Shipped", value: stats.shipped },
              { label: "Delivered", value: stats.delivered },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-[#C8A24A]/30 bg-white p-4 shadow-sm"
              >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#111111]/55">
                  {card.label}
                </p>
                <p className="mt-1 font-serif text-3xl font-bold text-[#16654B]">
                  {card.value}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-3xl border border-[#C8A24A]/30 bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl font-semibold text-[#111111]">
              Entries &amp; Stock Per Wig
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#FAF6F0] text-xs uppercase text-[#111111]/55">
                    <th className="py-2 pr-4">Wig</th>
                    <th className="py-2 pr-4">Entries</th>
                    <th className="py-2 pr-4">Approved / Shipped</th>
                    <th className="py-2 pr-4">Stock Limit</th>
                    <th className="py-2">Remaining</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#FAF6F0]">
                  {wigs.map((w) => {
                    const used = w.approved_count || 0;
                    const rem = Math.max(0, w.quantity_available - used);
                    return (
                      <tr key={w.id}>
                        <td className="py-3 pr-4 font-semibold text-[#111111]">
                          {w.name}
                        </td>
                        <td className="py-3 pr-4">{w.entry_count || 0}</td>
                        <td className="py-3 pr-4">{used}</td>
                        <td className="py-3 pr-4">{w.quantity_available}</td>
                        <td className="py-3 font-semibold text-[#16654B]">{rem}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: REFERENCE CODES */}
      {tab === "codes" && (
        <AdminReferenceCodesPanel
          onChanged={() => void loadOverview()}
          showMsg={showMsg}
        />
      )}

      {/* TAB: ENTRIES */}
      {tab === "entries" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[#C8A24A]/30 bg-white p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-[#111111]/45" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Entry ID, tracking #, name, email, or phone…"
                className="w-full rounded-xl border border-[#111111]/15 bg-[#FAF6F0]/40 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#16654B]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#111111]/15 bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All Statuses</option>
              {Object.entries(ENTRY_STATUS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={wigFilter}
              onChange={(e) => setWigFilter(e.target.value)}
              className="rounded-xl border border-[#111111]/15 bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All Wigs</option>
              {wigs.map((w) => (
                <option key={w.id} value={String(w.id)}>
                  {w.name}
                </option>
              ))}
            </select>
            <a
              href={csvUrl}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#16654B] px-4 py-2.5 text-xs font-semibold text-[#FAF6F0]"
            >
              <Download className="h-4 w-4 text-[#D4AF37]" />
              Export CSV
            </a>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#16654B]/30 bg-[#16654B]/5 p-4 sm:flex-row sm:items-center">
              <span className="text-xs font-bold text-[#16654B]">
                {selectedIds.length} selected
              </span>
              <input
                type="text"
                value={bulkNote}
                onChange={(e) => setBulkNote(e.target.value)}
                placeholder="Optional note to selected participants…"
                className="flex-1 rounded-xl border border-[#111111]/20 bg-white px-3 py-2 text-xs"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleBulk("approve")}
                  className="inline-flex items-center gap-1 rounded-full bg-[#16654B] px-4 py-2 text-xs font-semibold text-[#FAF6F0]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Bulk Approve
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulk("reject")}
                  className="inline-flex items-center gap-1 rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white"
                >
                  <X className="h-3.5 w-3.5" />
                  Bulk Reject
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto rounded-3xl border border-[#C8A24A]/30 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#FAF6F0] text-xs uppercase text-[#111111]/55">
                  <th className="p-4">
                    <input
                      type="checkbox"
                      checked={
                        entries.length > 0 && selectedIds.length === entries.length
                      }
                      onChange={(e) =>
                        setSelectedIds(
                          e.target.checked ? entries.map((en) => en.id) : []
                        )
                      }
                    />
                  </th>
                  <th className="p-4">Entry ID</th>
                  <th className="p-4">Applicant</th>
                  <th className="p-4">Selected Wigs (2 Picks + $50 Unbox)</th>
                  <th className="p-4">Status &amp; Logistics</th>
                  <th className="p-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FAF6F0]">
                {entries.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-sm text-[#111111]/55">
                      No entries match the current filters.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAF6F0]/40 align-top">
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(entry.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, entry.id]
                                : prev.filter((id) => id !== entry.id)
                            )
                          }
                        />
                      </td>
                      <td className="p-4">
                        <div className="font-mono text-xs font-semibold text-[#16654B]">
                          {entry.tracking_code}
                        </div>
                        {entry.reference_code && (
                          <div className="mt-0.5 font-mono text-[10px] text-[#C8A24A]">
                            Ref: {entry.reference_code}
                          </div>
                        )}
                        <div className="mt-0.5 text-[11px] text-[#111111]/55">
                          {new Date(entry.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-[#111111]">
                          {entry.full_name}
                        </div>
                        {entry.creator_name && (
                          <div className="text-xs font-medium text-[#16654B]">
                            {entry.creator_name}
                          </div>
                        )}
                        <div className="text-xs text-[#111111]/60">{entry.email}</div>
                        <div className="text-[11px] text-[#111111]/55">{entry.phone}</div>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1.5">
                          {(entry.wig_name || "")
                            .split(",")
                            .map((w) => w.trim())
                            .filter(Boolean)
                            .map((w) => (
                              <span
                                key={w}
                                className="inline-block rounded-full border border-[#C8A24A]/40 bg-[#FAF6F0] px-2.5 py-0.5 text-[11px] font-medium text-[#111111]"
                              >
                                {w}
                              </span>
                            ))}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="inline-block rounded-full bg-[#16654B]/10 px-2.5 py-1 text-xs font-semibold text-[#16654B]">
                          {ENTRY_STATUS_LABELS[entry.status]}
                        </span>
                        {(entry.logistics_company || entry.tracking_number) && (
                          <div className="mt-1.5 text-[11px] text-[#111111]/70">
                            <div>{entry.logistics_company || "Courier"}</div>
                            {entry.tracking_number && (
                              <div className="font-mono">{entry.tracking_number}</div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEntryModal(entry)}
                          className="rounded-full border border-[#16654B] px-3 py-1.5 text-xs font-semibold text-[#16654B] hover:bg-[#16654B] hover:text-white"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: MANAGE WIGS */}
      {tab === "wigs" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C8A24A]/30 bg-white px-5 py-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#111111]">
                Active Collection ({wigs.length} {wigs.length === 1 ? "Wig" : "Wigs"})
              </h2>
              <p className="text-xs text-[#111111]/65">
                Edit your current 3 signature wigs below, or add more styles anytime in the future.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setWigModalMsg(null);
                setEditingWig({
                  id: 0,
                  slug: "",
                  name: "",
                  description: "",
                  length: "20 inches",
                  texture: "Bone Straight",
                  color: "#1B Jet Black",
                  price_worth: "$350",
                  lace_type: "13x4 HD Transparent Lace",
                  image_url: "/images/wigs/nile-crown.jpg",
                  quantity_available: 5,
                  is_active: true,
                  sort_order: wigs.length + 1,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#16654B] px-4 py-2.5 text-xs font-bold text-[#FAF6F0] transition hover:bg-[#1E7D5E]"
            >
              <Plus className="h-4 w-4 text-[#D4AF37]" />
              Add New Wig
            </button>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {wigs.map((wig) => (
            <div
              key={wig.id}
              className="overflow-hidden rounded-3xl border border-[#C8A24A]/35 bg-white shadow-sm"
            >
              <div className="relative aspect-[4/3] w-full bg-[#F0E6D6]">
                <Image
                  src={wig.image_url}
                  alt={wig.name}
                  fill
                  sizes="33vw"
                  unoptimized={wig.image_url.startsWith("data:")}
                  className="object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif text-xl font-semibold text-[#111111]">
                    {wig.name}
                  </h3>
                  <span className="shrink-0 rounded-full border border-[#C8A24A]/50 bg-[#FAF6F0] px-2.5 py-0.5 text-xs font-bold text-[#16654B]">
                    Worth {wig.price_worth || "$350"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#111111]/65">
                  {wig.length} · {wig.texture} · {wig.color}
                </p>
                <p className="mt-2 text-xs font-semibold text-[#16654B]">
                  Stock: {wig.quantity_available} | Allocated: {wig.approved_count || 0}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWigModalMsg(null);
                    setEditingWig({ ...wig });
                  }}
                  className="mt-4 w-full rounded-full bg-[#16654B] py-2.5 text-xs font-semibold text-[#FAF6F0]"
                >
                  Edit Wig &amp; Stock
                </button>
              </div>
            </div>
          ))}
          </div>
        </div>
      )}

      {/* TAB: CAMPAIGN DATES */}
      {tab === "campaign" && campaign && (
        <form
          onSubmit={saveCampaign}
          className="max-w-2xl space-y-4 rounded-3xl border border-[#C8A24A]/35 bg-white p-6 shadow-sm sm:p-8"
        >
          <h2 className="font-serif text-2xl font-semibold text-[#111111]">
            Campaign Open &amp; Close Schedule
          </h2>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
              Campaign Title
            </label>
            <input
              type="text"
              required
              value={campaignForm.title}
              onChange={(e) =>
                setCampaignForm({ ...campaignForm, title: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#111111]/20 px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
              Hero Banner Text
            </label>
            <input
              type="text"
              required
              value={campaignForm.banner_text}
              onChange={(e) =>
                setCampaignForm({ ...campaignForm, banner_text: e.target.value })
              }
              className="mt-1.5 w-full rounded-xl border border-[#111111]/20 px-4 py-2.5 text-sm"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
                Open Date &amp; Time (UTC)
              </label>
              <input
                type="datetime-local"
                required
                value={campaignForm.open_at}
                onChange={(e) =>
                  setCampaignForm({ ...campaignForm, open_at: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 px-4 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#111111]/75">
                Close Date &amp; Time (UTC)
              </label>
              <input
                type="datetime-local"
                required
                value={campaignForm.close_at}
                onChange={(e) =>
                  setCampaignForm({ ...campaignForm, close_at: e.target.value })
                }
                className="mt-1.5 w-full rounded-xl border border-[#111111]/20 px-4 py-2.5 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={campaignForm.is_paused}
              onChange={(e) =>
                setCampaignForm({ ...campaignForm, is_paused: e.target.checked })
              }
              className="h-4 w-4 accent-[#16654B]"
            />
            Temporarily pause new campaign submissions
          </label>
          <button
            type="submit"
            disabled={savingCampaign}
            className="rounded-full bg-[#16654B] px-6 py-3 text-sm font-semibold text-[#FAF6F0]"
          >
            {savingCampaign ? "Saving…" : "Save Campaign Settings"}
          </button>
        </form>
      )}

      {/* TAB: AUDIT LOG */}
      {tab === "audit" && (
        <div className="overflow-x-auto rounded-3xl border border-[#C8A24A]/30 bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#FAF6F0] uppercase text-[#111111]/55">
                <th className="p-4">When</th>
                <th className="p-4">Admin</th>
                <th className="p-4">Action</th>
                <th className="p-4">Target</th>
                <th className="p-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FAF6F0]">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="p-4 whitespace-nowrap text-[#111111]/65">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="p-4 font-semibold">{log.admin_email}</td>
                  <td className="p-4 font-mono text-[#16654B]">{log.action}</td>
                  <td className="p-4">
                    {log.target_type} #{log.target_id}
                  </td>
                  <td className="p-4 max-w-xs truncate text-[#111111]/65">
                    {JSON.stringify(log.details)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: MANAGE SINGLE ENTRY */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#FAF6F0] pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-[#16654B]">
                  {editingEntry.tracking_code}
                </p>
                <h3 className="font-serif text-2xl font-semibold">
                  {editingEntry.full_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="rounded-full p-2 hover:bg-[#FAF6F0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-1.5 rounded-2xl bg-[#FAF6F0] p-4 text-xs">
              {editingEntry.reference_code && (
                <p>
                  <strong>Reference Code:</strong>{" "}
                  <code className="font-mono font-bold text-[#16654B]">
                    {editingEntry.reference_code}
                  </code>
                </p>
              )}
              {editingEntry.creator_name && (
                <p>
                  <strong>Creator / Brand Name:</strong> {editingEntry.creator_name}
                </p>
              )}
              <p>
                <strong>Email:</strong> {editingEntry.email}
              </p>
              <p>
                <strong>WhatsApp / Phone:</strong> {editingEntry.phone}
              </p>
              {editingEntry.primary_social && (
                <p>
                  <strong>Primary Social:</strong> {editingEntry.primary_social}
                </p>
              )}
              {editingEntry.secondary_social && (
                <p>
                  <strong>Secondary Social:</strong> {editingEntry.secondary_social}
                </p>
              )}
              <p>
                <strong>Street Address:</strong> {editingEntry.address_line} ({editingEntry.city}
                {editingEntry.state && editingEntry.state !== editingEntry.city
                  ? `, ${editingEntry.state}`
                  : ""}
                )
              </p>
              {editingEntry.nearest_landmark && (
                <p>
                  <strong>Nearest Landmark / Bus Stop:</strong>{" "}
                  {editingEntry.nearest_landmark}
                </p>
              )}
              {editingEntry.dispatch_phone && (
                <p>
                  <strong>Dispatch Rider Phone:</strong> {editingEntry.dispatch_phone}
                </p>
              )}
              {editingEntry.delivery_window && (
                <p>
                  <strong>Preferred Delivery Window:</strong>{" "}
                  {editingEntry.delivery_window}
                </p>
              )}
              <p>
                <strong>Catalog Picks:</strong> {editingEntry.wig_name}
              </p>
              {editingEntry.wig_preferences && (
                <p>
                  <strong>Wig Style/Length Preferences:</strong>{" "}
                  {editingEntry.wig_preferences}
                </p>
              )}
              {editingEntry.compensation_option && (
                <p>
                  <strong>Reward Option:</strong> {editingEntry.compensation_option}
                </p>
              )}
              {editingEntry.payment_details && (
                <p>
                  <strong>Option B Payment Details:</strong>{" "}
                  {editingEntry.payment_details}
                </p>
              )}
              {editingEntry.can_deliver_5_days && (
                <p>
                  <strong>5-Day Turnaround:</strong> {editingEntry.can_deliver_5_days}
                  {editingEntry.earliest_submission_date
                    ? ` (Earliest: ${editingEntry.earliest_submission_date})`
                    : ""}
                </p>
              )}
              {editingEntry.content_usage_rights && (
                <p>
                  <strong>Usage Rights:</strong> {editingEntry.content_usage_rights}
                </p>
              )}
            </div>

            <form onSubmit={saveSingleEntry} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#111111]/70">
                  Status (Emails user on change)
                </label>
                <select
                  value={entryForm.status}
                  onChange={(e) =>
                    setEntryForm({
                      ...entryForm,
                      status: e.target.value as EntryStatus,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2.5 text-sm"
                >
                  {Object.entries(ENTRY_STATUS_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#111111]/70">
                  Optional Note to User
                </label>
                <textarea
                  rows={2}
                  value={entryForm.adminNote}
                  onChange={(e) =>
                    setEntryForm({ ...entryForm, adminNote: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#111111]/70">
                    Logistics Company
                  </label>
                  <input
                    type="text"
                    value={entryForm.logisticsCompany}
                    onChange={(e) =>
                      setEntryForm({ ...entryForm, logisticsCompany: e.target.value })
                    }
                    placeholder="DHL Express"
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-[#111111]/70">
                    Tracking Number
                  </label>
                  <input
                    type="text"
                    value={entryForm.trackingNumber}
                    onChange={(e) =>
                      setEntryForm({ ...entryForm, trackingNumber: e.target.value })
                    }
                    placeholder="1234567890"
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#111111]/70">
                  Track Your Package Link (Courier URL)
                </label>
                <input
                  type="url"
                  value={entryForm.trackingUrl}
                  onChange={(e) =>
                    setEntryForm({ ...entryForm, trackingUrl: e.target.value })
                  }
                  placeholder="https://www.dhl.com/en/express/tracking.html?AWB=..."
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingEntry}
                className="w-full rounded-full bg-[#16654B] py-3 text-sm font-bold text-[#FAF6F0]"
              >
                {savingEntry ? "Saving…" : "Save & Notify User"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT WIG */}
      {editingWig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#FAF6F0] pb-4">
              <h3 className="font-serif text-2xl font-semibold">
                {editingWig.id === 0 ? "Add New Wig" : "Edit Wig"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingWig(null)}
                className="rounded-full p-2 hover:bg-[#FAF6F0]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {wigModalMsg && (
              <div
                className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
                  wigModalMsg.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                    : "border-red-300 bg-red-50 text-red-900"
                }`}
              >
                {wigModalMsg.text}
              </div>
            )}

            <form onSubmit={saveWig} className="mt-4 space-y-3.5">
              {/* Live Photo Preview + Upload */}
              <div className="rounded-2xl border border-[#C8A24A]/35 bg-[#FAF6F0]/60 p-3.5">
                <div className="flex items-center gap-4">
                  <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl border border-[#C8A24A]/40 bg-[#F0E6D6]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={editingWig.image_url}
                      alt={editingWig.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#16654B]">
                      Wig Photo
                    </p>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#16654B] px-4 py-2 text-xs font-semibold text-[#FAF6F0] shadow-sm transition hover:bg-[#1E7D5E]">
                      <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {uploadingImage ? "Uploading Photo…" : "Upload New Photo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        disabled={uploadingImage}
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = "";
                          if (f) void handleWigUpload(f);
                        }}
                      />
                    </label>
                    <p className="text-[11px] text-[#111111]/60">
                      JPEG, PNG, or WebP. Saves &amp; updates preview automatically.
                    </p>
                  </div>
                </div>

                {!editingWig.image_url.startsWith("data:") && (
                  <div className="mt-3">
                    <label className="block text-[11px] font-semibold uppercase text-[#111111]/65">
                      Or Paste Image URL
                    </label>
                    <input
                      type="text"
                      required
                      value={editingWig.image_url}
                      onChange={(e) =>
                        setEditingWig({
                          ...editingWig,
                          image_url: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-[#111111]/20 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase">Name</label>
                <input
                  type="text"
                  required
                  value={editingWig.name}
                  onChange={(e) =>
                    setEditingWig({ ...editingWig, name: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingWig.description}
                  onChange={(e) =>
                    setEditingWig({ ...editingWig, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase">
                    Price / Worth (Value)
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWig.price_worth || ""}
                    onChange={(e) =>
                      setEditingWig({
                        ...editingWig,
                        price_worth: e.target.value,
                      })
                    }
                    placeholder="e.g. $380 or $50"
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase">
                    Color
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWig.color}
                    onChange={(e) =>
                      setEditingWig({ ...editingWig, color: e.target.value })
                    }
                    placeholder="e.g. #1B Jet Black"
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase">
                    Length
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWig.length}
                    onChange={(e) =>
                      setEditingWig({ ...editingWig, length: e.target.value })
                    }
                    placeholder="e.g. 24 inches"
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase">
                    Texture
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWig.texture}
                    onChange={(e) =>
                      setEditingWig({ ...editingWig, texture: e.target.value })
                    }
                    placeholder="e.g. Bone Straight"
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase">
                    Lace Type
                  </label>
                  <input
                    type="text"
                    required
                    value={editingWig.lace_type}
                    onChange={(e) =>
                      setEditingWig({
                        ...editingWig,
                        lace_type: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase">
                    Quantity Available
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={editingWig.quantity_available}
                    onChange={(e) =>
                      setEditingWig({
                        ...editingWig,
                        quantity_available: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[#111111]/20 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingWig || uploadingImage}
                className="w-full rounded-full bg-[#16654B] py-3 text-sm font-bold text-[#FAF6F0] disabled:opacity-60"
              >
                {savingWig
                  ? "Saving…"
                  : editingWig.id === 0
                    ? "Add Wig"
                    : "Save Wig"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
