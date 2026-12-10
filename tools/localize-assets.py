from pathlib import Path
import re, subprocess, hashlib
root=Path(__file__).resolve().parents[1]/'dist'
def get(url):
 return subprocess.check_output(['curl','-f','-sS','-L','--max-time','30',url])
folder=root/'assets/external';folder.mkdir(parents=True,exist_ok=True)
# Retain the source typography while making its font files local.
for page in list(root.rglob('*.css'))+list(root.rglob('*.php')):
 s=page.read_text(errors='replace')
 for url in set(re.findall(r'https?://fonts.googleapis.com/[^\s"\'<>);]+',s)):
  try:
   css=get(url).decode()
   for font in set(re.findall(r'https://fonts.gstatic.com/[^\s)\'";]+',css)):
    name=hashlib.sha256(font.encode()).hexdigest()[:16]+'.'+font.split('.')[-1]
    (folder/name).write_bytes(get(font));css=css.replace(font,'/assets/external/'+name)
   name='fonts-'+hashlib.sha256(url.encode()).hexdigest()[:10]+'.css'
   (folder/name).write_text(css);s=s.replace(url,'/assets/external/'+name)
  except Exception as e: print('Font unavailable:',e)
 page.write_text(s)
url='https://3.bp.blogspot.com/-gvfHlb6JnY4/VPnwlkELmhI/AAAAAAAAKDU/9lgOeCd279E/s1600/contact-button.png'
try:
 (folder/'contact-button.png').write_bytes(get(url))
 for css in root.rglob('*.css'):
  css.write_text(css.read_text().replace(url,'/assets/external/contact-button.png'))
except Exception as e: print('Contact graphic unavailable:',e)
print('External assets localized')
