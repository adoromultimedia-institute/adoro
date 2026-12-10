"""Load the project typography last, including after repeatable theme updates."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1] / 'dist'
LINK = '<link rel="stylesheet" href="/css/site-theme.css">'
count = 0
for path in ROOT.rglob('*.php'):
    text = path.read_text()
    if not re.search(r'<head\b', text, re.I):
        continue
    text = re.sub(r'<link\b[^>]*href=[\"\x27]/css/site-theme\.css[\"\x27][^>]*>\s*', '', text, flags=re.I)
    if not re.search(r'</head>', text, re.I):
        text = re.sub(r'(?=<body\b)', '</head>\n', text, count=1, flags=re.I)
    text = re.sub(r'</head>', LINK + '\n</head>', text, count=1, flags=re.I)
    path.write_text(text)
    count += 1
print(f'Applied shared typography to {count} pages.')
