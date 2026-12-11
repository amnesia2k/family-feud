# Next.js

Read [frontend.md](frontend.md) first. Reference: `vocintervue-admin`
(app structure), `vocintervue-client` (auth, realtime), `vocintervue-frontend`
(public/SEO pages).

## 1. Setup

- Next 16, App Router, `src/`, `@/*` → `./src/*`, bun, `output: "standalone"`.
- `src/proxy.ts` (Next 16's middleware) for edge redirects.
- ESLint flat config from `eslint-config-next` (`core-web-vitals` + `typescript`).

```ts
// next.config.ts
const nextConfig: NextConfig = {
  output: "standalone",
  reactCompiler: true,
  cacheComponents: true,
  // Tailwind compiles through its Turbopack loader, so there is no PostCSS
  // config for anyone to tamper with.
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};
```

Dev dependencies: `tailwindcss`, `@tailwindcss/turbopack` (exact versions),
`babel-plugin-react-compiler`. **No `postcss.config.*`, no `@tailwindcss/postcss`.**

```css
/* src/app/globals.css */
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #08135c;
  --brand: #101867;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-brand: var(--brand);
  /* --font-inter is declared by next/font in src/app/layout.tsx. */
  --font-sans: var(--font-inter), ui-sans-serif, system-ui, sans-serif;
}
```

Scripts: `dev` (`next dev -p <port>`), `build`, `start`, `lint` (`eslint`),
`type-check` (`next typegen && tsc --noEmit --incremental false`), `test` (`vitest run`).

## 2. Routing

```
src/app/
  layout.tsx            <html>, Inter, root metadata (title.template "%s | Product"), <AppProviders>
  providers.tsx         "use client": QueryClientProvider, Toaster, session bootstrap, status overlay
  error.tsx  global-error.tsx  not-found.tsx
  manifest.ts  robots.ts  sitemap.ts  opengraph-image.tsx
  api/health/route.ts           probe target
  api/v1/[...path]/route.ts     BFF proxy → API_BASE_URL (server-only)
  (auth)/                       guest-only group: layout = GuestOnlyBoundary
  (dashboard)/                  protected group: layout = ProtectedBoundary + shell; loading.tsx, error.tsx
```

### Pages are server components and stay thin

```tsx
// app/(dashboard)/users/page.tsx
export const metadata: Metadata = { title: "Users" };

export default function UsersPage() {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <UsersList />
    </Suspense>
  );
}
```

- **Never put `"use client"` on a page.** Put it on the feature component.
  (Avoids the client app's "metadata-only sibling layout" workaround.)
- Wrap components that read `useSearchParams` in `Suspense`.
- Use the generated types: `PageProps<"/jobs/[jobId]">`, `LayoutProps<"/">`,
  `RouteContext<"/api/v1/[...path]">`.
- Browser-only modules start with `import "client-only";`; server-only ones
  with `import "server-only";`. A module-level variable in a non-client-only
  module becomes shared state across users on the server.

## 3. The BFF proxy

`app/api/v1/[...path]/route.ts` + `lib/server/api-proxy.ts`:

- forwards to `API_BASE_URL` (server-only, ends in `/api/v1`, never `NEXT_PUBLIC_`);
- validates path segments, strips hop-by-hop headers, sets
  `x-forwarded-host/proto`, caps the body (sized for uploads), times out
  (60s), and answers proxy failures in the API's own error envelope;
- keeps the refresh cookie first-party. Sockets connect directly to
  `NEXT_PUBLIC_SOCKET_URL` (the proxy can't upgrade WebSockets).

## 4. Edge auth

```ts
// src/proxy.ts: redirects only real page loads, using a non-secret marker cookie.
export function proxy(request: NextRequest) {
  if (request.headers.get("sec-fetch-mode") !== "navigate") return NextResponse.next();
  const hasSession = request.cookies.get(SESSION_MARKER_COOKIE)?.value === "1";
  // …redirect guest-only pages when signed in, protected pages when not
}
export const config = { matcher: ["/", "/sign-in", "/settings/:path*" /* static list */] };
```

## 5. Server-rendered public pages

- Server components fetch with `fetch(url, { next: { revalidate: 300 }, signal: AbortSignal.timeout(8_000) })`
  and a typed `XUnavailableError`; the page renders a fallback paragraph.
- `cache()` the loader shared by `generateMetadata` and the page.
- JSON-LD via a component that escapes `<` as `<`.
- `robots.ts` disallows everything on non-production hosts.

## 6. Env

- Server-only: `API_BASE_URL`, `SITE_INDEXABLE`.
- Public: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_MARKETING_URL`,
  `NEXT_PUBLIC_SOCKET_URL`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`,
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. Normalize once where defined
  (`.replace(/\/+$/, "")`) with a production fallback.
- `.env.example` documents each: where read, build vs runtime, default.

## 7. Docker

`oven/bun` (pinned by digest) → `bun install --frozen-lockfile` → `next build`
→ run the standalone server on a pinned Node image as non-root.
`package.json`: `"packageManager"`, `"trustedDependencies"` for the few
packages allowed to run install scripts (e.g. `sharp`).
