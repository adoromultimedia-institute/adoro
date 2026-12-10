"""Generate logo sizes and app icons, and apply common branding metadata."""
from pathlib import Path
from PIL import Image, ImageOps
import json
import re

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
source = Image.open(DIST / 'images/adoro-logo.png').convert('RGB')
icons = DIST / 'icons'
icons.mkdir(exist_ok=True)
for width in (240, 480):
    source.resize((width, round(width * source.height / source.width)), Image.Resampling.LANCZOS).save(DIST / f'images/adoro-logo-{width}.png', optimize=True)
for size in (16, 32, 180, 192, 512):
    image = Image.new('RGB', (size, size), 'white')
    fitted = ImageOps.contain(source, (round(size * .8), round(size * .8)), Image.Resampling.LANCZOS)
    image.paste(fitted, ((size - fitted.width)//2, (size - fitted.height)//2))
    image.save(icons / f'adoro-{size}.png', optimize=True)
Image.open(icons / 'adoro-512.png').save(DIST / 'favicon.ico', sizes=[(16,16), (32,32), (48,48)])
manifest = {
    'name': 'Adoro Multimedia', 'short_name': 'Adoro', 'id': '/',
    'start_url': '/', 'scope': '/', 'display': 'standalone',
    'background_color': '#ffffff', 'theme_color': '#202c45',
    'icons': [{'src': f'/icons/adoro-{s}.png', 'sizes': f'{s}x{s}', 'type': 'image/png', 'purpose': 'any'} for s in (192, 512)]
}
(DIST / 'site.webmanifest').write_text(json.dumps(manifest, indent=2)+'\n')
tags = '''<!-- Adoro brand icons -->
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/adoro-32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/icons/adoro-16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/icons/adoro-180.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#202c45">
<!-- /Adoro brand icons -->'''
count = 0
for path in DIST.rglob('*.php'):
    text = path.read_text()
    if not re.search(r'<head\b', text, re.I):
        continue
    text = re.sub(r'\s*<!-- Adoro brand icons -->.*?<!-- /Adoro brand icons -->', '', text, flags=re.S)
    text = re.sub(r'<link\b[^>]*\brel=[\'"](?:shortcut icon|icon|apple-touch-icon(?:-precomposed)?|manifest)[\'"][^>]*>\s*', '', text, flags=re.I)
    text = re.sub(r'<meta\b[^>]*\bname=[\'"]theme-color[\'"][^>]*>\s*', '', text, flags=re.I)
    # Share previews use the same supplied brand image.
    text = re.sub(r'(<meta\b[^>]*(?:property|name)=[\'"](?:og:image|twitter:image)[\'"][^>]*content=)[\'"][^\'"]*[\'"]', r'\1"https://www.adoromultimedia.com/images/adoro-logo.png"', text, flags=re.I)
    text = text.replace('</head>', tags+'\n</head>', 1)
    path.write_text(text)
    count += 1
print(f'Applied logo and app icon metadata to {count} pages.')
