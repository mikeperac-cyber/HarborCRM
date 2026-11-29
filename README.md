# Harbor

A multi-tenant branded client portal SaaS for freelancers and small agencies—built as a single deployable Next.js App Router repository.

## Tech Stack
- **Framework:** Next.js 15 App Router, TypeScript, Tailwind CSS, shadcn/ui
- **Database:** PostgreSQL (Neon) via Prisma ORM
- **Auth:** Auth.js (NextAuth v5) — Email magic links (Resend) + Google OAuth
- **Billing:** Stripe (Checkout, Customer Portal, Webhooks) — Free (3 clients) vs Pro (\$19/mo, unlimited)
- **Email:** Resend (Auth magic links, *"Here's your client portal"*, *"New reply on project"*, and Invoice alerts)
- **Storage:** S3-compatible object storage (Cloudflare R2 or AWS S3) via presigned URLs

---

## Multi-Tenancy & Security Model
- Every freelancer/agency owns a `Workspace` with customizable brand accent color and optional logo URL.
- All authenticated dashboard reads and writes go through a single tenant-scoped Data Access Layer (`src/lib/dal/index.ts`) that enforces `workspaceId` on every query.
- Clients access their portal at `/portal/[portalToken]` without passwords using a 192-bit random `base64url` token (`Client.portalToken`) that can be revoked and regenerated in one click.
- Portal routes send `Referrer-Policy: no-referrer` and `X-Robots-Tag: noindex, nofollow, noarchive` headers, and client messages are rate-limited.
- All Server Actions and API route payloads are validated with Zod.

---

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL (`http://localhost:3000` locally, `https://yourapp.vercel.app` in prod) |
| `DATABASE_URL` | Yes | Pooled Neon PostgreSQL connection string |
| `DIRECT_URL` | Yes | Direct Neon PostgreSQL connection string (for Prisma migrations) |
| `AUTH_SECRET` | Yes | Random 32-byte secret (`openssl rand -base64 32`) |
| `AUTH_URL` | Yes | Same as `NEXT_PUBLIC_APP_URL` |
| `AUTH_GOOGLE_ID` | Optional | Google OAuth Client ID |
| `AUTH_GOOGLE_SECRET` | Optional | Google OAuth Client Secret |
| `RESEND_API_KEY` | Optional* | Resend API key (*if omitted locally, emails & magic links log to the terminal*) |
| `EMAIL_FROM` | Optional | Verified sender address, e.g. `Harbor <noreply@yourdomain.com>` |
| `STRIPE_SECRET_KEY` | For billing | Stripe secret key (`sk_test_...` / `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | For billing | Stripe webhook signing secret (`whsec_...`) |
| `STRIPE_PRO_PRICE_ID` | For billing | Recurring \$19/mo Stripe Price ID (`price_...`) |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional | Stripe publishable key |
| `S3_ENDPOINT` | For uploads | R2 endpoint (`https://<account>.r2.cloudflarestorage.com`) or leave blank for AWS S3 |
| `S3_REGION` | For uploads | `auto` for Cloudflare R2 or your AWS region (e.g. `us-east-1`) |
| `S3_BUCKET` | For uploads | Bucket name |
| `S3_ACCESS_KEY_ID` | For uploads | S3/R2 access key ID |
| `S3_SECRET_ACCESS_KEY` | For uploads | S3/R2 secret access key |

### S3 / Cloudflare R2 CORS Policy
Allow direct browser `PUT` uploads from your app origin:
```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://your-production-domain.com"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

---

## Local Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env

# 3. Generate Prisma Client, apply migrations, and seed demo data
npx prisma generate
npx prisma migrate dev
npm run db:seed

# 4. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Testing Stripe Webhooks Locally
```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```
Copy the printed `whsec_...` secret into `STRIPE_WEBHOOK_SECRET` in `.env`.

---

## Deploy to Vercel + Neon

1. **Database (Neon):** Create a PostgreSQL project on [Neon](https://neon.tech). Copy both the pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) URLs.
2. **Import to Vercel:** Push this repo to GitHub and import it in [Vercel](https://vercel.com).
3. **Configure Environment Variables:** Add all production variables from `.env.example` in Vercel Project Settings (make sure `NEXT_PUBLIC_APP_URL` and `AUTH_URL` match your production domain).
4. **Run Production Migrations:**
   ```bash
   npx prisma migrate deploy
   ```
   *(Optional)* Seed demo data with `npm run db:seed`.
5. **Configure Stripe Production Webhook:**
   In Stripe Dashboard → Developers → Webhooks, add endpoint:
   `https://your-domain.com/api/webhooks/stripe`
   Subscribe to:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET` on Vercel and redeploy.
6. **Build Command:** Vercel runs `npm run build` (`prisma generate && next build`) automatically.

---

## Useful Scripts
- `npm run dev` — Start local Next.js dev server
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run build` — Generate Prisma client and run production Next.js build
- `npm run db:migrate` — Run Prisma dev migrations
- `npm run db:deploy` — Apply migrations in production
- `npm run db:seed` — Seed demo workspace, 2 clients, 1 project, milestones, files, invoice, and messages
