/**
 * Compact launcher that opens the separate Adoro Voice Agent add-on.
 * Injected on mirrored pages alongside (not inside) the chat widget.
 */
(function () {
  "use strict";
  if (window.__ADORO_VOICE_LAUNCHER__) return;
  window.__ADORO_VOICE_LAUNCHER__ = true;

  // Don't show launcher on the agent page itself.
  if (/\/ai-voice-agent\/?$/i.test(location.pathname)) return;

  var root = document.createElement("div");
  root.id = "adoro-va-launcher-root";
  root.innerHTML =
    '<a class="adoro-va-launcher" href="/ai-voice-agent" aria-label="Open Adoro Voice Agent">' +
    '<span class="adoro-va-launcher-dot" aria-hidden="true"></span>' +
    '<span class="adoro-va-launcher-copy">' +
    '<strong>Voice Agent</strong>' +
    "<em>Google AI call</em>" +
    "</span></a>";
  document.body.appendChild(root);
})();
