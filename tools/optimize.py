"""Repeatable SEO and asset hygiene for the static site (Python standard library)."""
from pathlib import Path
from html import escape, unescape
from html.parser import HTMLParser
import json
import re

ROOT = Path(__file__).resolve().parents[1] / 'dist'
ORIGIN = 'https://www.adoromultimedia.com'
NAMES = dict(index='Multimedia Courses in Coimbatore', home='Multimedia Training', about='About Adoro Multimedia', about1='World Multimedia Association', about2='Indian Multimedia Association', ado='Adoro Multimedia College', adocourse='College Degree Courses', adocerti='College Certificate Verification', adogallery='College Gallery', course='Multimedia Courses', gd='Graphic Design Course', uiux='UI and UX Design Course', webdesign='Web Design Course', webgraphics='Web and Graphic Design Course', fullstack='Full Stack Development Course', mme='Master in Multimedia Engineering', viscom='Visual Communication', gallery='Student Gallery', contact='Contact Adoro Multimedia', contact1='College Contact and Locations', enquiry='Course Enquiry', placement='Student Placements', recruit='Recruitment', blog='Multimedia Articles', boardMembers='Board Members', reward='Awards and Recognition', certificate='Certificate Verification', onlineverification='Student Verification', terms='Terms and Conditions', search='Search Courses and Pages', result='Student Results', unavailable='Page Unavailable')
NAMES['3danimi'] = '3D Animation Course'
COLLEGE = dict(index='Adoro Multimedia College', about='About the College', contact='Contact the College', courses='College Courses', admissions='College Admissions', login='Student Login', register='Student Registration', **{'course-single':'College Course Details','news-single':'College News'})
# Only rename assets whose subject is identified by existing page content.
ASSETS = {'logo.png':('adoro-multimedia-logo.png','Adoro Multimedia'), 'logos.png':('adoro-multimedia-footer-logo.png','Adoro Multimedia'), 'gdesign.jpg':('graphic-design-course.jpg','Graphic design course'), 'uiux.jpg':('ui-ux-design-course.jpg','UI and UX design course'), 'web-design.jpg':('web-design-course.jpg','Web design course'), 'Fullstack.png':('full-stack-development.png','Full stack development'), 'Fullstack.jpg':('full-stack-development.jpg','Full stack development'), 'Adoro2.webp':('visual-effects-training.webp','Visual effects training'), 'Adoro-1.webp':('animation-training.webp','Animation training'), 'Adoro-3.webp':('interior-design-training.webp','Interior design training'), 'Adoro-4.webp':('video-editing-training.webp','Video editing training')}
SOCIAL = {'fbk.png':'Facebook','insta.png':'Instagram','pin.png':'Pinterest','tele.png':'Telegram','tweet.png':'X (Twitter)','ytd.png':'YouTube','Brahmaa.png':'Brahmaa Fine Arts'}
PRIVATE = {'search','result','unavailable','onlineverification','certificate','adocerti','login','register','course-single','news-single'}

class Tag(HTMLParser):
    def handle_starttag(self, tag, attrs): self.attrs = dict(attrs)

def attrs(tag):
    parser = Tag(); parser.feed(tag); return parser.attrs

def put(tag, key, value):
    pattern = r'\s' + re.escape(key) + r'\s*=\s*(?:"[^"]*"|\x27[^\x27]*\x27|[^\s>]+)'
    tag = re.sub(pattern, '', tag, flags=re.I)
    return re.sub(r'\s*/?>$', lambda m: ' '+key+'="'+escape(str(value), quote=True)+'"'+m[0], tag)

for old, (new, _) in ASSETS.items():
    source = ROOT / 'images' / old
    if source.exists(): source.rename(source.with_name(new))
for path in ROOT.rglob('*'):
    if path.suffix not in {'.php','.css','.js','.json'}: continue
    text = path.read_text()
    for old, (new, _) in ASSETS.items(): text = text.replace('images/'+old, 'images/'+new)
    path.write_text(text)

