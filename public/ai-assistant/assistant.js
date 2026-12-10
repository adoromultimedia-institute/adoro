(function () {
  "use strict";

  if (window.__ADORO_AI_LOADED__) return;
  window.__ADORO_AI_LOADED__ = true;

  var API = "/api/assistant";
  var annetteIntroSrc = "/ai-assistant/voices/annette-intro.mp3";
  var history = [];
  var open = false;
  var busy = false;
  var voiceOn = true;
  var listening = false;
  var recognition = null;
  var speakQueue = [];
  var speaking = false;
  var preferredVoice = null;
  var introPlayed = false;
  var annetteAudio = null;

  var SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === "text") node.textContent = attrs[key];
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

  var root = el("div", null, {
    id: "adoro-ai-root",
    role: "region",
    "aria-label": "Annette AI voice assistant",
  });
  var launcher = el("button", "adoro-ai-launcher", {
    type: "button",
    "aria-expanded": "false",
    "aria-controls": "adoro-ai-panel",
  });
  launcher.innerHTML =
    '<span class="adoro-ai-launcher__orb" aria-hidden="true">A</span><span class="adoro-ai-launcher__label">Annette<span class="adoro-ai-launcher__sub">AI Voice · Free</span></span>';

  var panel = el("div", "adoro-ai-panel", {
    id: "adoro-ai-panel",
    role: "dialog",
    "aria-label": "Annette AI chat",
    "aria-modal": "true",
    hidden: "hidden",
  });

  var header = el("div", "adoro-ai-header");
  header.innerHTML =
    '<div class="adoro-ai-header__identity"><div class="adoro-ai-header__mark" aria-hidden="true">A</div><div class="adoro-ai-header__text"><strong>Annette</strong><span>Adoro AI voice agent</span></div></div>';

  var headerActions = el("div", "adoro-ai-header__actions");
  var voiceToggle = el("button", "adoro-ai-icon-btn", {
    type: "button",
    title: "Toggle Annette spoken replies",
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
    title: "Talk to Annette",
    "aria-label": "Start voice input",
    "aria-pressed": "false",
  });
  micBtn.innerHTML =
    iconMic() +
    '<span class="adoro-ai-mic__wave" aria-hidden="true"><i></i><i></i><i></i></span>';
  var input = el("textarea", null, {
    rows: "1",
    placeholder: "Ask Annette about courses, admissions…",
    "aria-label": "Message Annette",
    enterkeyhint: "send",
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

  function loadAnnetteAudio(src) {
    annetteIntroSrc = src || annetteIntroSrc;
    annetteAudio = new Audio(annetteIntroSrc);
    annetteAudio.preload = "auto";
    annetteAudio.setAttribute("playsinline", "true");
  }

  // Preload Annette branded voice sample
  loadAnnetteAudio(annetteIntroSrc);

  function setStatus(text, live) {
    status.textContent = text || "";
    if (live) status.setAttribute("data-live", "true");
    else status.removeAttribute("data-live");
  }

  function pickVoice() {
    if (!window.speechSynthesis) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    // Prefer warm female English voices to stay close to Annette sample
    var rank = function (v) {
      var blob = (v.lang + " " + v.name).toLowerCase();
      var score = 0;
      if (/annette/.test(blob)) score += 100;
      if (
        /female|woman|zira|susan|samantha|karen|moira|tessa|fiona|victoria|sara|karen|raveena|neerja|veena|aria|jenny|emma|sonia|natasha|linda|hazel/.test(
          blob,
        )
      )
        score += 45;
      if (/en-in/.test(blob)) score += 28;
      if (/en-gb|en-us|en-au/.test(blob)) score += 14;
      if (/^en/.test(v.lang)) score += 8;
      if (/natural|neural|premium|enhanced|google|microsoft/.test(blob)) score += 10;
      if (/male|david|mark|ravi|daniel|alex\b|fred|jorge|thomas/.test(blob)) score -= 40;
      if (/compact|eloquence/.test(blob)) score -= 6;
      return score;
    };

    voices.sort(function (a, b) {
      return rank(b) - rank(a);
    });
    preferredVoice = voices[0] || null;
    return preferredVoice;
  }

  function cleanSpeechText(text) {
    return String(text || "")
      .replace(/\n+/g, ". ")
      .replace(/(^|[.!?]\s+)\s*[•\-–—]\s+/g, "$1")
      .replace(/\s*[–—]\s*/g, ", ")
      .replace(/\s*\d+\.\s+/g, " ")
      .replace(/[()[\]{}*_`#]/g, "")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/\s{2,}/g, " ")
      .replace(/\s+([,.!?])/g, "$1")
      .replace(/([.!?]){2,}/g, "$1")
      .trim();
  }

  function splitSpeechChunks(text) {
    var clean = cleanSpeechText(text);
    if (!clean) return [];
    var parts = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
    var chunks = [];
    var buf = "";
    parts.forEach(function (part) {
      var p = part.trim();
      if (!p) return;
      if ((buf + " " + p).trim().length <= 160) buf = (buf + " " + p).trim();
      else {
        if (buf) chunks.push(buf);
        buf = p;
      }
    });
    if (buf) chunks.push(buf);
    return chunks.slice(0, 4);
  }

  function stopAnnetteSample() {
    if (!annetteAudio) return;
    try {
      annetteAudio.pause();
      annetteAudio.currentTime = 0;
    } catch (e) {
      /* ignore */
    }
  }

  function stopSpeaking() {
    speakQueue = [];
    speaking = false;
    stopAnnetteSample();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    root.classList.remove("adoro-ai--speaking");
  }

  function pumpSpeech() {
    if (!voiceOn || !window.speechSynthesis || speaking) return;
    var next = speakQueue.shift();
    if (!next) {
      root.classList.remove("adoro-ai--speaking");
      return;
    }
    speaking = true;
    root.classList.add("adoro-ai--speaking");
    var utter = new SpeechSynthesisUtterance(next);
    // Soft female pacing closer to Annette sample
    utter.rate = 0.96;
    utter.pitch = 1.08;
    utter.volume = 1;
    utter.lang = (preferredVoice && preferredVoice.lang) || "en-IN";
    if (!preferredVoice) pickVoice();
    if (preferredVoice) utter.voice = preferredVoice;
    utter.onend = function () {
      speaking = false;
      pumpSpeech();
    };
    utter.onerror = function () {
      speaking = false;
      pumpSpeech();
    };
    window.speechSynthesis.speak(utter);
  }

  function speakSynthesized(text) {
    if (!voiceOn || !window.speechSynthesis) return;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    speakQueue = splitSpeechChunks(text);
    speaking = false;
    setTimeout(pumpSpeech, 40);
  }

  /** Play branded Annette mp3; optional fallback TTS afterward. */
  function playAnnetteSample(src, afterText) {
    if (!voiceOn) return;
    stopSpeaking();
    root.classList.add("adoro-ai--speaking");
    setStatus("Annette speaking…", true);

    if (src && src !== annetteIntroSrc) loadAnnetteAudio(src);
    if (!annetteAudio) loadAnnetteAudio(src || annetteIntroSrc);
    var audio = annetteAudio;
    speaking = true;

    var finished = false;
    var done = function () {
      if (finished) return;
      finished = true;
      speaking = false;
      root.classList.remove("adoro-ai--speaking");
      audio.onended = null;
      audio.onerror = null;
      if (afterText) speakSynthesized(afterText);
      else setStatus("Annette · ready");
    };

    audio.onended = done;
    audio.onerror = function () {
      done();
      if (afterText) speakSynthesized(afterText);
      else speakSynthesized("Hi, I’m Annette, your Adoro voice guide.");
    };

    audio.currentTime = 0;
    var playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(function () {
        // Autoplay blocked until gesture — synthesize instead
        speaking = false;
        root.classList.remove("adoro-ai--speaking");
        speakSynthesized(
          afterText || "Hi, I’m Annette, your Adoro voice guide. Ask about courses or admissions.",
        );
      });
    }
  }

  function speak(payload) {
    if (!voiceOn) return;
    var voiceText = typeof payload === "string" ? payload : payload && payload.voice;
    var voiceAudio = typeof payload === "object" && payload ? payload.voiceAudio : null;

    if (voiceAudio) {
      // Branded Annette sample for greetings / intro
      playAnnetteSample(voiceAudio, null);
      introPlayed = true;
      return;
    }

    stopAnnetteSample();
    speakSynthesized(voiceText || "");
  }

  function appendBubble(role, content, links) {
    var bubble = el("div", "adoro-ai-bubble adoro-ai-bubble--" + role);
    var meta = el("span", "adoro-ai-bubble__meta", {
      text: role === "user" ? "You" : "Annette",
    });
    var body = el("div");
    body.textContent = content;
    bubble.appendChild(meta);
    bubble.appendChild(body);
    if (links && links.length) {
      var wrap = el("div", "adoro-ai-links");
      links.forEach(function (link) {
        wrap.appendChild(el("a", null, { href: link.href, text: link.label }));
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
    root.classList.toggle("adoro-ai--open", open);
    if (open) {
      panel.removeAttribute("hidden");
      launcher.setAttribute("aria-expanded", "true");
      if (window.matchMedia("(min-width: 640px)").matches) input.focus();
      // Play Annette intro once when panel opens (user gesture → audio allowed)
      if (voiceOn && !introPlayed) {
        playAnnetteSample(annetteIntroSrc, null);
        introPlayed = true;
      }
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
      if (data.voiceAudio) loadAnnetteAudio(data.voiceAudio);
      appendBubble(
        "assistant",
        data.welcome ||
          "Hi! I’m Annette, your Adoro voice guide. Ask about courses, admissions, campuses, or tap the mic to talk.",
      );
      renderSuggestions(data.suggestions || []);
      setStatus("Annette voice ready · free forever");
    } catch (err) {
      appendBubble(
        "assistant",
        "Hi! I’m Annette. Ask me about courses, admissions, campuses, hours, or placement.",
      );
      renderSuggestions([
        "What courses do you offer?",
        "How do I apply for admissions?",
        "Where is the Coimbatore campus?",
      ]);
      setStatus("Annette ready");
    }
  }

  async function sendMessage(raw) {
    var text = (raw || "").trim();
    if (!text || busy) return;
    busy = true;
    stopListening();
    stopSpeaking();
    appendBubble("user", text);
    history.push({ role: "user", content: text });
    input.value = "";
    autoSize();
    var typing = showTyping();
    setStatus("Annette retrieving…", true);
    sendBtn.disabled = true;

    try {
      var res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ message: text, history: history.slice(-8) }),
      });
      var data = await res.json();
      typing.remove();
      if (!res.ok) throw new Error(data.error || "Request failed");
      history.push({ role: "assistant", content: data.reply });
      appendBubble("assistant", data.reply, data.links || []);
      renderSuggestions(data.suggestions || []);
      setStatus("Annette · RAG");
      speak({ voice: data.voice || data.reply, voiceAudio: data.voiceAudio || null });
    } catch (err) {
      typing.remove();
      appendBubble(
        "assistant",
        "I couldn’t reach the assistant just now. Please try again, or call 0422-4370439.",
        [
          { label: "Contact", href: "/contact.php" },
          { label: "Enquiry", href: "/enquiry.php" },
        ],
      );
      setStatus("Connection issue");
    } finally {
      busy = false;
      sendBtn.disabled = false;
    }
  }

  function autoSize() {
    input.style.height = "auto";
    input.style.height = Math.min(110, Math.max(42, input.scrollHeight)) + "px";
  }

  function stopListening() {
    listening = false;
    micBtn.setAttribute("aria-pressed", "false");
    root.classList.remove("adoro-ai--listening");
    if (recognition) {
      try {
        recognition.onresult = null;
        recognition.onend = null;
        recognition.onerror = null;
        recognition.stop();
      } catch (e) {
        /* ignore */
      }
      recognition = null;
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

    var finalText = "";

    recognition.onstart = function () {
      listening = true;
      micBtn.setAttribute("aria-pressed", "true");
      root.classList.add("adoro-ai--listening");
      setStatus("Annette is listening…", true);
    };

    recognition.onerror = function (event) {
      stopListening();
      if (event.error === "not-allowed") setStatus("Microphone permission blocked.");
      else if (event.error === "no-speech") setStatus("No speech heard — tap mic again.");
      else if (event.error !== "aborted") setStatus("Voice error: " + event.error);
    };

    recognition.onend = function () {
      var wasListening = listening;
      stopListening();
      if (wasListening && finalText) sendMessage(finalText);
      else if (wasListening) setStatus("Tap mic to talk to Annette");
    };

    recognition.onresult = function (event) {
      var interim = "";
      finalText = "";
      for (var i = 0; i < event.results.length; i++) {
        var piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += piece;
        else interim += piece;
      }
      input.value = (finalText || interim).trim();
      autoSize();
      if (finalText) setStatus("Got it — Annette answering…", true);
    };

    try {
      recognition.start();
    } catch (e) {
      stopListening();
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
    setStatus(voiceOn ? "Annette voice on" : "Annette voice off");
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
    pickVoice();
    window.speechSynthesis.onvoiceschanged = function () {
      pickVoice();
    };
  }

  if (!SpeechRecognition) {
    micBtn.disabled = true;
    micBtn.title = "Voice input not supported in this browser";
  }

  if (window.matchMedia("(max-width: 520px)").matches) {
    launcher.classList.add("adoro-ai-launcher--compact");
  }

  bootstrap();
})();
