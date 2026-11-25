# The Policy Notebook (Next.js + Supabase + Prisma)

**The Policy Notebook** is a full-stack Indian public policy, governance research, and editorial journalism platform built with **Next.js 15 App Router**, **Tailwind CSS**, **Prisma ORM**, and **Supabase (PostgreSQL + Storage)**.

Designed to deploy **100% free** on **Vercel Hobby + Supabase Free Tier**.

---

## Workflow Modes (`MULTI_ROLE_WORKFLOW`)

Switch seamlessly between **2-Role Solo Publisher** (default) and **4-Role Newsroom** using a single environment variable:

### 1. Solo Publisher + Reader Community (`MULTI_ROLE_WORKFLOW=false`) — **Default**
- **1 Publisher (`ADMIN`)**: Writes drafts, uploads images, schedules releases, and publishes directly at `/admin`.
- **Public Readers & Signed-In `READER` Users**:
  - Anyone with a link reads all published articles without login.
  - Readers can register at `/register` and sign in at `/login` to **like** articles and post/delete **comments**.
  - Unauthenticated visitors see like counts and discussions, and are prompted to sign in before interacting.

### 2. Multi-Role Newsroom (`MULTI_ROLE_WORKFLOW=true`)
- **4 Editorial Roles**: `ADMIN`, `EDITOR`, `AUTHOR`, `CONTRIBUTOR`.
- Full review pipeline (`DRAFT` → `UNDER_REVIEW` → `APPROVED` → `SCHEDULED` → `PUBLISHED` → `ARCHIVED`).
- Manage staff accounts at `/admin/authors`; reader likes/comments/registration are disabled.

---

## Local Development

```bash
npm install
npx prisma generate
npx prisma db push        # creates tables in PostgreSQL
npm run db:seed           # seeds demo categories, tags, and accounts
npm run dev               # opens http://localhost:3000
```

### Seeded Demo Credentials
- **Admin / Publisher**: `admin@thepolicynotebook.in` / `PolicyNotebookAdmin2024!`
- **Reader (2-Role Mode)**: `reader@thepolicynotebook.in` / `PolicyNotebookReader2024!`
- **Staff Editor (4-Role Mode)**: `kavita@thepolicynotebook.in` / `PolicyNotebookAuthor2024!`
- **Staff Author (4-Role Mode)**: `vikram@thepolicynotebook.in` / `PolicyNotebookAuthor2024!`

---

## Free Cloud Deployment

See [DEPLOYMENT_VERCEL_SUPABASE.md](./DEPLOYMENT_VERCEL_SUPABASE.md) for the complete zero-cost setup on **Supabase** + **Vercel** (+ optional **Resend**).
