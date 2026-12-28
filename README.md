# Mesum Raza Hemani — Portfolio

Modern personal portfolio for **Mesum Raza Hemani** — Data Science & AI Thought Leader, founder of Karachi.AI.

- **Live:** https://mesum-portfolio.mhemani.workers.dev
- **Hosting:** Cloudflare Workers (static assets) + a small Worker API for the contact form, backed by Cloudflare D1.
- **Framework:** [Astro](https://astro.build) (static output, zero client framework).
- **CMS:** [Pages CMS](https://app.pagescms.org) — a hosted, WYSIWYG, Git-based CMS. Every save commits to this repo and Cloudflare redeploys automatically.
- **Source of truth for copy:** [`capabilities.md`](./capabilities.md) — positioning, capability map, initiatives, projects, recognition, rules. Update this first, then mirror in content/CMS.

---

## Editing the website (no code)

1. Go to **https://app.pagescms.org** and sign in with GitHub (account `MesumRaza`).
2. Open the **mesum-portfolio** project (install the Pages CMS GitHub App on the repo the first time; accept the invite if it asks).
3. Edit using the visual editor:
   - **Site settings** — hero text, stats strip, about facts, section headings, social links, contact copy.
   - **About — full statement** — rich-text editor for the long bio.
   - **Expertise cards / Initiatives / Projects / Recognition / Writing** — add, reorder (the *Display order* number), edit or delete items. Images are uploaded straight into the Media library (`public/media`).
4. Press **Save**. Pages CMS commits to `main` → GitHub Actions builds and deploys to Cloudflare (about 1–2 minutes).

The menu is deliberately fixed (About, Expertise, Initiatives, Projects, Recognition, Writing, Contact) and every card links to an external URL you control in the CMS.

> Contact section shows **no phone number and no email address** — only the contact form and profile links. Form submissions are stored in the D1 table `messages` (see below).

---

## Project structure

```
mesum-portfolio/
├─ capabilities.md          # Portfolio & capabilities brief (source of truth for content)
├─ .pages.yml               # Pages CMS configuration (what is editable)
├─ astro.config.mjs
├─ wrangler.jsonc           # Cloudflare Worker + assets + D1 binding
├─ schema.sql               # D1 table for contact messages
├─ worker/index.js          # POST /api/contact (validation, honeypot, rate limit, D1 insert)
├─ public/
│  ├─ media/                # Images used by the site (also the CMS media library)
│  ├─ favicon.svg, robots.txt, _headers
├─ src/
│  ├─ content/              # Editable content (Markdown + site.json)
│  │  ├─ settings/site.json
│  │  ├─ about/index.md
│  │  ├─ expertise/*.md
│  │  ├─ initiatives/*.md
│  │  ├─ projects/*.md
│  │  ├─ recognition/*.md
│  │  └─ writing/*.md
│  ├─ lib/content.js        # Reads the Markdown collections at build time
│  ├─ layouts/Base.astro    # Head, fonts, SEO, JSON-LD
│  ├─ components/Icon.astro
│  ├─ pages/index.astro     # The single-page portfolio
│  ├─ pages/404.astro
│  └─ styles/global.css     # Design tokens + all styles
└─ .github/workflows/deploy.yml
```

## Local development

```powershell
npm install
npm run dev        # http://localhost:4321 (the contact API is not running in dev)
npm run build      # static output in dist/
npm run deploy     # build + wrangler deploy
```

To test the Worker + API locally: `npx wrangler dev` (uses the D1 binding; contact posts go to a local D1 copy unless `--remote`).

## Contact form messages

Submissions land in Cloudflare D1 (`mesum-portfolio-messages`, table `messages`).

```powershell
# latest 20 messages
npx wrangler d1 execute mesum-portfolio-messages --remote --command "SELECT id, created_at, name, email, message FROM messages ORDER BY id DESC LIMIT 20"
```

**Optional email notification:** set a [Resend](https://resend.com) API key and a destination address as Worker secrets — every new message is then also emailed to you:

```powershell
"re_xxx" | npx wrangler secret put RESEND_API_KEY
"you@example.com" | npx wrangler secret put NOTIFY_EMAIL
```

## Deployment

- **Automatic (one-time setup, pick one):**
  - **GitHub Actions:** add repo secrets `CLOUDFLARE_API_TOKEN` (scoped token with *Workers Scripts: Edit* + *D1: Edit*) and `CLOUDFLARE_ACCOUNT_ID` (`164c2b1c0ccc7068aefad04366768c19`) under *Settings → Secrets and variables → Actions*. Until they exist, the workflow skips cleanly (green, no deploy).
  - **or Cloudflare Workers Builds:** Cloudflare dashboard → Workers & Pages → `mesum-portfolio` → Settings → Builds → connect `MesumRaza/mesum-portfolio`, build command `npm run build`, deploy command `npx wrangler deploy`. No tokens needed; every push (including Pages CMS saves) deploys.
- **Manual:** `npm run deploy` from this folder with a logged-in Wrangler.
- **Resources:** Worker `mesum-portfolio`, D1 `mesum-portfolio-messages` (`3711e05c-eb3f-402d-8019-91a57ec3f7eb`), assets served from `./dist`.

## Content rules (from capabilities.md)

- No cell number, no email address anywhere in the contact section.
- Never invent metrics, employers, clients or testimonials — use the verified proof points in `capabilities.md`.
- Contact copy: the form posts to `/api/contact`; social links live in Site settings → `socials`.
