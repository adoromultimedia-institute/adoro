from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
CHAT_MARKER = '/chatbot.js'
FLOAT_MARKER = '/contact-float.js'
VOICE_MARKER = '/voice-agent.js'
SNIPPET = '''
<link rel="stylesheet" href="/css/chatbot.css?v=4">
<link rel="stylesheet" href="/css/contact-float.css?v=1">
<link rel="stylesheet" href="/css/voice-agent.css?v=1">
<script>window.ADORO_CHAT_CONFIG={whatsappNumber:"919600488861"};window.ADORO_FLOAT_CONFIG={phoneNumber:"+919600488861",whatsappNumber:"919600488861"};</script>
<script src="/chatbot.js?v=3" defer></script>
<script src="/contact-float.js?v=1" defer></script>
<script src="/voice-agent.js?v=1" defer></script>
'''


def bump_versions(text: str) -> str:
    for old in ('/css/chatbot.css?v=1', '/css/chatbot.css?v=2', '/css/chatbot.css?v=3'):
        text = text.replace(old, '/css/chatbot.css?v=4')
    for old in ('/chatbot.js?v=1', '/chatbot.js?v=2'):
        text = text.replace(old, '/chatbot.js?v=3')
    text = text.replace('/css/contact-float.css?v=0', '/css/contact-float.css?v=1')
    text = text.replace('/contact-float.js?v=0', '/contact-float.js?v=1')
    text = text.replace('/css/voice-agent.css?v=0', '/css/voice-agent.css?v=1')
    text = text.replace('/voice-agent.js?v=0', '/voice-agent.js?v=1')
    text = re.sub(
        r'window\.ADORO_CHAT_CONFIG=\{[^}]*\}',
        'window.ADORO_CHAT_CONFIG={whatsappNumber:"919600488861"}',
        text,
        count=1,
    )
    return text


updated = 0
for path in sorted(DIST.glob('*.php')):
    text = path.read_text(encoding='utf-8')
    if CHAT_MARKER in text or FLOAT_MARKER in text or VOICE_MARKER in text:
        updated_text = bump_versions(text)
        injections = []
        if FLOAT_MARKER not in updated_text:
            injections.append(
                '<link rel="stylesheet" href="/css/contact-float.css?v=1">\n'
                '<script>window.ADORO_FLOAT_CONFIG={phoneNumber:"+919600488861",whatsappNumber:"919600488861"};</script>\n'
                '<script src="/contact-float.js?v=1" defer></script>\n'
            )
        if VOICE_MARKER not in updated_text:
            injections.append(
                '<link rel="stylesheet" href="/css/voice-agent.css?v=1">\n'
                '<script src="/voice-agent.js?v=1" defer></script>\n'
            )
        if injections:
            block = ''.join(injections)
            if '</body>' in updated_text:
                updated_text = updated_text.replace('</body>', block + '</body>', 1)
            else:
                updated_text += block
        if updated_text != text:
            path.write_text(updated_text, encoding='utf-8')
            updated += 1
        continue
    if '</body>' not in text:
        continue
    path.write_text(text.replace('</body>', SNIPPET + '</body>', 1), encoding='utf-8')
    updated += 1
print(f'Applied chatbot + contact float + voice agent assets to {updated} pages')
