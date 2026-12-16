# Nile & Quill Beauty — Luxury Hair & Creator Wig Seeding Platform

Production-ready Next.js (TypeScript + Tailwind CSS) application for **Nile & Quill Beauty**, featuring a luxury hair brand home, Reference Code-gated **Creator Collaboration & Wig Seeding Form**, 24-hour approval & package tracking portal, and a secure Admin Console.

---

## Deploying to Vercel & Connecting Storage

### Step 1: Push to GitHub & Import into Vercel
1. Commit and push this project to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.

### Step 2: Connect Vercel Storage (Neon Postgres + Vercel Blob)
Inside your Vercel Project Dashboard, open the **Storage** tab:
1. **Database (Neon Postgres)**:
   - Click **Create Database** → select **Neon Postgres** → link it to your project (`Production`, `Preview`, `Development`).
   - Vercel automatically injects `DATABASE_URL` (and `POSTGRES_URL`) into your project.
2. **Image Uploads (Vercel Blob)**:
   - Click **Create Database** → select **Blob** → link it to your project.
   - Vercel automatically injects `BLOB_READ_WRITE_TOKEN` so you can upload wig photos directly from `/admin`.

### Step 3: Set Required Environment Variables in Vercel
Open **Settings → Environment Variables** in Vercel and add:
- `SESSION_SECRET`: Any strong random 32+ character string (used to sign HTTP-only admin cookies).
- `ADMIN_SEED_EMAIL`: Your admin login email (e.g. `admin@nileandquill.com`).
- `ADMIN_SEED_PASSWORD`: Your strong admin password (at least 8 characters).
- `ADMIN_SEED_NAME`: Display name (e.g. `Nile & Quill Admin`).
- `NEXT_PUBLIC_APP_URL`: Your live URL (e.g. `https://nileandquill.com`).
- *(Optional — Emails)* `RESEND_API_KEY` and `RESEND_FROM_EMAIL` from [resend.com](https://resend.com).
- *(Optional — Cloudflare Turnstile)* `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` from your Cloudflare Dashboard.

### Step 4: Redeploy (Auto-Initializes Database)
- Trigger a deploy in Vercel.
- **Zero manual SQL required**: On the first request to `/api/admin/login` (or any API route), `ensureDatabaseReady()` (`src/lib/bootstrap.ts`) automatically creates all Postgres tables, seeds the 3 signature wigs, sets default campaign dates, and creates your admin user from `ADMIN_SEED_EMAIL` + `ADMIN_SEED_PASSWORD`.
- *(Optional CLI alternative)*: You can also run `npm run db:seed` anytime against `DATABASE_URL`.

---

## How to Use the Admin Console (`/admin`)

1. **Sign In**:
   - Visit `https://your-domain.com/admin/login` and sign in with `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD`.
2. **Create / Import Creator Reference Codes (`Reference Codes` Tab)**:
   - **Add Single Code**: Create a custom invite code (e.g. `NQ-AMARA-VIP`) with max uses (`1` for single-use, or higher for campaign codes).
   - **Auto-Generate Batch**: Generate 10–500 unique random codes (`NQ-SEED-XXXXXX`) in one click and export them as CSV.
   - **Import CSV**: Upload a `.csv` file (either one code per line, or `code,creator_name,email,max_uses`) — every code becomes valid immediately.
3. **Review & Approve Creator Seeding Submissions (`Submissions` Tab)**:
   - Search by Tracking ID (`NQ-COLLAB-XXXXXX`), Reference Code, courier tracking number, creator name, email, or phone.
   - Click **Manage** on any creator to view all 5 sections of their form (social links, street address, landmark, dispatch rider phone, Option A vs. Option B reward, bank details for Option B, 5-day turnaround, and usage rights).
   - Change status to **Approved** or **Not Approved** (or select multiple rows for **Bulk Approve** / **Bulk Reject**).
   - Add your **Styling Brief / Note**, **Logistics / Dispatch Company**, **Tracking Number**, and **Track Your Package Link (Courier URL)**, then click **Save & Notify User**.
4. **Upload Wig Photos & Add Future Wigs (`Manage Wigs` Tab)**:
   - Click **Edit Wig & Stock** on any of the 3 wigs (or **+ Add New Wig** to expand the catalog later) → click **Upload New Photo** to upload a JPEG/PNG/WebP image, adjust stock/descriptions, and save.
5. **Control Campaign Window (`Campaign Dates` Tab)**:
   - Set opening/closing dates or toggle **Pause** to open/close submissions automatically.
