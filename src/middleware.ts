import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, isValidSession } from "@/lib/auth";

// Every API call needs an admin session unless it is listed here, so new routes start out private.
const PUBLIC_API: Array<[string[], RegExp]> = [
  [["GET"], /^\/api\/products(\/[^/]+)?$/],
  [["GET"], /^\/api\/(banner|settings|my-orders)$/], // my-orders checks its own cookie
  [["POST"], /^\/api\/(orders|orders\/custom|contact)$/],
  [["GET", "POST"], /^\/api\/reviews$/], // posting checks the customer cookie
  [["POST", "DELETE"], /^\/api\/admin\/login$/],
  [["GET", "POST", "DELETE"], /^\/api\/signup$/],
  [["POST"], /^\/api\/unsubscribe$/], // checks the signed link
  [["GET"], /^\/api\/cron\/offers$/], // checks CRON_SECRET
  [["POST"], /^\/api\/account(\/login)?$/], // each checks a code cookie or a password
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_API.some(
    ([methods, path]) => methods.includes(request.method) && path.test(pathname),
  );
  if (isPublic) return NextResponse.next();

  if (await isValidSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }

  return pathname.startsWith("/api/")
    ? NextResponse.json(
        { success: false, error: "Not signed in" },
        { status: 401 },
      )
    : NextResponse.redirect(new URL("/admin", request.url));
}

// "/admin" itself is the login page, so only the pages under it are matched.
export const config = { matcher: ["/api/:path*", "/admin/:path+"] };
