"""Check generated blog coverage, content, SEO, and local destinations."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import json
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1] / 'dist'
class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(); self.path = path; self.h1 = 0; self.canonicals = []; self.descriptions = []; self.cards = 0; self.ids = set()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'h1': self.h1 += 1
        if tag == 'article' and a.get('class') == 'blog-card': self.cards += 1
        if tag == 'link' and a.get('rel') == 'canonical': self.canonicals.append(a['href'])
        if tag == 'meta' and a.get('name') == 'description': self.descriptions.append(a.get('content'))
        if 'id' in a:
            assert a['id'] not in self.ids, (self.path, 'duplicate id', a['id'])
            self.ids.add(a['id'])
        ref = a.get('src') if tag in ('img', 'script') else a.get('href') if tag in ('a', 'link') else None
        if tag == 'img' and a.get('aria-hidden') != 'true': assert a.get('alt'), (self.path, 'missing image description')
        if ref and ref.startswith('/'):
            assert (ROOT / urlsplit(ref).path.lstrip('/')).is_file(), (self.path, ref)

files = sorted((ROOT / 'blog').glob('*.php'))
assert len(files) == 28, len(files)
urls = set(); descriptions = set(); headings = set()
for path in files:
    text = path.read_text(); page = Page(path); page.feed(text)
    assert page.h1 == 1 and len(page.canonicals) == len(page.descriptions) == 1, path
    expected = 'https://www.adoromultimedia.com/' + path.relative_to(ROOT).as_posix()
    assert page.canonicals == [expected], path
    assert page.descriptions[0] not in descriptions, path
    descriptions.add(page.descriptions[0]); urls.add('/' + path.relative_to(ROOT).as_posix())
    heading = re.search(r'<h1>(.*?)</h1>', text)[1]
    assert heading not in headings, path
    headings.add(heading)
    schema = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)[1])
    assert schema['@type'] == 'BlogPosting' and schema['url'] == expected, path
    content = re.search(r'<div class="blog-detail-content">(.*?)</div>', text, re.S)[1]
    assert content.count('<h2>') == 4, path
    assert len(re.sub('<[^>]+>', ' ', content).split()) >= 150, path
listing = Page(ROOT / 'blog.php'); listing.feed(listing.path.read_text())
assert listing.cards == 28, listing.cards
index_urls = [p['url'] for p in json.loads((ROOT / 'search-index.json').read_text())]
for url in urls: assert index_urls.count(url) == 1, url
for path in (ROOT / 'images/blog').glob('*.svg'): ET.parse(path)
print('PASS: 28 linked articles, unique SEO metadata, complete content, valid structured data, images, destinations, IDs, and search entries.')

# Generated photo coverage and responsive sources must agree with their real files.
manifest = ROOT.parent / 'tools/blog-images.json'
if manifest.exists():
    from PIL import Image
    images = json.loads(manifest.read_text())['images']
    assert len(images) == 28, 'Every article needs a generated photograph'
    assert len({item['slug'] for item in images}) == 28
    for item in images:
        for width in (480, 800, 1280):
            path = ROOT / 'images/blog/photos' / f"{item['slug']}-{width}.webp"
            with Image.open(path) as image:
                assert image.size == (width, width * 5 // 8), path
                assert image.format == 'WEBP', path
            assert path.stat().st_size < 400_000, (path, 'oversized image')
        for html_path in (ROOT / 'blog.php', ROOT / item['page'].lstrip('/')):
            text = html_path.read_text()
            photo = re.search(r'<img[^>]*src="/images/blog/photos/' + re.escape(item['slug']) + r'-800.webp"[^>]*>', text)
            assert photo, (html_path, item['slug'])
            assert 'srcset=' in photo[0] and 'sizes=' in photo[0]
            assert '.svg' not in photo[0]
            if html_path.name != 'blog.php':
                expected_image = 'https://www.adoromultimedia.com/images/blog/photos/' + item['slug'] + '-1280.webp'
                assert f'property="og:image" content="{expected_image}"' in text
                assert f'name="twitter:image" content="{expected_image}"' in text
    print('PASS: 28 topic photographs, 84 valid responsive WebP files, complete listing/article coverage, and image size limits.')
