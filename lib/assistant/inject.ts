const SITE_FLOAT_ASSETS = `
<link rel="stylesheet" href="/ai-assistant/assistant.css?v=adoro12">
<link rel="stylesheet" href="/floating-contact/floating-contact.css?v=adoro12">
<script src="/ai-assistant/assistant.js?v=adoro12" defer></script>
<script src="/floating-contact/floating-contact.js?v=adoro12" defer></script>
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

/** Inject AI widget + WhatsApp/Call floating contact into mirrored HTML pages. */
export function injectAssistant(html: string): string {
  const hasAi = html.includes("/ai-assistant/assistant.js");
  const hasContact = html.includes("/floating-contact/floating-contact.js");

  if (hasAi && hasContact) return html;
  if (hasAi && !hasContact) return appendBeforeBodyClose(html, CONTACT_ASSETS);
  if (!hasAi && hasContact) {
    return appendBeforeBodyClose(
      html,
      `
<link rel="stylesheet" href="/ai-assistant/assistant.css?v=adoro12">
<script src="/ai-assistant/assistant.js?v=adoro12" defer></script>
`,
    );
  }

  return appendBeforeBodyClose(html, SITE_FLOAT_ASSETS);
}
