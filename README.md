# Planora

**Architectural 2D-to-3D Floor Plan Visualizer**

Planora transforms 2D architectural floor plans (JPG/PNG) into photorealistic, orthographic top-down 3D renders. Visitors can explore an interactive **Courtyard Villa** showcase immediately with zero sign-in, or authenticate with their own Puter account to upload plans, generate 3D renders, compare before/after alignment, persist projects privately, and export PNGs.

- **Live Demo:** https://planora-lemon.vercel.app
- **Repository:** https://github.com/mhd-lasin/planora

---

## Before & After Showcase

| Source 2D Floor Plan | Rendered 3D Orthographic View |
| :---: | :---: |
| ![Courtyard Villa 2D Floor Plan](./public/demos/courtyard-villa-2d.jpg) | ![Courtyard Villa 3D Render](./public/demos/courtyard-villa-3d.jpg) |

*Included as an interactive zero-login demo inside the app — click **Watch Demo** or open **Courtyard Villa** under **Projects** to scrub the live Before & After slider and test PNG export.*

---

## Key Features

- **Zero-Login Interactive Demo:** Pre-rendered **Courtyard Villa** showcase (`lib/demos.ts`) lets recruiters and visitors experience the full Visualizer, comparison slider, and PNG export without creating an account or spending AI credits.
- **2D-to-3D AI Rendering:** Uses Puter's AI image-to-image pipeline (`gemini-3.1-flash-image` with fallback to `gemini-2.5-flash-image`) driven by a strict geometry-locking architectural prompt (`PLANORA_RENDER_PROMPT` in `lib/constants.ts`).
- **Puter User-Pays Auth & Privacy:** Users sign in with their own Puter account (`@heyputer/puter.js`). Each user's uploads, renders, and AI credits stay isolated to their own account — no shared API keys or credit billing on the host.
- **Drag-and-Drop Upload with Real File Validation:**
  - Accepts JPG/PNG up to `10 MB` (shared constants in `lib/constants.ts`).
  - Validates actual **PNG/JPEG magic bytes** from the file header instead of trusting extensions or MIME types.
  - Aborts pending `FileReader` reads and clears timers on unmount or sign-out.
  - Accessible file input with `aria-labelledby`, `aria-describedby`, and `aria-live="polite"` feedback.
  - Direct **Sign in with Puter** button inside the dropzone when signed out.
- **Puter Image Hosting:**
  - Creates/reuses a per-user `*.puter.site` subdomain stored in Puter KV (`planora_hosting_config`) with in-flight deduplication to avoid duplicate subdomain creation.
  - Decodes both Base64 and percent-encoded binary data URLs safely.
  - Verifies exact HTTPS hostname matching before skipping re-upload.
  - Writes directly with `{ createMissingParents: true, overwrite: true }` for safe repeated uploads.
- **Persistent Project History & Management:**
  - Custom Puter Worker backend stores, lists, retrieves, and deletes project records in the signed-in user's private Puter KV store (`planora_project_<id>`).
  - Delete button on user-owned project cards (hidden on built-in `Demo` cards).
- **Interactive Before & After Comparison:** Powered by `react-compare-slider` for pixel-level inspection of wall, door, and room alignment.
- **Studio-Ready PNG Export:** Downloads rendered images reliably (converting cross-origin hosted URLs to a `Blob` object URL so browsers trigger a real file download instead of opening a tab).
- **Error Resilience & Developer Test Mode:** Displays actionable error banners with **Retry / Try Again** and a **View Interactive Demo** fallback if a user hits a balance or generation error. Supports `VITE_PUTER_TEST_MODE=true` locally for 0-credit development.
- **Editorial Design System:** Custom **Cool Alabaster & Deep Teal** theme built with Tailwind CSS v4 tokens, `Newsreader` display serif, `Inter` body sans, and `JetBrains Mono` metadata labels.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + React Router (Framework Mode, SSR) |
| Language | TypeScript (strict mode) |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 (`@theme` tokens + `@layer components`) |
| Auth, Storage, Hosting, AI | Puter (`@heyputer/puter.js`) + Puter Workers |
| AI Models | Gemini (`gemini-3.1-flash-image` / `gemini-2.5-flash-image`) |
| UI Libraries | `lucide-react`, `react-compare-slider` |
| Deployment | Vercel (frontend) + Puter Workers (backend API) |

---

## Architecture

```mermaid
flowchart LR
    U["Browser (React Router App)"]
    A["Puter Auth"]
    H["Puter Hosting (*.puter.site)"]
    AI["Puter AI (txt2img / Gemini)"]
    W["Puter Worker (planora.js)"]
    KV["User's Puter KV Store"]
    D["Static Demo Assets (public/demos)"]

    U -->|Sign in / Sign out| A
    U -->|Upload source & rendered images| H
    U -->|Generate 3D render| AI
    U -->|Save / List / Get / Delete| W
    W --> KV
    U -->|Zero-login showcase| D
```

### Puter Worker API Endpoints (`lib/puter.worker.js`)

