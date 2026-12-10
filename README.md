# Adoro Multimedia (local clone)

Exact local clone of [adoromultimedia.com](https://adoromultimedia.com/) as a Next.js app.

## What’s included

- Mirrored HTML for every sitemap page under `_mirror/html/`
- Photos, videos, CSS, JS, fonts, and icons under `public/` with the **same folder hierarchy** as production (`/images/...`, `/css/...`, `/js/...`, `/assets/...`, `/icons/...`)
- Catch-all App Router handler that serves those pages at the original paths (`/`, `/about.php`, `/course.php`, `/blog/...`, etc.)

## Develop

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Re-mirror from production

```bash
node scripts/mirror-site.mjs
```

This refreshes `_mirror/html/` and `public/` assets from `https://www.adoromultimedia.com`.
