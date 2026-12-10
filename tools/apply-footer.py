"""Render the shared footer into every full page. Safe to repeat."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FOOTER = (ROOT / 'tools/templates/footer.html').read_text().strip()
CSS = '<link rel="stylesheet" href="/css/shared-footer.css">'


def div_end(text, start):
    """Find the end of a legacy wrapper, accounting for nested divs."""
    depth = 0
    for match in re.finditer(r'</?div\b[^>]*>', text[start:], re.I):
        depth += -1 if match.group().startswith('</') else 1
        if depth == 0:
            return start + match.end()
    raise ValueError('Unclosed footer wrapper')


count = 0
for path in sorted((ROOT / 'dist').rglob('*.php')):
    text = path.read_text()
    if not re.search(r'<head\b', text, re.I):
        continue
    footer = re.search(r'<footer\b[^>]*>.*?</footer>', text, re.S | re.I)
    if footer:
        # Retain the existing floating contact form outside the shared footer.
        old = footer.group()
        floating = re.search(r'<div\b[^>]*class=[\'"]form-parent[\'"][^>]*>', old)
        contact = ''
        if floating:
            contact = '\n' + old[floating.start():div_end(old, floating.start())]
        text = text[:footer.start()] + FOOTER + contact + text[footer.end():]
    else:
        legacy = re.search(r'<div class="footer">', text)
        if legacy:
            end = div_end(text, legacy.start())
            text = text[:legacy.start()] + FOOTER + text[end:]
        else:
            text, replaced = re.subn(r'</body>', lambda _: FOOTER + '\n</body>', text, count=1, flags=re.I)
            if replaced != 1:
                raise ValueError(f'Missing body closing tag: {path}')
    text = text.replace(CSS, '')
    text = re.sub(r'\s*</head>', '\n' + CSS + '\n</head>', text, count=1, flags=re.I)
    path.write_text(text)
    count += 1
print(f'Applied shared footer to {count} pages.')
