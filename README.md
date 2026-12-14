# Sketch shaper website

The public site at [sketchshaper.com](https://www.sketchshaper.com): a library of SketchUp models, textures and plugins, with the catalog, model pages, search (text and photo), blog, pricing and the SketchUp extension page.

Built with Next.js 16 (App Router), React 19 and Tailwind CSS 3. All content comes from the Sketch shaper API in the `nighthawk-server-mysql_version` repo; admins edit it in `NightHawk_Admin_Dashboard-main`.

## Run it locally

Needs Node 22 or newer.

```bash
npm install
# create .env.local with the settings listed below
npm run dev   # http://localhost:3000
```

For a local API, the addresses are `http://localhost:5000/api` and `http://localhost:5000/api/uploads/` for images. To browse live data without running the API, use `https://api.sketchshaper.com/api` and `https://api.sketchshaper.com/api/uploads/` instead.

## Settings

| Variable | Required | What it does |
| --- | --- | --- |
| `NEXT_PUBLIC_BACKEND_BASE_URL` | yes | The API address the browser calls |
| `NEXT_PUBLIC_BACKEND_BASE_URL_FOR_IMAGE` | yes | Where uploaded images are served from |
| `API_URL_INTERNAL` | no | The API address for server-side requests; falls back to `NEXT_PUBLIC_BACKEND_BASE_URL` |
| `REVALIDATION_SECRET` | in production | Lets the API refresh cached pages after an admin edit; must equal the API's `REVALIDATION_SECRET` |
| `NEXT_PUBLIC_ENABLE_ADSENSE` | no | `true` loads real ads outside production |
| `NEXT_PUBLIC_ADBLOCK_WALL` | no | `off` turns the ad-block wall off |
| `NEXT_PUBLIC_USE_PERMANENT_REDIRECT` | no | `true` fixes old model URLs with a 308 instead of a 307 |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 3000 |
| `npm run build` | Production build. The API must be reachable: a failed request fails the build instead of caching an error page |
| `npm start` | Serves the production build |
| `npm test` | Runs every `src/**/*.test.mjs` with Node's built-in test runner |
| `npm run lint` | ESLint |

## Where things are

```text
src/
├── app/           Routes: catalog pages, model pages, blog, pricing, API routes, sitemap, robots
├── components/
│   ├── AssetDetails/   Model page: viewer, download card, access modal, related models
│   ├── Catalog/        Catalog page: CatalogLayout and its toolbar, sidebar, grid and pagination
│   ├── Home/           Homepage sections
│   └── Shared/         Navbar and search popup, footer, ads, AccessBadge, CollapsibleHtml
├── contexts/      AuthContext (the signed-in member)
├── hooks/         useHydrated, useInfiniteScroll
└── utils/         Plain logic (URLs, SEO, caching, pagination, membership) with its tests
```

[AGENTS.md](AGENTS.md) has the rules for URLs, caching, SEO and code style. Read it before changing routing or data fetching.

## Deploying

Production runs `npm run build` and `npm start` under pm2 (app `frontend`). When a change needs a new API feature, deploy the API first, then this site.