entries, urls = [], []
for path in sorted(ROOT.rglob('*.php')):
    text = path.read_text()
    if '<head' not in text.lower(): continue
    college = path.parent.name == 'adorocollege'
    if college:
        text = text.replace('images/adoro-multimedia-logo.png', 'images/logo.png')
    name = (COLLEGE if college else NAMES)[path.stem]
    title = name if name.startswith('Adoro Multimedia') else name+' | Adoro Multimedia'
    description = f'Explore {name.lower()} at Adoro Multimedia. Find course information, institute details and contact options to plan your next step.'
    url = ORIGIN + ('/' if path.name == 'index.php' and not college else '/'+path.relative_to(ROOT).as_posix())
    text = re.sub(r'<!-- site-seo -->[\s\S]*?<!-- /site-seo -->\s*', '', text)
    text = re.sub(r'<title>.*?</title>', '<title>'+escape(title)+'</title>', text, flags=re.S|re.I)
    text = re.sub(r'<meta\b[^>]*(?:name=["\x27](?:description|keywords|author|robots|twitter:[^"\x27]+)["\x27]|property=["\x27]og:[^"\x27]+["\x27])[^>]*>','',text,flags=re.I)
    text = re.sub(r'<link\b[^>]*rel=["\x27]canonical["\x27][^>]*>','',text,flags=re.I)
    meta = {'description':description,'robots':'noindex, follow' if path.stem in PRIVATE else 'index, follow','twitter:card':'summary','twitter:title':title,'twitter:description':description}
    tags = [f'<meta name="{k}" content="{escape(v, quote=True)}">' for k,v in meta.items()]
    tags += [f'<link rel="canonical" href="{url}">']
    tags += [f'<meta property="og:{k}" content="{escape(v, quote=True)}">' for k,v in {'type':'website','site_name':'Adoro Multimedia','title':title,'description':description,'url':url,'image':ORIGIN+'/images/adoro-multimedia-logo.png','image:alt':'Adoro Multimedia'}.items()]
    text = re.sub(r'\s*</head>', lambda m: '\n<!-- site-seo -->\n'+'\n'.join(tags)+'\n<!-- /site-seo -->\n</head>', text, count=1)
    # Ignore commented-out legacy markup when updating active elements.
    count = [0]
    def image(match):
        tag = match[0]
        if tag.startswith('<!--'): return tag
        data = attrs(tag); src = data.get('src',''); basename = src.rsplit('/',1)[-1]
        local = ROOT / src.lstrip('/') if src.startswith('/') else path.parent / src
        if src and not src.startswith(('http:', 'https:', '//', 'data:')) and not local.is_file():
            return '<span class="image-unavailable">Image unavailable</span>'
        alt = next((label for new,label in ASSETS.values() if new == basename), SOCIAL.get(basename))
        if alt is not None: tag = put(tag,'alt',alt)
        elif 'alt' not in data: tag = put(tag,'alt','') # Do not invent descriptions for unidentified photos.
        tag = put(tag,'decoding','async')
        if count[0] > 0 and 'loading' not in data: tag = put(tag,'loading','lazy')
        count[0] += 1
        return tag
    text = re.sub(r'<!--[\s\S]*?-->|<img\b[^>]*>', image, text, flags=re.I)
    text = re.sub(r'\sdata-bg-img="https?://placehold\.it/[^"]*"','',text)
    text = re.sub(r'^[ \t]+$', '', text, flags=re.M)
    text = re.sub(r'^[ \t]*(?=.*(?:<img|image-unavailable))', lambda m: m[0].expandtabs(4), text, flags=re.M)
    text = re.sub(r'(?<=>)[ \t]+$', '', text, flags=re.M)
    path.write_text(text)
    if path.stem not in PRIVATE:
        urls.append(url)
        body = re.sub(r'<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?</\1>', ' ', text, flags=re.I)
        body = re.sub(r'<[^>]+>', ' ', body)
        entries.append({'url':'/'+path.relative_to(ROOT).as_posix(),'title':title,'text':' '.join(unescape(body).split())})
(ROOT/'search-index.json').write_text(json.dumps(entries,ensure_ascii=False))
(ROOT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join('<url><loc>'+escape(url)+'</loc></url>\n' for url in urls)+'</urlset>\n')
(ROOT/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+ORIGIN+'/sitemap.xml\n')
print(f'Optimized {len(entries)} searchable pages; generated sitemap and robots.txt.')
