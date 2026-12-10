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

## Adoro AI (chat + voice)

Every mirrored page loads a free, internal **Adoro AI** widget (bottom-right):

- Internal **RAG** over chunked Adoro knowledge (`/api/assistant`) — no paid AI API
- **Adoro AI** voice agent: branded intro MP3 + female Web Speech TTS/STT with barge-in
- Responsive floating widget on mobile and desktop — free forever for this clone

## Re-mirror from production

```bash
node scripts/mirror-site.mjs
```

This refreshes `_mirror/html/` and `public/` assets from `https://www.adoromultimedia.com`.
