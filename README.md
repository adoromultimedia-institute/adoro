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

Every mirrored page loads an **Adoro AI** widget (bottom-right):

- Internal **RAG** over chunked Adoro knowledge (`/api/assistant`) — works with no API key (free forever)
- Optional **Gemini Flash** polish when `GEMINI_API_KEY` is set (see `.env.example`); fails soft back to RAG
- Multilingual UI + replies: **English / Tamil / Hindi / Malayalam / Telugu / Kannada**, plus **Auto** voice/text language detection (mic + TTS follow the detected language)
- Browser voice: branded intro MP3 + Web Speech TTS/STT with barge-in

```bash
cp .env.example .env.local
# paste your Google AI Studio key into GEMINI_API_KEY, then:
npm run dev
```

On Hostinger Node.js, add the same env vars in the website’s Environment variables panel and redeploy.

## Re-mirror from production

```bash
node scripts/mirror-site.mjs
```

This refreshes `_mirror/html/` and `public/` assets from `https://www.adoromultimedia.com`.
