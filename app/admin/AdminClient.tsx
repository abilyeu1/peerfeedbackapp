"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Student = {
  groupId: string;
  groupName: string;
  name: string;
  submitted: boolean;
  submittedAt: string | null;
  submissionCount: number;
};

type Totals = { total: number; submitted: number; pending: number };

export default function AdminClient({
  students,
  totals,
}: {
  students: Student[];
  totals: Totals;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"all" | "submitted" | "pending">("all");

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  async function downloadExcel() {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/export");
      if (!res.ok) {
        alert(`Download failed (${res.status})`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const stamp = new Date().toISOString().slice(0, 10);
      a.download = `peer-evaluations-${stamp}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  }

  const filtered = students.filter((s) =>
    filter === "all" ? true : filter === "submitted" ? s.submitted : !s.submitted
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Peer evaluation submissions and Excel export.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => router.refresh()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Refresh
          </button>
          <button
            onClick={logout}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Sign out
          </button>
        </div>
      </header>

      <section className="mb-6 grid grid-cols-3 gap-4">
        <Stat label="Total students" value={totals.total} />
        <Stat label="Submitted" value={totals.submitted} highlight="emerald" />
        <Stat label="Pending" value={totals.pending} highlight={totals.pending > 0 ? "amber" : undefined} />
      </section>

      <section className="mb-4 flex items-center justify-between">
        <div className="flex gap-2">
          {(["all", "submitted", "pending"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                filter === f
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
              }`}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <button
          onClick={downloadExcel}
          disabled={busy}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "Preparing..." : "Download Excel"}
        </button>
      </section>

      <section className="overflow-hidden rounded-xl bg-white shadow">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Group</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Student</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Status</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Submissions</th>
              <th className="px-4 py-3 text-left font-medium text-slate-600">Latest submission</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((s) => (
              <tr key={`${s.groupId}|${s.name}`}>
                <td className="px-4 py-3 text-slate-700">{s.groupName}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                <td className="px-4 py-3">
                  {s.submitted ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                      Submitted
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                      Pending
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {s.submissionCount > 0 ? s.submissionCount : "-"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {s.submittedAt ? new Date(s.submittedAt).toLocaleString() : "-"}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                  No students match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: number;
  highlight?: "emerald" | "amber";
}) {
  const tone =
    highlight === "emerald"
      ? "text-emerald-700"
      : highlight === "amber"
      ? "text-amber-700"
      : "text-slate-900";
  return (
    <div className="rounded-xl bg-white p-4 shadow">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-3xl font-semibold ${tone}`}>{value}</div>
    </div>
  );
}
