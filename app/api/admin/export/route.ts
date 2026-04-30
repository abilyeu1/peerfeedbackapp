import { NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { ASSIGNMENTS, GROUPS } from "@/lib/data";
import * as XLSX from "xlsx";

export async function GET() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  await ensureSchema();

  const rows = await sql<{
    group_id: string;
    rater_name: string;
    submitted_at: string;
    ratee_name: string;
    assignment_id: string;
    rating: "up" | "down";
    comment: string | null;
  }>`
    SELECT s.group_id, s.rater_name, s.submitted_at,
           r.ratee_name, r.assignment_id, r.rating, r.comment
    FROM submissions s
    JOIN ratings r ON r.submission_id = s.id
    ORDER BY s.group_id, s.rater_name, r.ratee_name, r.assignment_id
  `;

  const groupName = (gid: string) => GROUPS.find((g) => g.id === gid)?.name ?? gid;
  const assignmentLabel = (aid: string) =>
    ASSIGNMENTS.find((a) => a.id === aid)?.label ?? aid;

  // Format as "YYYY-MM-DD HH:MM:SS" so it sorts naturally and is easy to scan.
  const fmtTimestamp = (iso: string) => {
    const d = new Date(iso);
    const pad = (n: number) => n.toString().padStart(2, "0");
    return (
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
      `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
    );
  };

  const data = rows.rows.map((r) => ({
    Group: groupName(r.group_id),
    Rater: r.rater_name,
    Ratee: r.ratee_name,
    Assignment: assignmentLabel(r.assignment_id),
    Rating: r.rating === "up" ? "Thumbs Up" : "Thumbs Down",
    Comment: r.comment ?? "",
    "Submitted At": fmtTimestamp(r.submitted_at),
  }));

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data, {
    header: ["Group", "Rater", "Ratee", "Assignment", "Rating", "Comment", "Submitted At"],
  });
  // Set reasonable column widths.
  ws["!cols"] = [
    { wch: 10 }, // Group
    { wch: 18 }, // Rater
    { wch: 18 }, // Ratee
    { wch: 36 }, // Assignment
    { wch: 14 }, // Rating
    { wch: 60 }, // Comment
    { wch: 22 }, // Submitted At
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Ratings");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="peer-evaluations-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
