from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import re,json
root=Path(__file__).resolve().parents[1]/'dist'
# Keep gallery lightboxes pointed at the actual available thumbnail/full image.
for p in root.rglob('*.php'):
 s=p.read_text()
 s=re.sub(r'(<a\b[^>]*href=["\'])(images/gallery/\d+\.jpg)(["\'][^>]*>\s*<img\b[^>]*src=["\'])([^"\']+)',lambda m:m[1]+(m[4] if not (p.parent/m[2]).exists() else m[2])+m[3]+m[4],s,flags=re.I)
 s=re.sub(r'images/apple-touch-icon(?:-\d+x\d+)?\.png','images/logo.png',s)
 s=s.replace('src="js/index.js"','src="/clone.js"').replace('href="thank.php"','href="#"').replace('href="result.php"','href="/result.php"').replace('href="single.php"','href="/unavailable.php"')
 s=re.sub(r'<script src="/clone.js"></script>\s*(?=<script src="/clone.js"></script>)','',s)
 p.write_text(s)
style='''<link rel="stylesheet" href="/css/bootstrap.min.css"><link rel="stylesheet" href="/css/style-main.css"><link rel="stylesheet" href="/css/colors/theme-skin-color-set-1.css"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#fafafa}main{max-width:1000px;margin:60px auto;padding:30px}header{background:white;padding:20px;border-bottom:4px solid #e51c23}header img{max-width:210px}a{color:#b71c1c}.result{padding:20px;background:white;margin:15px 0;border-bottom:1px solid #ddd}</style>'''
header='''<header><div class="container"><a href="/index.php"><img src="/images/logo.png" alt="Adoro Institute of Multimedia"></a><nav class="pull-right"><a href="/index.php">Home</a> &nbsp; <a href="/course.php">Courses</a> &nbsp; <a href="/contact.php">Contact</a></nav></div></header>'''
def page(title,body):return '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>'+title+' | Adoro Multimedia</title>'+style+'</head><body>'+header+'<main>'+body+'</main></body></html>'
(root/'unavailable.php').write_text(page('Page unavailable','<h1>Page unavailable</h1><p>This linked page was not available on the original website when this static copy was made.</p><a href="/index.php">Return to home →</a>'))
(root/'result.php').write_text(page('Results','<h1>Student results</h1><p>Student records require the institute’s server and are not included in this static copy.</p><a href="https://www.adoromultimedia.com/">Visit the official website →</a>'))
class Text(HTMLParser):
 def __init__(self):super().__init__();self.skip=0;self.parts=[]
 def handle_starttag(self,t,a):
  if t in ('script','style'):self.skip+=1
 def handle_endtag(self,t):
  if t in ('script','style'):self.skip=max(0,self.skip-1)
 def handle_data(self,s):
  if not self.skip:self.parts.append(s.strip())
entries=[]
for p in root.glob('*.php'):
 if p.stem in ('unavailable','result','search'):continue
 s=p.read_text(); parser=Text();parser.feed(s)
 title=re.search(r'<title>(.*?)</title>',s,re.S|re.I)
 entries.append({'url':'/'+p.name,'title':p.stem.replace('about1','World Multimedia Association').replace('about2','Indian Multimedia Association').replace('3danimi','3D Animation').replace('gd','Graphic Design').replace('mme','Multimedia').replace('webdesign','Web Design').replace('uiux','UI / UX Design').title(),'text':' '.join(parser.parts)})
(root/'search-index.json').write_text(json.dumps(entries))
(root/'search.php').write_text(page('Search','''<h1>Search our website</h1><form action="/search.php"><label for="q">Search courses and pages</label><div class="input-group"><input id="q" name="q" class="form-control" required><span class="input-group-btn"><button class="btn btn-danger">Search</button></span></div></form><p id="status" role="status"></p><div id="results"></div><script src="/search.js"></script>'''))
print('Finalized',len(set(p.name for p in root.glob('*.php'))),'main pages')
