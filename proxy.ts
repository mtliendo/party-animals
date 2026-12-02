import { auth0 } from "@/lib/auth0";

export async function proxy(request: Request) {
  const response = await auth0.middleware(request);
  const { pathname } = new URL(request.url);
  if (pathname === "/wall") {
    response.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, max-age=0",
    );
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
