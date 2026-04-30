import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { ASSIGNMENTS, findGroup, isValidMember } from "@/lib/data";

type Incoming = {
  groupId: string;
  raterName: string;
  ratings: Array<{
    rateeName: string;
    assignmentId: string;
    rating: "up" | "down";
    comment?: string;
  }>;
};

function badRequest(msg: string) {
  return NextResponse.json({ error: msg }, { status: 400 });
}

export async function POST(req: NextRequest) {
  let body: Incoming;
  try {
    body = (await req.json()) as Incoming;
  } catch {
    return badRequest("invalid_json");
  }

  // Validate group, rater, and teammate set.
  const group = findGroup(body.groupId);
  if (!group) return badRequest("invalid_group");
  if (!isValidMember(body.groupId, body.raterName)) return badRequest("invalid_rater");

  const teammates = group.members.filter((m) => m !== body.raterName);
  const requiredAssignmentIds = new Set(ASSIGNMENTS.map((a) => a.id));
  const requiredKeys = new Set<string>();
  teammates.forEach((t) => {
    ASSIGNMENTS.forEach((a) => requiredKeys.add(`${t}|${a.id}`));
  });

  // Validate every required (teammate, assignment) pair was submitted.
  const seen = new Set<string>();
  for (const r of body.ratings) {
    if (!teammates.includes(r.rateeName)) return badRequest("invalid_ratee");
    if (!requiredAssignmentIds.has(r.assignmentId)) return badRequest("invalid_assignment");
    if (r.rating !== "up" && r.rating !== "down") return badRequest("invalid_rating");
    if (r.rating === "down") {
      const c = (r.comment || "").trim();
      if (c.length < 5) return badRequest("comment_required_for_down");
      if (c.length > 2000) return badRequest("comment_too_long");
    }
    seen.add(`${r.rateeName}|${r.assignmentId}`);
  }
  if (seen.size !== requiredKeys.size) return badRequest("missing_ratings");
  for (const key of requiredKeys) {
    if (!seen.has(key)) return badRequest("missing_ratings");
  }

  await ensureSchema();

  // Reject if this student has already submitted (one-shot policy).
  const existing = await sql<{ id: number }>`
    SELECT id FROM submissions
    WHERE group_id = ${body.groupId} AND rater_name = ${body.raterName}
    LIMIT 1
  `;
  if (existing.rows.length > 0) {
    return NextResponse.json({ error: "already_submitted" }, { status: 409 });
  }

  // Insert submission, then ratings.
  const ins = await sql<{ id: number }>`
    INSERT INTO submissions (group_id, rater_name)
    VALUES (${body.groupId}, ${body.raterName})
    RETURNING id
  `;
  const submissionId = ins.rows[0].id;

  for (const r of body.ratings) {
    const comment = r.rating === "down" ? (r.comment || "").trim() : null;
    await sql`
      INSERT INTO ratings (submission_id, ratee_name, assignment_id, rating, comment)
      VALUES (${submissionId}, ${r.rateeName}, ${r.assignmentId}, ${r.rating}, ${comment})
    `;
  }

  return NextResponse.json({ ok: true, submissionId });
}
