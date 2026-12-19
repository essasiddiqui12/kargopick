# KargoPick

Next.js storefront with Supabase inventory and order tracking. The current checkout creates a request in the store and opens a WhatsApp draft; it does not collect money.

## Run locally
Use Node 22+, install with `npm ci`, and copy `.env.example` to `.env.local`. Fill it with **staging** values. Run `node --env-file=.env.local scripts/verify-env.mjs` to check the inputs without printing values, then `npm run dev`.

## Release sequence
1. Run TypeScript, checkout fixtures, and the production build in a credential-free or staging workspace. The local admin smoke test is `node tests/admin-smoke.mjs` after building; it creates only local fixture sessions.
2. Apply `supabase/migrations/20261219170000_atomic_checkout.sql` to staging. Verify that public/anonymous callers cannot execute the new checkout function and that one order, stock change, and coupon use are saved or rolled back together. Before releasing the route, apply the same reviewed migration in the target database. Do not run seed scripts on production.
3. Verify the storefront, product variants, and checkout using a staging order and WhatsApp draft. Do not submit real orders or send customer messages in a smoke test.
4. Keep the Vercel admin firewall lock until the reviewed auth code is deployed, and a fresh random admin password of at least 24 characters is configured as the server-only `KARGOPICK_ADMIN_PASSWORD`. Do not reuse the legacy password. Old sessions are not accepted by this version. Verify admin paths reject unauthorized access before reopening them.
5. No payment provider is enabled. Before enabling one, verify the merchant account, configure provider test keys and checkout return/webhook settings, test success/failure/cancellation and retry, and agree on capture, refund, and delivery handling.

Product pages show available catalog fields. Collect original label photos and confirmed ingredients, allergens, protein per serving, expiry and importer details instead of guessing. Confirm delivery fees, PIN-code serviceability and published return terms with the seller.
