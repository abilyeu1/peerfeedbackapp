import { NextRequest, NextResponse } from "next/server";
import { checkPassword, buildSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  let body: { password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const password = (body.password || "").trim();
  if (!password) return NextResponse.json({ error: "missing_password" }, { status: 400 });
  if (!checkPassword(password)) {
    // Small delay reduces brute force speed without being annoying.
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: "wrong_password" }, { status: 401 });
  }
  const cookie = buildSessionCookie();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(cookie.name, cookie.value, cookie.options as any);
  return res;
}
