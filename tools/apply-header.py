"""Apply the shared, build-time header to every full HTML page. Safe to repeat."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
HEADER = (ROOT / 'tools/templates/header.html').read_text().strip()
# Bust stale production/CDN copies of the shared header after layout fixes.
ASSET_VERSION = '20261205-1'
CSS = f'<link rel="stylesheet" href="/css/shared-header.css?v={ASSET_VERSION}">'
JS = f'<script src="/shared-header.js?v={ASSET_VERSION}" defer></script>'
count = 0
for path in sorted((ROOT / 'dist').rglob('*.php')):
    text = path.read_text()
    if not re.search(r'<head\b', text, re.I):
        continue
    # College templates have a separate utility bar above their old header.
    text = re.sub(r'<div class="py-2 bg-light">.*?(?=<header\b)', '', text, count=1, flags=re.S)
    text, replaced = re.subn(r'<header\b[^>]*>.*?</header>', lambda _: HEADER, text, count=1, flags=re.S | re.I)
    if replaced != 1:
        raise ValueError(f'Expected a header in {path}')
    # Remove prior copies (including their whole line) so re-applying the
    # template does not leave blank whitespace-only lines in every page.
    text = re.sub(r'^[ \t]*<link rel="stylesheet" href="/css/shared-header\.css(?:\?[^"\s]*)?">[ \t]*\r?\n?', '', text, flags=re.M)
    text = re.sub(r'^[ \t]*<script src="/shared-header\.js(?:\?[^"\s]*)?" defer></script>[ \t]*\r?\n?', '', text, flags=re.M)
    text = re.sub(r'(?m)^[ \t]+$', '', text)
    if not re.search(r'</head>', text, re.I):
        text = re.sub(r'(?=<body\b)', '</head>\n', text, count=1, flags=re.I)
    text = re.sub(r'\s*</head>', '\n' + CSS + '\n' + JS + '\n</head>', text, count=1, flags=re.I)
    path.write_text(text)
    count += 1
print(f'Applied shared header to {count} pages.')
