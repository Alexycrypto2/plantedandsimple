<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the free cookbook delivery self-contained: the uploaded PDF asset is the source of truth for instant downloads and email links, with email delivery treated as an additional channel so a provider outage never creates a dead download.
- Product sales pages use a bundled visual story (mockup first, then product-in-use photography) rather than PDF screenshots so the gallery communicates the customer outcome before the document format.
- Shared product stories own each built-in product's format, gallery and feature breakdown so companion products never inherit cookbook claims; shared product visuals own listing covers across the site.
- Brevo controls reuse boss-authorized encrypted settings and the existing authenticated email test function so credentials never enter browser storage or source files.
- Keep account recovery on a public TanStack route so reset links can work before the user is signed in.
- Keep customer-facing product previews as public leaf routes under `src/routes`, using `SiteLayout` and bundled, browser-safe assets so they render consistently across hosts.
- Meal Prep System sales are routed by the webhook's `productSlug` into `prep_purchases` (not `cookbook_downloads`); access to the interactive tools is granted only after server-verified payment against that table — never open registration.
- The interactive Meal Prep System lives under `/prep-app/*` (code in `src/prep-kit/`, tables prefixed `prep_`); its layout gate calls a server function that allows admins, admin-gifted `prep_members`, or emails with a `prep_purchases` row, and blocks revoked members — so paid access is decided server-side, never by signup.
- Meal Prep recipes come from a runtime library: the built-in cookbook in code plus admin-managed `prep_cookbooks`/`prep_recipes` plus every published site recipe converted at read time by `src/prep-kit/lib/recipe-converter.ts` (quality-gate pass only, broken recipes held, built-in/admin slugs win collisions, hero resolved via the media table; service-role only, read via server functions); the prep-app gate loads it once and mutates RECIPES/RECIPE_BY_ID so every tool shares one list — keeps old saved plans resolvable.

- Public leaf routes use the shared SEO helper for self-referencing metadata and JSON-LD; the root keeps only site-wide defaults to prevent outdated previews from overriding content.
- The sitemap enumerates public content with paginated publishable-key reads and returns an error on failed queries rather than incomplete XML; private downloads and member tools are never listed.
- CSV exports must neutralize spreadsheet formulas before quoting cells so buyer-controlled text cannot execute when opened.
- Public catalog reads expose enabled homepage sections, published content links and referenced media only; staff policies retain full management access.
- Public Paddle price resolution accepts only built-in offers or published catalog prices so it cannot proxy arbitrary provider queries.
- Transactional email sending requires authenticated boss/admin role rows; public free-cookbook signup uses its dedicated delivery handler.
- Reviews without sign-in require a recorded cookbook purchase before any Paddle transaction lookup.
- Public review-photo retrieval requires approved, consented reviews and no caching; moderation uses short-lived signed URLs after staff authorization.
- Media uploads validate encoded size, allowed MIME types and byte signatures before storage; paths use a generated UUID and detected extension.
- Pinterest Studio separates AI copy/photography from a shared browser canvas compositor; export and approval uploads use the same finished artwork so publishing never drops the title overlay.
- Pinterest image providers run through authenticated, resumable jobs; only transient failures fall through to configured backups, while refusals and permission denials stop the job.
- Published recipe/blog/product images are mirrored to bundled CDN assets (src/lib/bundled-images.json) and the image route redirects to them first, so live pages never depend on the storage bucket.
- Internal linking scores pages at request time in `src/lib/linking/related.ts` (stored tags win, empty fields fall back to inferred tags) and is gated by the `internal_linking` site setting, so new publishes link automatically and hubs come from settings, not code.
- SEO Doctor validates JSON-LD extracted from saved public recipe HTML separately from editorial scores; this prevents editor-field heuristics being mistaken for Google's rendered-data requirements or eligibility verdict.

- Blog writer types (8 primary: roundup, meal plan, beginner, problem, ingredient, seasonal, substitution/how-to, product/tool; legacy hero/nutrition/holiday) live in `src/lib/ai/blog-formats.ts` with the quality checklist and realistic image standard; titles auto-select a type, admin can override in Write-with-AI/Blog Studio, and every route shares one writing standard (exact counts, exact recipe links, no AI slop/invented testing/protein gram claims/hashtags).
- Homepage quick pins update only reserved tag metadata after boss authorization, never article text or publication dates; editor tag input keeps raw local text so separators survive typing.
- Smart weeks balance the loaded recipe library locally against a daily target, never relax exclusions, and report shortfalls; fridge sheets and storage guidance use the same saved slots and recipe storage fields to avoid invented shelf lives.
- Keep the legacy Claude endpoint at `/api/public/mcp` and its path-specific discovery metadata compatible; the SDK-managed `/mcp` endpoint uses Supabase OAuth and caller-scoped clients with a boss-role check, so new assistants never inherit service-role access.
- Content tool factories accept a database-client provider so legacy and SDK connections share edits, SEO and rollback logic without sharing credentials; long-running generation remains in AI Studio on the SDK connection.
- Do not alias `entities` in vite.config.ts; htmlparser2 resolves its own nested entities 4.x, and forcing the top-level copy breaks the build.
- Keep admin AI writing in dedicated full-page workspaces inside the authenticated admin shell; persist briefs locally, guard active runs from accidental reloads, and process bulk jobs sequentially so one failure does not stop later titles.
