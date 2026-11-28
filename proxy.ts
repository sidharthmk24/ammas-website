import { NextResponse, type NextRequest } from "next/server";

const SHOP_HOST = "shop.localhost";

export function proxy(request: NextRequest) {
  if (request.nextUrl.hostname.toLowerCase() !== SHOP_HOST) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  if (pathname === "/shop" || pathname.startsWith("/shop/")) {
    return NextResponse.next();
  }

  const destination = request.nextUrl.clone();
  destination.pathname = pathname === "/" ? "/shop" : "/shop" + pathname;
  return NextResponse.rewrite(destination);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.[^/]+$).*)"],
};
