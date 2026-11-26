# GitHub Codespaces Setup Guide (Private & Free-Tier)

This guide explains how to run **Mohamad-Portfolio-V2** inside a **private GitHub Codespace** using only free GitHub quotas and a local PostgreSQL container, and view it securely from a mobile phone.

> **Cost & Privacy Guarantees**
> - **No paid service is required.** Everything runs inside the Codespace (Next.js + PostgreSQL 18 Alpine container).
> - **GitHub Free Codespaces quotas are limited** (free monthly core-hours and storage for personal accounts).
> - **Always stop your Codespace** when you are finished viewing or testing so you do not burn through your free monthly quota.
> - **Deleting a Codespace permanently destroys its local uploaded media and database volume** unless you back them up or commit updated fixtures/assets.

---

## 1. Private Repository Prerequisites

1. Review `git status` and `.env.example` before committing:
   - Ensure `.env`, `.env.local`, and `.devcontainer/.env` remain ignored by `.gitignore`.
   - Never commit real API keys, database passwords, or admin credentials.
   - Required public assets included in Git: `public/images/profile.webp`, `public/fonts/Vazirmatn[wght].woff2`, and `public/uploads/projects/1795728837660-6898e249f6b9b498.jpg`.
2. Create a **Private** GitHub repository on your GitHub account, commit your reviewed changes locally, add your private remote, and push.

---

## 2. How Automatic PostgreSQL Bootstrap & Secrets Work

### Why GitHub Codespaces Secrets Are Not Used for Compose Build-Time Interpolation
GitHub Codespaces Secrets are injected into the running user session **after** container setup and are **not** reliably available during initial Codespace container build / Docker Compose creation (`docker compose up`). Relying on a Codespaces Secret for `POSTGRES_PASSWORD` during initial Compose creation would cause initial container startup to fail cleanly or encourage insecure fallbacks.

### Automatic Cryptographic Password Bootstrap (`initializeCommand`)
1. Before Docker Compose creates any containers, `.devcontainer/devcontainer.json` executes:
   ```bash
   node .devcontainer/bootstrap-env.js
   ```
2. `.devcontainer/bootstrap-env.js` checks `.devcontainer/.env` (which is ignored by `.gitignore` via `.env*`):
   - If `.devcontainer/.env` is missing or lacks a valid `POSTGRES_PASSWORD`, it generates a cryptographically random 192-bit hex password (`crypto.randomBytes(24).toString("hex")`) and writes `.devcontainer/.env` (`0600`) without logging or printing the secret.
   - Docker Compose automatically reads `.devcontainer/.env` and interpolates that exact `POSTGRES_PASSWORD` into **both** the `db` container (`POSTGRES_PASSWORD`) and the `app` container (`DATABASE_URL` pointing to `portfolio@db:5432/mohamad_portfolio_v2`). There is **no** hardcoded password and **no** `POSTGRES_HOST_AUTH_METHOD=trust`.
3. **Stop & Resume Persistence:** Stopping and resuming a Codespace preserves both `/workspace/.devcontainer/.env` and the PostgreSQL Docker named volume `portfolio_postgres_data`.
4. **Container Rebuild Persistence:** During a Dev Container rebuild, `/workspace` persists, `initializeCommand` sees the existing valid `POSTGRES_PASSWORD` in `.devcontainer/.env` and **preserves it without overwriting**, so `app` continues authenticating cleanly against the existing `portfolio_postgres_data` database volume. *(Note: if `.devcontainer/.env` is manually deleted while `portfolio_postgres_data` already exists, PostgreSQL retains its original initialized password and the volume would need recreating or the matching password restored.)*

### Runtime Application Secrets (Configured in GitHub Codespaces Secrets)
Set these runtime application variables under **GitHub Repository Settings -> Secrets and variables -> Codespaces** (or personal GitHub Codespaces user secrets):

| Variable Name | Required | Purpose |
|---|---|---|
| `ADMIN_USERNAME` | **Yes (for seed)** | Initial `SUPER_ADMIN` username consumed by `prisma/seed.js` |
| `ADMIN_EMAIL` | **Yes (for seed)** | Initial `SUPER_ADMIN` email consumed by `prisma/seed.js` |
| `ADMIN_PASSWORD` | **Yes (for seed)** | Strong initial `SUPER_ADMIN` password consumed by `prisma/seed.js` |
| `GEMINI_API_KEY` | Optional | Google Gemini Developer API key (leave unset/empty to run without live AI) |
| `GEMINI_MODEL` | Optional | Model identifier verified in Google AI Studio if AI is enabled |
| `AI_ASSISTANT_ENABLED` | Optional | `"true"` or `"false"` |

Inside the Codespace `/workspace`, `app` automatically receives `DATABASE_URL` (`db:5432`) and `TRUST_PROXY="true"` (safe because port `3000` is Private behind GitHub Codespaces' HTTPS proxy, and `isSameOriginRequest` pins forwarded hosts strictly to `CODESPACE_NAME`).

---

## 3. Creating the Codespace & Starting PostgreSQL

1. Open your **private** GitHub repository -> click **Code** -> **Codespaces** -> **Create codespace on master**.
2. `initializeCommand` generates `.devcontainer/.env` automatically on the host, then Dev Containers starts:
   - `app`: Node.js 24 Bookworm opened at **`/workspace`**.
   - `db`: `postgres:18-alpine` using generated password auth, persistent named volume `portfolio_postgres_data`, and **no published host ports** (`5432` stays internal to `portfolio_internal`).
3. `postCreateCommand` automatically executes:
   ```bash
   npm ci && npx prisma generate
   ```

---

## 4. Initialize Database, Admin Account & Portfolio Content (Codespaces Only)

Inside the Codespace terminal at `/workspace`:

1. **Install dependencies & generate Prisma Client** *(if not already completed by `postCreateCommand`)*:
   ```bash
   npm ci
   npx prisma generate
   ```
2. **Deploy migrations to the NEW Codespaces PostgreSQL database:**
   ```bash
   npx prisma migrate deploy
   ```
3. **Create the initial `SUPER_ADMIN` account and enable `fa` / `en` languages:**
   ```bash
   npx prisma db seed
   ```
4. **Import the sanitized portfolio content fixture (idempotent & safe to re-run):**
   ```bash
   node prisma/import-portfolio.js
   ```

---

## 5. Start Next.js & Access Privately on Mobile

1. Start the server bound to all interfaces:
   ```bash
   npm run dev -- --hostname 0.0.0.0
   ```
   *(Or for production verification inside Codespaces: `npm run build && npm run start -- --hostname 0.0.0.0`.)*
2. Open the **Ports** panel in VS Code / Codespaces and confirm port **`3000`** has **Visibility = `Private`** (configured by default in `.devcontainer/devcontainer.json`). **Never switch port 3000 to Public.**
3. Open the forwarded HTTPS URL (`https://<CODESPACE_NAME>-3000.app.github.dev`) on your mobile phone browser and sign in with your **same GitHub account**.

---

## 6. Stopping Codespaces & Media Persistence Notes

- **Stop when done:** Click **Stop codespace** as soon as you finish previewing so your free monthly core-hours/storage quota is conserved.
- **Stop/Resume persistence:** PostgreSQL data (`portfolio_postgres_data` volume), `.devcontainer/.env`, and uploaded project covers (`public/uploads/projects/`) persist across Codespace stop and resume.
- **Deletion warning:** Deleting a Codespace permanently destroys its Docker database volume, `.devcontainer/.env`, and any runtime files uploaded into `public/uploads/projects/` during that Codespace session unless backed up beforehand.
