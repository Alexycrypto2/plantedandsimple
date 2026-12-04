# Roadmap
## Free signup and AI writer stability
- [ ] Reorder the mobile `/free` signup hero and add truthful trust details.
- [ ] Add an admin-priced cookbook offer and direct checkout path on `/free-cookbook`.
- [ ] Keep recipe and blog AI writing in dedicated admin workspaces with saved briefs and accidental-refresh protection.
- [ ] Improve food-photo prompt quality and add resilient bulk recipe/blog generation queues.

## Checkout bundles and assistant completion
- [ ] Add single-product, discounted pair and $30.99 full-bundle checkout without sales-page pricing tiers.
- [ ] Verify bundle payment, purchased-item downloads, prep access and delivery email.
- [ ] Repair preview errors, extract MCP catalog and provide verified ChatGPT setup and OpenAPI documentation.
- [ ] Add checkout recovery offer and retain truthful guarantee information.
## Dual assistant connection
- [ ] Prepare a separate secure ChatGPT MCP endpoint with existing content tools, analytics and current prices, preserving Claude compatibility.
- [ ] Verify owner-only access and connection discovery; publish and enable Supabase OAuth before external sign-in can be verified.

## Agreed blog and prep upgrades
- [x] Fix tag typing; immediate homepage pin, visible homepage badges/filter and three-post shelf.
- [x] Add target-based smart week generation, printable fridge sheet and weekly storage guide.
- [x] Run focused tests (7 passed), verify public homepage on desktop/mobile and paid-access redirect.
- [ ] Verify signed-in pin/save and planner/print flows end-to-end (blocked: external unmanaged authentication; no available session).
- [x] Validate saved recipe pages' rendered JSON-LD in SEO Doctor; separate Google requirements, recommendations and editorial scores (17 tests passed; saved-page control verified with real recipe data on desktop/mobile, not in authenticated admin).
- [x] Rebuild Pinterest Studio with curated food-publisher styles, editable canvas, exports, and approval handoff; authenticated export and approval save verified.
- [x] Add content-aware automatic style selection and free-cookbook source; source-title mode works without AI.
- [ ] Verify Magic Hour and Pixazo generation and fallback (blocked: provider keys not configured); Gemini smart-copy verification blocked by upstream high-demand 503.
- [x] Redirect free-guide email signups to the `/free-cookbook` page, with page content before an explicit download action.
- [ ] Connect `plantedandsimple.store` so the requested page can use the branded domain (blocked: domain awaiting DNS / paid plan required).
- [x] Add a password-reset path for the boss account and correct admin sign-in errors that were mislabeled as missing permissions.
- [x] Build `/prep` as a full conversion sales page for the Meal Prep System ($27 launch offer) with live Paddle checkout.
- [x] Wire Meal Prep System fulfillment: webhook records `prep_purchases`, confirmation email, and `/thank-you` prep view.
- [ ] Import the interactive Meal Prep app (GitHub: Alexycrypto2/plant-simple-planner-kit) under `/prep` with paid-only access via `prep_purchases` entitlement checks + admin tab.
- [ ] Add the Quick-Start Plant Meal Planner Guide downsell ($4.99) to Paddle, the shop, and the post-purchase funnel.
- [ ] Show the cookbook "wait" upsell step and the planner downsell step after cookbook checkout (post-purchase funnel).
- [x] Import Meal Prep System from GitHub under /prep-app with paid-only access
- [x] Admin "Meal Prep Members" page (gift / remove access, stats)
- [ ] Real photos for the 30 Meal Prep recipes (blocked: original photos live in the other Lovable account)
- [x] Prep Cookbooks admin: multiple cookbooks + Gemini recipe importer feeding /prep-app

- [x] Refresh whole-site search/social metadata, public content sitemap and recipe/blog/product structured data; verify rendered results.
- [x] Research Engine: competitor gap, search trend, one-click blog or recipe handoff
- [x] AI writer: home-cook voice, auto product offer (cookbook / prep / free), 3 pins + schema
- [x] SEO Doctor in blog editor: score, auto-fix weak spots, mobile/desktop preview; drafts never auto-publish

## Current five-item product and email fixes
- [x] Wire real bundled images across product cards and two-column recommendations (distinct cover resolution tested).
- [x] Give each product its own gallery, benefits and FAQs.
- [x] Replace the flagship cover with a digital cookbook bundle showcase (phone-sized rendering verified).
- [x] Make Brevo key management and connection/testing prominent in Admin.
- [ ] Verify catalog recommendations and authenticated Brevo save/test end-to-end (blocked: Lovable Cloud is paused).
- [x] Recipe library + blog: live search and clean category chips (verified on mobile preview).
- [x] Recipe milestone step photos: 18 added (3–4 per recipe) and shown inside Cook mode (verified).
- [x] Page loading bar at top of screen (already in place).
