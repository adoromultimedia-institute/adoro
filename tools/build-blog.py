"""Build the 25 additional static articles and their listing cards from authored data.
Run after editing blog-posts.json. Original articles are retained.
"""
from pathlib import Path
from html import escape
import json
import re

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
ORIGIN = 'https://www.adoromultimedia.com'
posts = json.loads((ROOT / 'tools/blog-posts.json').read_text())
base = (DIST / 'blog/build-a-graphic-design-portfolio.php').read_text()
header = re.search(r'<header id="header"[\s\S]*?</header>', base)[0]
footer = re.search(r'<footer id="footer"[\s\S]*?</footer>', base)[0]

def artwork(post, number):
    # Stable markers are replaced by the responsive photographs after generation.
    # Retain the original SVG files without rewriting customised artwork.
    return '/images/blog/' + post['slug'] + '.svg'


cards = []
entries = []
for i, post in enumerate(posts):
    title = escape(post['title'])
    description = escape(post['intro'], quote=True)
    url = '/blog/' + post['slug'] + '.php'
    image = artwork(post, i)
    schema = {
        '@context': 'https://schema.org', '@type': 'BlogPosting',
        'headline': post['title'], 'description': post['intro'],
        'url': ORIGIN + url, 'mainEntityOfPage': ORIGIN + url,
        'image': ORIGIN + image,
        'author': {'@type': 'Organization', 'name': 'Adoro Multimedia'},
        'publisher': {'@type': 'Organization', 'name': 'Adoro Multimedia'},
    }
    content = ''.join(f'<h2>{escape(s["heading"])}</h2>\n<p>{escape(s["text"])}</p>\n' for s in post['sections'])
    related_posts = [posts[(i + n) % len(posts)] for n in (1, 2)]
    related = ''.join(f'<li><a href="/blog/{p["slug"]}.php">{escape(p["title"])}</a></li>' for p in related_posts)
    main = f'''<main class="blog-detail">
  <div class="container">
    <nav class="blog-breadcrumbs" aria-label="Breadcrumb"><a href="/index.php">Home</a><span aria-hidden="true"> / </span><a href="/blog.php">Blog</a><span aria-hidden="true"> / </span><span>{escape(post['category'])}</span></nav>
    <article class="blog-detail-article">
      <header><span class="blog-category">{escape(post['category'])}</span><h1>{title}</h1><p class="blog-detail-intro">{escape(post['intro'])}</p><p class="blog-byline">By Adoro Multimedia</p></header>
      <img src="{image}" alt="{escape(post['category'], quote=True)} editorial illustration" width="800" height="500" fetchpriority="high" decoding="async">
      <div class="blog-detail-content">{content}<a class="btn btn-theme-colored" href="{post['course']}">Explore related courses</a></div>
    </article>
    <aside class="blog-related" aria-labelledby="related-title"><h2 id="related-title">Keep exploring</h2><ul>{related}</ul><a href="/blog.php">← Back to all blogs</a></aside>
  </div>
</main>'''
    page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} | Adoro Multimedia</title>
<meta name="description" content="{description}">
<link rel="canonical" href="{ORIGIN + url}">
<meta name="robots" content="index, follow">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Adoro Multimedia">
<meta property="og:title" content="{escape(post['title'], quote=True)}">
<meta property="og:description" content="{description}">
<meta property="og:url" content="{ORIGIN + url}">
<meta property="og:image" content="{ORIGIN + image}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="{escape(post['title'], quote=True)}">
<meta name="twitter:description" content="{description}">
<meta name="twitter:image" content="{ORIGIN + image}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="stylesheet" href="/css/bootstrap.min.css">
<link rel="stylesheet" href="/css/style-main.css">
<link rel="stylesheet" href="/css/shared-header.css">
<link rel="stylesheet" href="/css/shared-footer.css">
<link rel="stylesheet" href="/css/site-theme.css">
<script src="/shared-header.js" defer></script>
<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>
</head>
<body>
{header}
{main}
{footer}
</body>
</html>
'''
    (DIST / url.lstrip('/')).write_text(page)
    cards.append(f'''<article class="blog-card" aria-labelledby="{post['slug']}-title">
  <a href="{url}" aria-label="{escape(post['title'], quote=True)}"><img src="{image}" alt="{escape(post['category'], quote=True)} editorial illustration" width="800" height="500" loading="lazy" decoding="async"></a>
  <div class="blog-card-body">
    <span class="blog-category">{escape(post['category'])}</span>
    <h3 id="{post['slug']}-title"><a href="{url}">{title}</a></h3>
    <p>{escape(post['intro'])}</p>
    <a class="btn btn-theme-colored blog-read-more" href="{url}">Read article<span class="sr-only">: {title}</span></a>
  </div>
</article>''')
    entries.append({'url': url, 'title': post['title'], 'text': post['intro'] + ' ' + ' '.join(s['heading'] + ' ' + s['text'] for s in post['sections'])})

listing_path = DIST / 'blog.php'
listing = listing_path.read_text()
marker = '<!-- additional-blog-cards -->'
listing = re.sub(r'\s*<!-- additional-blog-cards -->[\s\S]*?<!-- /additional-blog-cards -->', '', listing)
insert_at = listing.index('    </div>\n  </section>\n</main>', listing.index('class="latest-blogs-grid"'))
listing = listing[:insert_at] + marker + '\n' + '\n'.join(cards) + '\n<!-- /additional-blog-cards -->\n' + listing[insert_at:]
listing_path.write_text(listing)
index_path = DIST / 'search-index.json'
index = json.loads(index_path.read_text())
new_urls = {p['url'] for p in entries}
index = [p for p in index if p['url'] not in new_urls] + entries
index_path.write_text(json.dumps(index, ensure_ascii=False))
print(f'Built {len(posts)} articles, listing cards, and search entries.')

# Keep installed photos when rebuilding authored article content.
if (ROOT / 'tools/blog-images.json').exists():
    from importlib.util import spec_from_file_location, module_from_spec
    spec = spec_from_file_location('blog_photos', ROOT / 'tools/apply-blog-photos.py')
    photos = module_from_spec(spec)
    spec.loader.exec_module(photos)
    photos.apply()
