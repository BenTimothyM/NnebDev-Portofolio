![NnebDev Portofolio banner](/banner.svg)

# Nneb.dev | Ben Timothy Portofolio V2

> A fast, minimalist, self-hosted personal portfolio and CMS built with **React 18**, **Vite**, **Tailwind CSS**, and **Supabase**.

Built by **[Ben Timothy](https://github.com/BenTimothyM)** · [GitHub](https://github.com/BenTimothyM) · [Portfolio](https://nneb.is-a.dev/)

---

## Overview

**NnebDev Portofolio V2** is a full-stack personal portfolio platform designed to eliminate manual code edits and redeployments. It pairs a clean, responsive public showcase (`/`) with a protected sidebar-driven Admin Dashboard (`/admin/*`) backed by Supabase PostgreSQL, Auth, Storage, and Edge Functions.

All profile content, social links, education, experience, skills, projects (including programming languages and live demo toggles), certificates, contact provider settings, backup inbox messages, and visitor analytics are managed live from the browser.

---

## What's New in V2

Compared to the original static HTML/CSS/JS template, V2 introduces:

- **Self-hosted Admin CMS (`/admin/*`)** — Full CRUD dashboard with persistent sidebar layout, protected by Supabase Auth (single-owner, public signups disabled).
- **Supabase Backend & Edge Function** — 11 normalized PostgreSQL tables with strict Row Level Security (RLS), `portfolio-assets` Storage bucket (`avatars/`, `cv/`, `certificates/`), and a `submit-contact` Edge Function that keeps external API keys (`contact_settings.access_key`) strictly server-side.
- **Visitor Traffic Analytics** — Silent session-based `page_views` logger on `/` with daily/weekly/monthly Recharts bar charts distinguishing raw page views from unique visitors.
- **Project Programming Languages** — Manage comma-separated programming languages per project in `/admin/projects`, displayed as monospace badges on cards and indexed in client-side search.
- **Show More / Show Less Projects** — Displays 4 projects initially with a `Show More (N)` toggle and a `Show Less` button that appears only when expanded.
- **Adaptive Theme Favicon** — SVG logo **N** automatically switches between light (white background, dark mark) and dark (dark background, white mark) to match both OS preferences and manual theme toggles.
- **Ambient Glow & Glassmorphism** — Subtle fixed warm radial glow orbs behind translucent `.card` and Sonner toast surfaces (`color-mix` + `backdrop-filter: blur(12px)`), compatible with both light and dark modes.
- **Motion & UX Polish** — Lenis smooth scrolling (public `/` only, disabled in `/admin/*`), GSAP ScrollTrigger word-by-word heading reveals, Framer Motion category pill transitions & certificate lightbox, flat skeleton shimmers, and client-side WebP image compression (`< 500KB`).
- **Dual-Mode CV Download** — Switch seamlessly between uploading a PDF (`<= 5MB`) to Supabase Storage or linking an external CV URL.
- **Security Hardening** — Protocol validation (`http://` / `https://` only), honeypot anti-spam field, Edge Function email cooldown rate limiting, strict MIME/size upload checks, and security headers in `vercel.json` (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).

### Latest Update — Monochrome Visual & UI Refresh (v2.1.0)

- **Pure Monochrome Palette** — Standardized Light and Dark modes on a neutral black, white, and grayscale palette across CSS variables, status badges, Sonner toasts, lightbox/drawer overlays, and Recharts analytics.
- **Dot Grid & Monochrome Ambient Glow** — Added a fixed `24px × 24px` radial dot grid background (`background-attachment: fixed`) for smooth Lenis scrolling, paired with multi-stop monochrome ambient glow orbs (`body::before` and `body::after`).
- **Unified Glassmorphism Header & Footer** — Applied the translucent `.header-glass` treatment (`backdrop-filter: blur(14px)`) consistently to the sticky public header, mobile navigation drawer, login header (`/login`), admin header, and `FooterCredit`, with a lighter dark-mode tint.
- **Seamless Theme Toggle** — Updated the Dark/Light mode toggle to a circular, borderless button that integrates cleanly into the header.
- **Elevated Card Surfaces** — Added subtle layered box shadows to `.card` containers in both Light and Dark modes while keeping action buttons flat.
- **Mobile Hero Alignment** — Centered the profile avatar, hero copy, CTA buttons, and social links on mobile screens (`Portfolio` and `HeroSkeleton`), preserving the two-column desktop layout.

---

## Features

### Public Portfolio (`/`)
| Feature | Description |
| :--- | :--- |
| **Dark / Light Mode** | Persistent theme toggle (`localStorage.theme`) with system-preference default and adaptive SVG favicon. |
| **Hero & Profile** | Dynamic role, name, headline, bio, avatar (stacks above text on mobile), CTA button, dual-mode CV download, and Lucide social links. |
| **Experience & Education** | Structured timelines loaded dynamically with card-matched skeleton shimmers. |
| **Tech Stack & Skills** | Automatically grouped into **Programming Languages**, **Frameworks**, and **Tools**. |
| **Projects Showcase** | Dynamic category filter pills, instant client-side search (title, description, category, languages), programming language badges, `show_demo` visibility gate, and `Show More` / `Show Less`. |
| **Certificates Lightbox** | Responsive 70–80% viewport Framer Motion modal with backdrop blur, closing via `X`, backdrop click, or `Esc` (pauses/resumes Lenis scroll). |
| **Contact Form** | Client-side validation, hidden honeypot field, and secure server-side forwarding + backup save via the `submit-contact` Edge Function. |
| **Auto Traffic Logger** | Silently logs anonymous `page_views` on `/` with `sessionStorage`-based unique visitor tracking. |

### Admin Dashboard (`/admin/*`)
| Route | Module | Core Functions |
| :--- | :--- | :--- |
| `/admin` | Overview | Total Page Views, Unique Visitors, content counts, and Recharts traffic chart (daily/weekly/monthly). |
| `/admin/profile` | Hero & Profile | Edit profile fields, upload compressed avatar, manage dual-mode CV (PDF upload / external link), and CRUD social links with a tree-shaken Lucide icon picker. |
| `/admin/education` | Education | Full CRUD for academic history. |
| `/admin/experience` | Experience | Full CRUD for work/organization history. |
| `/admin/skills` | Skills | Tabbed CRUD for `language`, `framework`, and `tool`. |
| `/admin/projects` | Projects & Categories | Add/delete categories (`ON DELETE SET NULL`), CRUD projects, manage programming languages, and toggle `show_demo`. |
| `/admin/certificates` | Certificates | CRUD certificates & achievements with client-side WebP compression and Storage cleanup on replace/delete. |
| `/admin/contact` | Contact & Inbox | Read/mark-read/delete backup messages with external delivery status badges, and configure provider credentials. |

---

## Tech Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router v6, TanStack Query
- **Animation & UI:** Framer Motion, GSAP + ScrollTrigger, Lenis, Lucide React, Recharts, Sonner
- **Optimization:** `browser-image-compression`, flat skeleton shimmers, manual Rollup vendor chunking
- **Backend:** Supabase (PostgreSQL, Auth, Storage, Edge Functions)
- **Hosting:** Vercel (`vercel.json` SPA rewrites & HTTP security headers)

---

## Quickstart

### 1. Clone & Install

```bash
git clone https://github.com/BenTimothyM/<repository-name>.git
cd <repository-name>
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your Supabase public credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

> **Security:** Never add `SUPABASE_SERVICE_ROLE_KEY` or contact form access keys to `.env`.

### 3. Set Up Supabase

1. Run `supabase/migrations/001_init.sql` in the **Supabase SQL Editor**.
   *(If upgrading an existing database that ran an older `001_init.sql`, also run `supabase/migrations/002_project_languages.sql`.)*
2. Deploy the Edge Function: `supabase/functions/submit-contact`.
3. In **Authentication → Providers → Email**, disable **Enable Signups**, then create your single admin user manually.

### 4. Run Locally

```bash
npm run dev
```

Verify utility checks and production build:

```bash
npm run check:utils
npm run build
```

---

## Deployment (Vercel)

1. Push the repository to GitHub (`.env` is already ignored).
2. Import the repository in [Vercel](https://vercel.com) (`Framework Preset: Vite`, `Build Command: npm run build`, `Output Directory: dist`).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Environment Variables**.
4. Deploy. `vercel.json` handles SPA route refreshes (`/login`, `/admin/*`) and security headers automatically.

---

## Project Structure

```text
├── public/
│   ├── favicon.svg              # OS-adaptive SVG logo (N)
│   ├── favicon-light.svg        # Light-mode SVG favicon
│   ├── favicon-dark.svg         # Dark-mode SVG favicon
│   └── theme-init.js            # Pre-paint theme & favicon sync
├── scripts/
│   └── verify-utils.mjs         # Assert-based utility self-checks
├── src/
│   ├── components/              # Lightbox, RevealHeading, SafeImage, Skeletons, ThemeToggle, FooterCredit
│   ├── hooks/                   # useAuth, useTheme, usePortfolioData
│   ├── layouts/AdminLayout.jsx  # Sidebar dashboard layout (no Lenis)
│   ├── lib/                     # supabase, utils, iconMap, upload
│   └── pages/
│       ├── Portfolio.jsx        # Public portfolio (/)
│       ├── Login.jsx            # Admin login (/login)
│       ├── NotFound.jsx         # 404 fallback
│       └── admin/               # Overview & CMS CRUD pages
├── supabase/
│   ├── functions/submit-contact/
│   └── migrations/              # 001_init.sql & 002_project_languages.sql
└── vercel.json                  # SPA rewrites & security headers
```

---

## Contributing

Contributions, bug reports, and feature requests are welcome:

```bash
# 1. Fork this repository
# 2. Create your feature branch
git checkout -b feature/your-idea

# 3. Commit your changes
git commit -m "Add your idea"

# 4. Push to the branch
git push origin feature/your-idea

# 5. Open a Pull Request
```

---

## About

Designed, developed, and maintained by **[Ben Timothy](https://github.com/BenTimothyM)**.
