"""Idempotently apply the shared responsive layer after mirroring/finalizing."""
from pathlib import Path
import re
root = Path(__file__).resolve().parents[1] / 'dist'
link = '<link rel="stylesheet" href="/css/layout-responsive.css">'
for path in root.rglob('*.php'):
    text = path.read_text()
    if '<head' not in text.lower():
        continue  # The legacy job endpoint is a response fragment, not a page.
    if '</head>' not in text.lower():
        text = re.sub(r'(?=<body\b)', '</head>\n', text, count=1, flags=re.I)
    text = text.replace('col-xs-14', 'col-xs-12').replace('col-xs-16', 'col-xs-6')
    if link not in text:
        text = re.sub(r'</head>', link + '\n</head>', text, count=1, flags=re.I)
    # Tables retain their column relationships without widening the page.
    text = re.sub(r'(?<!<div class="table-responsive">)(<table\b[^>]*>.*?</table>)',
                  r'<div class="table-responsive">\1</div>', text, flags=re.S | re.I)
    path.write_text(text)
