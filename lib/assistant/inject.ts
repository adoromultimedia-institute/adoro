const VOICE_LAUNCHER_ASSETS = `
<link rel="stylesheet" href="/ai-voice-agent/launcher.css?v=va3">
<script src="/ai-voice-agent/launcher.js?v=va3" defer></script>
`;

const SITE_FLOAT_ASSETS = `
<link rel="stylesheet" href="/ai-assistant/assistant.css?v=adoro12">
<link rel="stylesheet" href="/floating-contact/floating-contact.css?v=adoro12">
<link rel="stylesheet" href="/ai-voice-agent/launcher.css?v=va3">
<script src="/ai-assistant/assistant.js?v=adoro12" defer></script>
<script src="/floating-contact/floating-contact.js?v=adoro12" defer></script>
<script src="/ai-voice-agent/launcher.js?v=va3" defer></script>
`;

const CONTACT_ASSETS = `
<link rel="stylesheet" href="/floating-contact/floating-contact.css?v=adoro12">
<script src="/floating-contact/floating-contact.js?v=adoro12" defer></script>
`;

function appendBeforeBodyClose(html: string, assets: string): string {
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${assets}</body>`);
  }
  return `${html}${assets}`;
}

/** Inject AI chat widget, Voice Agent launcher, and floating contact. */
export function injectAssistant(html: string): string {
  const hasAi = html.includes("/ai-assistant/assistant.js");
  const hasContact = html.includes("/floating-contact/floating-contact.js");
  const hasVoiceLauncher = html.includes("/ai-voice-agent/launcher.js");

  let out = html;

  if (!hasAi && !hasContact) {
    out = appendBeforeBodyClose(out, SITE_FLOAT_ASSETS);
    return out;
  }

  if (!hasAi) {
    out = appendBeforeBodyClose(
      out,
      `
<link rel="stylesheet" href="/ai-assistant/assistant.css?v=adoro12">
<script src="/ai-assistant/assistant.js?v=adoro12" defer></script>
`,
    );
  }

  if (!hasContact) {
    out = appendBeforeBodyClose(out, CONTACT_ASSETS);
  }

  if (!hasVoiceLauncher) {
    out = appendBeforeBodyClose(out, VOICE_LAUNCHER_ASSETS);
  }

  return out;
}
