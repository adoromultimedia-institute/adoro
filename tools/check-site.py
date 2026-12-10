"""Validate SEO metadata and local image/script/stylesheet references."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json
import xml.etree.ElementTree as ET
ROOT = Path(__file__).resolve().parents[1] / 'dist'
errors = []
class Check(HTMLParser):
    def __init__(self, path):
        super().__init__(); self.path=path; self.titles=0; self.description=0; self.canonical=0
    def handle_starttag(self, tag, items):
        a=dict(items)
        if tag=='title': self.titles+=1
        if tag=='meta' and a.get('name')=='description': self.description+=1
        if tag=='link' and a.get('rel')=='canonical': self.canonical+=1
        if tag=='img' and 'alt' not in a: errors.append(f'{self.path}: missing alt')
        ref=a.get('src') if tag in ('img','script','source') else a.get('href') if tag=='link' and a.get('rel')=='stylesheet' else None
        if not ref or urlsplit(ref).scheme or ref.startswith('//'): return
        target=unquote(urlsplit(ref).path)
        local=ROOT/target.lstrip('/') if target.startswith('/') else self.path.parent/target
        if not local.is_file(): errors.append(f'{self.path}: missing {ref}')
count=0
for path in ROOT.rglob('*.php'):
    text=path.read_text()
    if '<head' not in text.lower(): continue
    parser=Check(path);parser.feed(text);count+=1
    if (parser.titles,parser.description,parser.canonical)!=(1,1,1): errors.append(f'{path}: duplicate or missing SEO tags')
ET.parse(ROOT/'sitemap.xml')
for entry in json.loads((ROOT/'search-index.json').read_text()):
    if not (ROOT/entry['url'].lstrip('/')).is_file(): errors.append('Invalid search URL: '+entry['url'])
if errors:
    print('\n'.join(errors));raise SystemExit(1)
print(f'PASS: {count} pages; SEO metadata, image alt attributes, local assets, sitemap and search routes.')
