import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/auth";
import { ensureSchema, sql } from "@/lib/db";
import { getAllStudents } from "@/lib/data";
import AdminClient from "./AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!isAdminAuthenticated()) redirect("/admin/login");

  await ensureSchema();
  const submissions = await sql<{
    group_id: string;
    rater_name: string;
    submitted_at: string;
  }>`SELECT group_id, rater_name, submitted_at FROM submissions ORDER BY submitted_at ASC`;

  const submittedKey = new Set(
    submissions.rows.map((r) => `${r.group_id}|${r.rater_name}`)
  );
  const students = getAllStudents().map((s) => {
    const found = submissions.rows.find(
      (r) => r.group_id === s.groupId && r.rater_name === s.name
    );
    return {
      groupId: s.groupId,
      groupName: s.groupName,
      name: s.name,
      submitted: submittedKey.has(`${s.groupId}|${s.name}`),
      submittedAt: found?.submitted_at ?? null,
    };
  });

  const totals = {
    total: students.length,
    submitted: students.filter((s) => s.submitted).length,
    pending: students.filter((s) => !s.submitted).length,
  };

  return <AdminClient students={students} totals={totals} />;
}
