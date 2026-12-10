"""Install generated blog photographs and wire responsive sizes into all pages.
The image manifest stores the final prompts and saved source paths for provenance.
"""
from pathlib import Path
from html import escape
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
MANIFEST = ROOT / 'tools/blog-images.json'

def image_tag(item, hero=False):
    slug = item['slug']
    src = f'/images/blog/photos/{slug}-800.webp'
    srcset = ', '.join(f'/images/blog/photos/{slug}-{width}.webp {width}w' for width in (480, 800, 1280))
    sizes = ('(max-width: 767px) calc(100vw - 72px), (max-width: 991px) 660px, 832px' if hero else
             '(max-width: 767px) calc(100vw - 30px), (max-width: 991px) 345px, (max-width: 1199px) 455px, 362px')
    loading = 'fetchpriority="high"' if hero else 'loading="lazy"'
    return f'<img src="{src}" srcset="{srcset}" sizes="{sizes}" alt="{escape(item["alt"], quote=True)}" width="1280" height="800" {loading} decoding="async">'

def apply():
    images = json.loads(MANIFEST.read_text())['images']
    target = DIST / 'images/blog/photos'
    target.mkdir(exist_ok=True)
    for item in images:
        source = Path(item['source'])
        for width in (480, 800, 1280):
            dest = target / f'{item["slug"]}-{width}.webp'
            if not dest.exists():
                subprocess.run(['cwebp', '-quiet', '-q', '82', '-resize', str(width), str(width * 5 // 8), str(source), '-o', str(dest)], check=True)
    listing_path = DIST / 'blog.php'
    listing = listing_path.read_text()
    for item in images:
        slug = item['slug']
        # Existing vector sources and previously installed photos are both recognised.
        pattern = r'<img\b(?=[^>]*src="/images/blog/(?:' + re.escape(slug) + r'\.svg|photos/' + re.escape(slug) + r'-\d+\.webp)")[^>]*>'
        listing, count = re.subn(pattern, lambda m: image_tag(item), listing)
        assert count == 1, (slug, 'expected one listing image', count)
        page_path = DIST / item['page'].lstrip('/')
        page = page_path.read_text()
        page, count = re.subn(pattern, lambda m: image_tag(item, hero=True), page)
        assert count == 1, (slug, 'expected one article image', count)
        old = 'https://www.adoromultimedia.com/images/blog/' + slug + '.svg'
        new = 'https://www.adoromultimedia.com/images/blog/photos/' + slug + '-1280.webp'
        page = page.replace(old, new)
        page = page.replace('name="twitter:card" content="summary"', 'name="twitter:card" content="summary_large_image"')
        if 'property="og:image:width"' not in page:
            page = page.replace('</head>', '<meta property="og:image:width" content="1280">\n<meta property="og:image:height" content="800">\n<meta property="og:image:type" content="image/webp">\n</head>')
        page_path.write_text(page)
    listing_path.write_text(listing)
    print(f'Applied {len(images)} photographs with 3 responsive WebP sizes each.')

if __name__ == '__main__':
    apply()
