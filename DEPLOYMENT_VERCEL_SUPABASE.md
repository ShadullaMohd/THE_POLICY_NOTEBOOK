# Free Deployment Guide: Vercel Hobby + Supabase Free Tier

Deploy **The Policy Notebook** with **\$0/month** cost.

---

## Architecture Overview

| Layer | Free Service | Free Allowance |
| :--- | :--- | :--- |
| **Frontend + API + SSR** | **Vercel (Hobby)** | Unlimited personal deployments, 100 GB bandwidth/mo, daily cron support |
| **PostgreSQL Database** | **Supabase (Free Tier)** | 500 MB database + PgBouncer Transaction Pooler |
| **Image Uploads** | **Supabase Storage** | 1 GB public bucket storage + 2 GB egress/mo |
| **Optional Emails** | **Resend (Free Tier)** | 3,000 emails/month (falls back to server console logging if omitted) |

> **Keepalive Protection**: Supabase Free Tier pauses inactive databases after 7 days. This repo includes `vercel.json` calling `/api/keepalive` every 3 days (`0 8 */3 * *`) to keep your database awake automatically.

---

## Step 1: Create Your Supabase Project (Database + Image Storage)

1. Sign in to [supabase.com](https://supabase.com) and click **New Project**.
2. Choose a region close to your readers (e.g., **Mumbai `ap-south-1`** or **Singapore `ap-southeast-1`**) and save your Database Password.
3. **Get Database Connection Strings** (**Project Settings → Database → Connect**):
   - **Transaction Pooler (Port `6543`)** → copy as `DATABASE_URL` and add `?pgbouncer=true` at the end:
     `postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true`
   - **Session / Direct Pooler (Port `5432`)** → copy as `DIRECT_URL` (used by Prisma schema push/migrations):
     `postgresql://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres`
4. **Create Image Storage Bucket**:
   - In Supabase left sidebar, open **Storage → New bucket**.
   - Name: `media`
   - Toggle **Public bucket = ON** → Create.
5. **Get API Keys** (**Project Settings → API**):
   - Copy **Project URL** (`SUPABASE_URL`)
   - Copy **`service_role` secret** (`SUPABASE_SERVICE_ROLE_KEY`)

---

## Step 2: Push Schema & Seed Supabase from Your Computer

In `d:\Blogs Project\the-policy-notebook-next`:

1. Temporarily set `DATABASE_URL` and `DIRECT_URL` in your local `.env` to your Supabase strings (or pass them directly in terminal).
2. Run:
   ```bash
   npx prisma db push
   npm run db:seed
   ```
   *(Skip `npm run db:seed` if you prefer an empty database—visiting `/admin/login` will automatically show the Founding Editor setup screen to create your own Admin account!)*

---

## Step 3: Push Code to GitHub & Deploy on Vercel

1. Push `the-policy-notebook-next` to a GitHub repository.
2. Open [vercel.com](https://vercel.com) → **Add New… → Project** → import the repository.
3. Add these **Environment Variables** in Vercel:

| Variable | Value |
| :--- | :--- |
| `DATABASE_URL` | Supabase **6543** pooler URL ending with `?pgbouncer=true` |
| `DIRECT_URL` | Supabase **5432** direct URL |
| `SUPABASE_URL` | `https://[PROJECT_REF].supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase `service_role` key |
| `SUPABASE_STORAGE_BUCKET` | `media` |
| `JWT_SECRET` | Random 64-char hex string |
| `JWT_REFRESH_SECRET` | Different 64-char hex string |
| `MULTI_ROLE_WORKFLOW` | `false` *(2-Role Solo Publisher + Reader likes/comments)* |
| `NEXT_PUBLIC_SITE_URL` | Your Vercel URL (`https://your-site.vercel.app`) |

*(Tip: Generate secrets quickly with PowerShell or Node: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)*.

4. Click **Deploy**.

---

## Step 4: Post-Deploy Checklist

- Visit `https://your-site.vercel.app/admin/login`:
  - If you seeded: sign in with `admin@thepolicynotebook.in` / `PolicyNotebookAdmin2024!` (**change password or create your own Admin**).
  - If unseeded: complete the **Initialize Founding Editor** setup form shown automatically.
- Upload a test image inside **New Dispatch → Featured Cover Image** to verify Supabase Storage uploads work.
- Switch workflows anytime: update `MULTI_ROLE_WORKFLOW` in Vercel Environment Variables (`false` ↔ `true`) and click **Redeploy**.
