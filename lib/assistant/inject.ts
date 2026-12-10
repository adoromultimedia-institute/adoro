const ASSISTANT_ASSETS = `
<link rel="stylesheet" href="/ai-assistant/assistant.css">
<script src="/ai-assistant/assistant.js" defer></script>
`;

/** Inject free internal AI voice + chat widget into mirrored HTML pages. */
export function injectAssistant(html: string): string {
  if (html.includes("/ai-assistant/assistant.js")) return html;

  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `${ASSISTANT_ASSETS}</body>`);
  }

  return `${html}${ASSISTANT_ASSETS}`;
}
