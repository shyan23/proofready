import { NextResponse, type NextRequest } from "next/server";
export const SANDBOX_COOKIE = "pr_sandbox";
export function proxy(req: NextRequest) {
  const have = req.cookies.get(SANDBOX_COOKIE)?.value;
  if (have && /^[0-9a-f-]{36}$/.test(have)) return NextResponse.next();
  const id = crypto.randomUUID();
  req.cookies.set(SANDBOX_COOKIE, id); // the first request already sees its sandbox
  const res = NextResponse.next({ request: { headers: new Headers(req.headers) } });
  res.cookies.set(SANDBOX_COOKIE, id, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|evidence/|.*\\.(?:svg|png|md)$).*)"] };
