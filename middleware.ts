import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Preview / demo mode: the CRM is public and read-only, so visitors can
// browse every screen without a staff account.
const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW_MODE === "true" ||
  process.env.NEXT_PUBLIC_PREVIEW_MODE === "1";

// Refreshes the Supabase auth session on every request and handles
// customer-site redirects:
//  - /aurora/login and /aurora/register redirect to /aurora when signed in
//  - /aurora/account is protected (redirects to /aurora/login when signed out)
const CUSTOMER_SITE = "/aurora";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            // Keep the admin signed in only while the browser is
            // open: auth cookies are session cookies (no maxAge),
            // so they are dropped when the website/browser is
            // closed or the admin signs out.
            const sessionOptions =
              name.startsWith("sb-")
                ? { ...options, maxAge: undefined }
                : options;
            response.cookies.set(name, value, sessionOptions);
          });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isAuthPage =
    pathname === `${CUSTOMER_SITE}/login` || pathname === `${CUSTOMER_SITE}/register`;
  const isCrmLoginPage = pathname === "/login";

  // Signed-in users don't need the login/register pages
  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = CUSTOMER_SITE;
    return NextResponse.redirect(url);
  }

  // Signed-in staff don't need the CRM login page
  if (user && isCrmLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Protect the customer account page
  if (!user && pathname === `${CUSTOMER_SITE}/account`) {
    const url = request.nextUrl.clone();
    url.pathname = `${CUSTOMER_SITE}/login`;
    return NextResponse.redirect(url);
  }

  // Protect the CRM: everything except the customer site, the CRM login
  // page, and static files requires a signed-in staff account.
  const isCrmRoute =
    !pathname.startsWith(CUSTOMER_SITE) && !isCrmLoginPage && pathname !== "/login";
  if (!user && isCrmRoute && !PREVIEW) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // In preview mode the staff login page just sends visitors into the demo.
  if (isCrmLoginPage && PREVIEW) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    // Refresh session everywhere except static assets
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
