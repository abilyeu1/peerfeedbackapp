import { NextResponse } from "next/server";
import { ensureSchema } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

// One-time database setup. Hit this once after deployment to create the
// tables. Re-running it is harmless because of IF NOT EXISTS.
//
// Protected by admin auth so randoms can't poke at it.
export async function POST() {
  if (!isAdminAuthenticated()) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    await ensureSchema();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: "schema_failed", detail: String(err) },
      { status: 500 }
    );
  }
}