All endpoints require a valid authenticated `user.puter` session (`401` otherwise).

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/projects/save` | Saves or updates a project record under `planora_project_<id>`. |
| `GET` | `/api/projects/list` | Lists all projects in the user's KV store matching `planora_project_`. |
| `GET` | `/api/projects/get?id=<id>` | Fetches a single project by ID (`404` if missing). |
| `DELETE` / `POST` | `/api/projects/delete` | Deletes a project by query param `?id=<id>` or JSON body `{ id }`. |

---

## Project Structure

```text
planora/
├── app/
│   ├── routes/
│   │   ├── home.tsx              # Landing page, hero, Upload shell, Projects, Features, Workflow, FAQ, Footer
│   │   └── visualizer.$id.tsx    # 3D render workspace, generation lifecycle, Before/After slider, Export
│   ├── app.css                   # Tailwind v4 @theme tokens & component styles
│   ├── root.tsx                  # Document layout, Google Fonts, Puter Auth Outlet context
│   ├── routes.ts                 # Route configuration (/ and /visualizer/:id)
│   └── type.d.ts                 # Global TypeScript types (AuthState, DesignItem, Hosting, etc.)
├── components/
│   ├── ui/
│   │   └── Button.tsx            # Reusable BEM-style button component
│   ├── Navbar.tsx                # Fixed navigation bar with Puter auth actions
│   └── Upload.tsx                # Drag-and-drop uploader with byte validation & progress UI
├── lib/
│   ├── ai.action.ts              # fetchAsDataUrl & generate3DView (Puter AI + fallback)
│   ├── constants.ts              # Upload limits, timing constants, env flags, PLANORA_RENDER_PROMPT
│   ├── demos.ts                  # Built-in zero-login Courtyard Villa demo config
│   ├── puter.actions.ts          # Auth helpers + Worker CRUD (create, list, get, delete)
│   ├── puter.hosting.ts          # Hosting subdomain provisioning & image upload helpers
│   ├── puter.worker.js           # Deployable Puter Worker source (copy into puter.com)
│   └── utils.ts                  # URL hostname checks, byte-level data URL decoder, blob helpers
├── public/
│   └── demos/
│       ├── courtyard-villa-2d.jpg
│       └── courtyard-villa-3d.jpg
├── .vscode/
│   └── settings.json             # Ignores Tailwind v4 @theme/@apply lint warnings in VS Code
├── package.json
├── react-router.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started Locally

### Prerequisites

- Node.js 20+ and npm
- A free [Puter](https://puter.com) account (for testing uploads and deploying your own worker)

### 1. Install dependencies

```bash
npm install
```

### 2. Deploy the Puter Worker

1. Open [puter.com](https://puter.com) and create a new Worker file (e.g., `planora.js`).
2. Copy the contents of [`lib/puter.worker.js`](./lib/puter.worker.js) into it, adding `/// <reference types="@heyputer/worker-types" />` at the top if desired.
3. Save and deploy the worker, then copy its public URL.

### 3. Configure environment variables

Create `.env.local` in the project root (already gitignored):

```env
VITE_PUTER_WORKER_URL=https://your-worker-url.puter.work
# Optional: set to true locally to return Puter sample images using 0 credits
VITE_PUTER_TEST_MODE=false
```

### 4. Run the development server

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite + React Router dev server with HMR. |
| `npm run typecheck` | Runs `react-router typegen && tsc` to generate route types and verify TypeScript. |
| `npm run build` | Builds client and server bundles for production. |
| `npm run start` | Serves the built production app from `./build/server/index.js`. |

---

## Deployment (Vercel)

1. Push the repository to GitHub.
2. Import the repository at [vercel.com/new](https://vercel.com/new) (Vercel auto-detects React Router).
3. Add the environment variable in Vercel Project Settings:
   - `VITE_PUTER_WORKER_URL` = your deployed Puter Worker URL.
   - Leave `VITE_PUTER_TEST_MODE` unset (or `false`) so production runs live 3D generation.
4. Click **Deploy**.

> **Note:** Both `.env` and `.env.local` are excluded by `.gitignore`. Production environment variables must be configured in the Vercel dashboard.

---

## Known Notes & Future Improvements

- **Share button:** Currently a UI placeholder in the Visualizer header; public sharing links can be wired to Puter permissions/routes in a future update.
- **Per-user credit usage:** Under Puter's User-Pays model, each visitor uses their own monthly free Puter credit allowance. If a user runs out of credits, the Visualizer error banner offers a direct link back to the interactive **Courtyard Villa** demo.
- **More demo showcases:** Append additional 2D/3D pairs in `public/demos/` and register them in `lib/demos.ts` to expand the zero-login gallery.
- **Browser extension hydration warning:** Extensions like Guidde may inject attributes onto `<html>` (e.g., `data-guidde-record-mount`), causing harmless dev-only React hydration warnings.

---

## Author

Built by **Muhammed Lasin** — [@mhd-lasin](https://github.com/mhd-lasin)
