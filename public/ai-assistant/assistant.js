(function () {
  "use strict";

  if (window.__ADORO_AI_LOADED__) return;
  window.__ADORO_AI_LOADED__ = true;

  var API = "/api/assistant";
  var history = [];
  var open = false;
  var busy = false;
  var voiceOn = true;
  var listening = false;
  var recognition = null;

  var SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === "text") node.textContent = attrs[key];
        else if (key === "html") node.innerHTML = attrs[key];
        else node.setAttribute(key, attrs[key]);
      });
    }
    return node;
  }

  function iconMic() {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V7a3 3 0 1 0-6 0v4a3 3 0 0 0 3 3Z" stroke="currentColor" stroke-width="1.8"/><path d="M19 11a7 7 0 0 1-14 0M12 18v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  }

  function iconSend() {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h12M13 6l7 6-7 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function iconSpeaker() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10v4h3l5 4V6L7 10H4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M16.5 8.5a5 5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  }

  function iconClose() {
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  }

  var root = el("div", null, { id: "adoro-ai-root", role: "region", "aria-label": "Adoro AI assistant" });
  var launcher = el("button", "adoro-ai-launcher", {
    type: "button",
    "aria-expanded": "false",
    "aria-controls": "adoro-ai-panel",
  });
  launcher.innerHTML =
    '<span class="adoro-ai-launcher__orb">AI</span><span class="adoro-ai-launcher__label">Adoro AI<span class="adoro-ai-launcher__sub">Chat &amp; Voice · Free</span></span>';

  var panel = el("div", "adoro-ai-panel", {
    id: "adoro-ai-panel",
    role: "dialog",
    "aria-label": "Adoro AI chat",
    hidden: "hidden",
  });

  var header = el("div", "adoro-ai-header");
  header.innerHTML =
    '<div class="adoro-ai-header__identity"><div class="adoro-ai-header__mark">AI</div><div class="adoro-ai-header__text"><strong>Adoro AI</strong><span>Free internal voice &amp; chat guide</span></div></div>';

  var headerActions = el("div", "adoro-ai-header__actions");
  var voiceToggle = el("button", "adoro-ai-icon-btn", {
    type: "button",
    title: "Toggle spoken replies",
    "aria-label": "Toggle spoken replies",
    "aria-pressed": "true",
  });
  voiceToggle.innerHTML = iconSpeaker();
  var closeBtn = el("button", "adoro-ai-icon-btn", {
    type: "button",
    title: "Close",
    "aria-label": "Close assistant",
  });
  closeBtn.innerHTML = iconClose();
  headerActions.appendChild(voiceToggle);
  headerActions.appendChild(closeBtn);
  header.appendChild(headerActions);

  var messages = el("div", "adoro-ai-messages", { "aria-live": "polite" });
  var suggestions = el("div", "adoro-ai-suggestions");
  var status = el("div", "adoro-ai-status");
  var composer = el("form", "adoro-ai-composer");
  var micBtn = el("button", "adoro-ai-mic", {
    type: "button",
    title: "Talk to Adoro AI",
    "aria-label": "Start voice input",
    "aria-pressed": "false",
  });
  micBtn.innerHTML = iconMic();
  var input = el("textarea", null, {
    rows: "1",
    placeholder: "Ask about courses, admissions, campuses…",
    "aria-label": "Message Adoro AI",
  });
  var sendBtn = el("button", "adoro-ai-send", {
    type: "submit",
    title: "Send",
    "aria-label": "Send message",
  });
  sendBtn.innerHTML = iconSend();

  composer.appendChild(micBtn);
  composer.appendChild(input);
  composer.appendChild(sendBtn);

  panel.appendChild(header);
  panel.appendChild(messages);
  panel.appendChild(suggestions);
  panel.appendChild(status);
  panel.appendChild(composer);

  root.appendChild(panel);
  root.appendChild(launcher);
  document.body.appendChild(root);

  function setStatus(text, live) {
    status.textContent = text || "";
    if (live) status.setAttribute("data-live", "true");
    else status.removeAttribute("data-live");
  }

  function stopSpeaking() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function speak(text) {
    if (!voiceOn || !window.speechSynthesis) return;
    stopSpeaking();
    var utter = new SpeechSynthesisUtterance(text.replace(/\n+/g, ". "));
    utter.rate = 1;
    utter.pitch = 1;
    utter.lang = "en-IN";
    var voices = window.speechSynthesis.getVoices();
    var preferred =
      voices.find(function (v) {
        return /en-IN|Indian English/i.test(v.lang + " " + v.name);
      }) ||
      voices.find(function (v) {
        return /^en/i.test(v.lang);
      });
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
  }

  function appendBubble(role, content, links) {
    var bubble = el("div", "adoro-ai-bubble adoro-ai-bubble--" + role);
    var meta = el("span", "adoro-ai-bubble__meta", {
      text: role === "user" ? "You" : "Adoro AI",
    });
    var body = el("div");
    body.textContent = content;
    bubble.appendChild(meta);
    bubble.appendChild(body);
    if (links && links.length) {
      var wrap = el("div", "adoro-ai-links");
      links.forEach(function (link) {
        var a = el("a", null, { href: link.href, text: link.label });
        wrap.appendChild(a);
      });
      bubble.appendChild(wrap);
    }
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
    return bubble;
  }

  function showTyping() {
    var node = el("div", "adoro-ai-typing", { "aria-hidden": "true" });
    node.innerHTML = "<i></i><i></i><i></i>";
    messages.appendChild(node);
    messages.scrollTop = messages.scrollHeight;
    return node;
  }

  function renderSuggestions(items) {
    suggestions.innerHTML = "";
    (items || []).slice(0, 4).forEach(function (text) {
      var chip = el("button", "adoro-ai-chip", { type: "button", text: text });
      chip.addEventListener("click", function () {
        input.value = text;
        sendMessage(text);
      });
      suggestions.appendChild(chip);
    });
  }

  function setOpen(next) {
    open = next;
    if (open) {
      panel.removeAttribute("hidden");
      launcher.setAttribute("aria-expanded", "true");
      input.focus();
    } else {
      panel.setAttribute("hidden", "hidden");
      launcher.setAttribute("aria-expanded", "false");
      stopListening();
      stopSpeaking();
    }
  }

  async function bootstrap() {
    try {
      var res = await fetch(API, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("bootstrap failed");
      var data = await res.json();
      appendBubble(
        "assistant",
        data.welcome ||
          "Hi! I’m Adoro AI. Ask about courses, admissions, campuses, or tap the mic to talk.",
      );
      renderSuggestions(data.suggestions || []);
      setStatus("Free forever · internal knowledge · no paid API");
    } catch (err) {
      appendBubble(
        "assistant",
        "Hi! I’m Adoro AI. Ask me about courses, admissions, campuses, hours, or placement.",
      );
      renderSuggestions([
        "What courses do you offer?",
        "How do I apply for admissions?",
        "Where is the Coimbatore campus?",
      ]);
      setStatus("Ready (offline bootstrap)");
    }
  }

  async function sendMessage(raw) {
    var text = (raw || "").trim();
    if (!text || busy) return;
    busy = true;
    stopListening();
    appendBubble("user", text);
    history.push({ role: "user", content: text });
    input.value = "";
    autoSize();
    var typing = showTyping();
    setStatus("Thinking…", true);

    try {
      var res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ message: text, history: history.slice(-10) }),
      });
      var data = await res.json();
      typing.remove();
      if (!res.ok) throw new Error(data.error || "Request failed");
      history.push({ role: "assistant", content: data.reply });
      appendBubble("assistant", data.reply, data.links || []);
      renderSuggestions(data.suggestions || []);
      setStatus("Internal knowledge · free forever");
      speak(data.reply);
    } catch (err) {
      typing.remove();
      appendBubble(
        "assistant",
        "I couldn’t reach the assistant API just now. Please try again, or call 0422-4370439 / email info@adoromultimedia.com.",
        [
          { label: "Contact", href: "/contact.php" },
          { label: "Enquiry", href: "/enquiry.php" },
        ],
      );
      setStatus("Connection issue");
    } finally {
      busy = false;
    }
  }

  function autoSize() {
    input.style.height = "auto";
    input.style.height = Math.min(110, Math.max(42, input.scrollHeight)) + "px";
  }

  function stopListening() {
    listening = false;
    micBtn.setAttribute("aria-pressed", "false");
    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {
        /* ignore */
      }
    }
  }

  function startListening() {
    if (!SpeechRecognition) {
      setStatus("Voice input needs Chrome, Edge, or Safari.");
      return;
    }
    if (listening) {
      stopListening();
      setStatus("Mic off");
      return;
    }
    stopSpeaking();
    recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = function () {
      listening = true;
      micBtn.setAttribute("aria-pressed", "true");
      setStatus("Listening… speak now", true);
    };

    recognition.onerror = function (event) {
      stopListening();
      if (event.error === "not-allowed") {
        setStatus("Microphone permission blocked.");
      } else if (event.error !== "aborted") {
        setStatus("Voice error: " + event.error);
      }
    };

    recognition.onend = function () {
      listening = false;
      micBtn.setAttribute("aria-pressed", "false");
    };

    recognition.onresult = function (event) {
      var transcript = "";
      for (var i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      input.value = transcript.trim();
      autoSize();
      if (event.results[event.results.length - 1].isFinal) {
        stopListening();
        sendMessage(input.value);
      }
    };

    try {
      recognition.start();
    } catch (e) {
      setStatus("Could not start microphone.");
    }
  }

  launcher.addEventListener("click", function () {
    setOpen(!open);
  });
  closeBtn.addEventListener("click", function () {
    setOpen(false);
  });
  voiceToggle.addEventListener("click", function () {
    voiceOn = !voiceOn;
    voiceToggle.setAttribute("aria-pressed", voiceOn ? "true" : "false");
    if (!voiceOn) stopSpeaking();
    setStatus(voiceOn ? "Spoken replies on" : "Spoken replies off");
  });
  micBtn.addEventListener("click", startListening);
  composer.addEventListener("submit", function (event) {
    event.preventDefault();
    sendMessage(input.value);
  });
  input.addEventListener("input", autoSize);
  input.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input.value);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && open) setOpen(false);
  });

  if (window.speechSynthesis) {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.onvoiceschanged = function () {
      window.speechSynthesis.getVoices();
    };
  }

  if (!SpeechRecognition) {
    micBtn.disabled = true;
    micBtn.title = "Voice input not supported in this browser";
  }

  bootstrap();
})();
