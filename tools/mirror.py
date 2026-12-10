"""Download public frontend resources and convert page routes to static HTML."""
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urljoin, urlsplit, unquote, quote
from concurrent.futures import ThreadPoolExecutor
import re, json, time, subprocess
ROOT=Path(__file__).resolve().parents[1]/'dist'
BASE='https://www.adoromultimedia.com/'
seen=set(); errors=[]; pages=[]
blocked={'mail1.php','mail.php','enqmail.php','sendmail.php','result.php','thank.php'}
def localpath(url):
 p=unquote(urlsplit(url).path).lstrip('/') or 'index.php'
 if p.endswith('/'): p+='index.php'
 return p

def allowed(url):
 u=urlsplit(url)
 return u.hostname in ('www.adoromultimedia.com','adoromultimedia.com') and not any(x in u.path for x in ['/../','wp-admin']) and u.path.rsplit('/',1)[-1] not in blocked

def refs(data,url,kind):
 out=[]
 if kind=='html':
  out+=re.findall(r'''(?:src|href|poster|data-src|data-bg-img|data-background|action)\s*=\s*["']([^"']+)["']''',data,re.I)
 if kind in ('html','css'):
  out+=re.findall(r'''url\(\s*["']?([^)'"\s]+)''',data)
  out+=re.findall(r'''@import\s+["']([^"']+)''',data)
 if kind=='js':
  out+=re.findall(r'''["']([^"'\s]+\.(?:png|gif|jpe?g|webp|svg|woff2?|ttf|css|js)(?:\?[^"']*)?)["']''',data)
 for x in out:
  if x.startswith(('#','data:','javascript:','mailto:','tel:')): continue
  v=urljoin(url,x).split('#')[0].split('?')[0]
  if allowed(v): yield v

def fetch(url):
 try:
  result=subprocess.run(['curl','-f','-sS','-L','--max-time','60',quote(url,safe=':/?=&%')],capture_output=True,check=True)
  b=result.stdout; ct=''
  p=localpath(url); ext=Path(p).suffix.lower()
  kind='html' if ext=='.php' or 'text/html' in ct else ('css' if ext=='.css' else ('js' if ext=='.js' else 'asset'))
  if kind=='html' and ext!='.php': raise ValueError('Asset returned HTML')
  found=[]
  if kind!='asset':
   s=b.decode('utf-8',errors='replace'); found=list(refs(s,url,kind))
   if kind=='html':
    pages.append(p)
    # Remove analytics and tracking from the standalone copy.
    s=re.sub(r'<script\b[^>]*>.*?</script>',lambda m:'' if re.search(r'googletagmanager|gtag\(|fbq\(|fbevents',m.group(),re.I) else m.group(),s,flags=re.S|re.I)
    s=re.sub(r'<noscript>.*?</noscript>',lambda m:'' if re.search(r'facebook|googletagmanager',m.group()) else m.group(),s,flags=re.S|re.I)
    s=re.sub(r'(?i)(href|action)=(["\'])([^"\']+)\2',lambda m:rewrite_link(m,url),s)
    s=s.replace('http://www.youtube.com/embed/','https://www.youtube.com/embed/')
    s=s.replace('</body>','<script src="/clone.js"></script>\n</body>')
    if '/clone.js' not in s: s+='\n<script src="/clone.js"></script>'
   b=s.encode()
  target=ROOT/p; target.parent.mkdir(parents=True,exist_ok=True); target.write_bytes(b)
  return found
 except Exception as e:
  errors.append({'url':url,'error':str(e)}); return []

def rewrite_link(m,url):
 key,q,value=m.groups(); absolute=urljoin(url,value); u=urlsplit(absolute)
 if value.startswith(('#','mailto:','tel:','javascript:')): return m.group()
 if allowed(absolute) and (u.path.endswith('.php') or u.path in ('','/')):
  value='/'+localpath(absolute)+(('#'+u.fragment) if u.fragment else '')
 return key+'='+q+value+q

pending={BASE}
while pending:
 batch=sorted(pending-seen); pending=set()
 if not batch: break
 seen.update(batch)
 with ThreadPoolExecutor(max_workers=10) as pool:
  for result in pool.map(fetch,batch): pending.update(x for x in result if x not in seen)
 print('Downloaded',len(seen),'resources;',len(pending),'queued',flush=True)
 if len(seen)>1800: break
(ROOT.parent/'mirror-report.json').write_text(json.dumps({'pages':sorted(pages),'resources':len(seen),'errors':errors},indent=2))
print('Complete:',len(pages),'pages;',len(errors),'unavailable resources',flush=True)
