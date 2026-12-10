# Adoro Multimedia — static clone

A static copy of the public Adoro Multimedia website, preserving its original page markup, styles, JavaScript, branding, photographs, hero video, galleries, and responsive layouts. PHP page routes are converted to `.html` files. No frontend framework or build step is used.

## Run

With Node.js installed:

```sh
npm start
```

Open http://localhost:3000. No dependency installation is needed. The deployable website is in `dist/`; serve that folder with any static web server. Use a server rather than opening files directly, because internal routes start at the site root.

## Local AI chat

The shared chat widget supports browser-local Hugging Face inference through
Transformers.js. It loads `onnx-community/Qwen2.5-0.5B-Instruct` on first use,
using WebGPU where available and WASM/CPU otherwise. The model is downloaded
from Hugging Face and cached by the browser; the first response can therefore
take longer and mobile devices may be slower. If the browser model cannot run,
the widget falls back to the local Ollama API exposed by `npm run chat`.

The widget also captures enquiries locally through `/api/leads` and can hand
the visitor off to WhatsApp. Set `whatsappNumber` in the injected
`ADORO_CHAT_CONFIG` before publishing.

## Scope

The public pages and available assets are mirrored from https://www.adoromultimedia.com/. Original jQuery and frontend plugins remain included to preserve the original interactions. Tracking scripts are removed. External social links, map and YouTube embeds still require an internet connection.

Email delivery, recruitment uploads, and certificate database lookup require a backend. Forms validate inputs and explain that data has not been submitted. They do not contact the original site's PHP endpoints or simulate a successful submission. Certificate records are not included.

`mirror-report.json` records original resources that could not be downloaded. Browser-based visual comparison was unavailable in this session.

## Responsive layout

All 42 full HTML pages load `dist/css/layout-responsive.css` after the theme
styles. This shared layer provides fluid full-width containers, adaptive gutters,
mobile header stacking, wrapping desktop navigation, touch-sized form controls,
scrollable tables, viewport-sized video covers, and constrained enquiry dialogs.
The main menu keeps its existing 900px mobile breakpoint; header details stack
below 992px and content spacing adjusts below 768px. College pages use the same
fluid containers and shared navigation as the institute pages.

After re-mirroring or running `tools/finalize.py`, run
`python3 tools/apply-responsive.py` to restore the stylesheet links and markup
fixes. This command is safe to repeat.

For visual QA, check 320, 375, 768, 1024, 1440, 1920 and 2560px widths, including
mobile navigation, enquiry dialogs, forms, tables, galleries, and landscape
orientation. Browser-based QA of this update could not run in the restricted
environment; local server binding and headless browser startup were blocked.

## Optimization and validation

Run `npm run optimize` after regenerating mirrored pages, then `npm run check`.
The optimizer keeps page titles, descriptions, canonical URLs, social metadata,
image labels, the local search index, `sitemap.xml`, and `robots.txt` consistent.
Canonical URLs use `https://www.adoromultimedia.com`; change `ORIGIN` in
`tools/optimize.py` before deploying to a different domain. Utility, verification,
and unfinished template detail pages are excluded from the sitemap and marked
`noindex`.

Known brand/course assets have descriptive filenames. Unidentified photographs
are not assigned invented subjects or people’s names. Missing source photographs
are displayed as “Image unavailable”; replace these notices with real supplied
assets when available. The original mirror/finalize tools are import utilities;
run the optimization command last to update their legacy asset references.

Shared responsive rules address grid clearfix interference, intrinsic sizing,
header wrapping, small-screen typography, modal sizing and wide-screen spacing.
The home video pauses while the document is hidden or reduced motion is enabled.
Vendor plugins remain intact to avoid breaking legacy interactions.

Validation covers all 42 full pages, local image/script/stylesheet references,
alt-attribute presence, metadata uniqueness, XML and search routes. The optimizer
is repeatable without changing its output. Browser/device validation remains
necessary: this environment rejected local server startup with `listen EPERM`.
Backend-dependent forms and certificate lookup still require backend services.

## Shared header

All 42 full pages use the header in `tools/templates/header.html`, styled by
`dist/css/shared-header.css`. Edit the template and run `npm run header` to apply
changes everywhere, including the college and utility pages. Run this command
after re-importing pages as well; `npm run optimize` includes it automatically.
The header is rendered in the HTML, so navigation remains available without
JavaScript. `dist/shared-header.js` adds the mobile menu toggle and current-page
indicator. The About dropdown supports keyboard controls and Escape to close.

## Shared footer

All 42 full pages use `tools/templates/footer.html` and
`dist/css/shared-footer.css`. After editing the template, run `npm run footer`
to update the institute, college and utility pages together. The optimizer also
applies the footer after regeneration. Opening hours match the shared header;
contact links support calling and email. Existing floating contact forms remain
outside the shared footer. The layout uses four columns on wide screens, two
on tablets and one on small phones.

## Logo and app icons

The supplied logo is stored at `dist/images/adoro-logo.png`. Run
`npm run branding` after replacing it to regenerate responsive logo sizes,
favicons, the Apple touch icon, Android app icons and `site.webmanifest`, and
apply the icon metadata to all pages. Pillow is required for image resizing.
`npm run optimize` also runs this step. Header and footer templates use responsive
logo images without cropping. The manifest supplies app branding; it does not
add offline support.

### Shared typography and colors

All 42 pages load `dist/css/site-theme.css` last. It uses locally hosted Open
Sans (Adoro Sans), a fluid 16–18px body scale, fluid heading sizes, and shared
navy, red, and text color tokens. Forms keep a minimum 16px text size on mobile.
Icon fonts and slider positioning remain managed by their original styles.
Edit the `:root` tokens to update both institute and college pages together.
Run `npm run typography` after adding pages or regenerating header/footer styles;
`npm run optimize` applies this step automatically.

### Blog articles

The Blog listing links to 28 complete static article pages under `dist/blog/`.
The 25 additional articles are authored in `tools/blog-posts.json`. After editing
that content, run `npm run blog` to regenerate their pages, listing cards, and search entries while preserving the installed
photographs. The original three article pages are retained.
Every article has a descriptive URL, canonical URL, description, sharing metadata,
and BlogPosting structured data. Run `npm run check:blog` to check all 28 articles.

### Generated blog photographs

All 28 blog cards and article heroes use topic-specific, AI-generated editorial
photographs. Final assets live in `dist/images/blog/photos/` in 480, 800 and 1280px
WebP versions. HTML uses `srcset`/`sizes`; cards load lazily and article heroes
receive loading priority. Alt text describes each scene.

`tools/blog-images.json` records the complete prompt set, original generation
paths and page mapping. Run `python3 tools/apply-blog-photos.py` to restore photo
references after markup changes. Existing WebP files are reused; producing a
missing size requires its original generated source and the `cwebp` CLI.
`npm run blog` preserves the installed photos when rebuilding article content.
