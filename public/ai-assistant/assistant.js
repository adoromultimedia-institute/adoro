/**
 * Adoro AI — floating chat + voice widget.
 * Talks to /api/assistant (internal RAG + optional Gemini Flash).
 * Voice: browser SpeechRecognition (mic) + speechSynthesis (speak),
 * with branded Annette intro MP3 on first open.
 */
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
  /** Keep utterance refs so Chrome does not GC mid-speech. */
  var activeUtterance = null;
  var speechWatchdog = null;
  var llmMode = "off";
  var currentLang = "en";
  /** Picker mode: "auto" or a fixed language code. */
  var langMode = "auto";
  var speechLocale = "en-IN";
  /** Last language detected from voice/text — used for Auto mic STT. */
  var lastDetectedLang = "en";
  var afterIntroText =
    "Ask me about courses, admissions, campuses, or fees counselling.";
  var uiCopy = {
    you: "You",
    assistant: "Adoro AI",
    statusReady: "Adoro AI · ready",
    statusGeminiReady: "Adoro AI voice ready · Gemini on",
    statusThinking: "Adoro AI thinking…",
    statusRetrieving: "Adoro AI retrieving…",
    statusListening: "Listening… speak now",
    statusSpeaking: "Adoro AI speaking…",
    statusMicOff: "Mic off",
    statusVoiceOn: "Voice on",
    statusVoiceOff: "Voice off",
    statusNoSpeech: "No speech heard — tap mic again.",
    statusMicBlocked: "Microphone permission blocked.",
    connectionError:
      "I couldn’t reach the assistant just now. Please try again, or call 0422-4370439.",
    connectionVoice:
      "I could not reach the assistant just now. Please try again, or call admissions.",
  };
  var languages = [
    { code: "auto", nativeLabel: "Auto", speechLocale: "en-IN" },
    { code: "en", nativeLabel: "English", speechLocale: "en-IN" },
    { code: "ta", nativeLabel: "தமிழ்", speechLocale: "ta-IN" },
    { code: "hi", nativeLabel: "हिन्दी", speechLocale: "hi-IN" },
    { code: "ml", nativeLabel: "മലയാളം", speechLocale: "ml-IN" },
    { code: "te", nativeLabel: "తెలుగు", speechLocale: "te-IN" },
    { code: "kn", nativeLabel: "ಕನ್ನಡ", speechLocale: "kn-IN" },
  ];

  var LOCALE_BY_LANG = {
    en: "en-IN",
    ta: "ta-IN",
    hi: "hi-IN",
    ml: "ml-IN",
    te: "te-IN",
    kn: "kn-IN",
  };

  var LABEL_BY_LANG = {
    en: "English",
    ta: "தமிழ்",
    hi: "हिन्दी",
    ml: "മലയാളം",
    te: "తెలుగు",
    kn: "ಕನ್ನಡ",
  };

  function isSupportedLang(code) {
    return (
      code === "en" ||
      code === "ta" ||
      code === "hi" ||
      code === "ml" ||
      code === "te" ||
      code === "kn"
    );
  }

  /** Prefer browser UI language for first Auto mic when nothing detected yet. */
  function browserPreferredLang() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) {
        list = navigator.languages.slice();
      } else if (navigator.language) {
        list = [navigator.language];
      }
    } catch (e) {
      list = [];
    }
    for (var i = 0; i < list.length; i++) {
      var tag = String(list[i] || "").toLowerCase();
      var base = tag.split("-")[0];
      if (isSupportedLang(base)) return base;
    }
    return "en";
  }

  /**
   * Mirror of server detectLangFromText for instant voice switching.
   * Chrome STT often returns romanized Latin when mic locale is still en-IN.
   */
  function detectLangFromTranscript(text) {
    var raw = String(text || "");
    if (/[\u0B80-\u0BFF]/.test(raw)) return "ta";
    if (/[\u0D00-\u0D7F]/.test(raw)) return "ml";
    if (/[\u0C00-\u0C7F]/.test(raw)) return "te";
    if (/[\u0C80-\u0CFF]/.test(raw)) return "kn";
    if (/[\u0900-\u097F]/.test(raw)) return "hi";

    var t = raw.toLowerCase();
    var buckets = [
      {
        lang: "ta",
        strong:
          /\b(vanakkam|vanakam|epdi|eppadi|enga|yenga|yenna|enna|irukka|irukku|sollunga|sollu|nandri|nandi|padippu|padikka|serkal|serkka|vilaasam|kotpadam)\b/g,
        weak: /\b(illa|illai|aama|aamaa|romba|konjam|seri|sari)\b/g,
      },
      {
        lang: "hi",
        strong:
          /\b(namaste|namaskar|kaise|kaisa|kahan|kahaan|kya|kyun|chahiye|dhanyavad|kripya|mujhe|aapko|batao|batayiye|kitna|kab)\b/g,
        weak: /\b(hai|hain|hoga|karo|karna|bahut|acha|accha)\b/g,
      },
      {
        lang: "ml",
        strong:
          /\b(namaskaram|entha|enthu|evide|parayu|nanni|kurichu|aano|vendo|vendi|padikkuka)\b/g,
        weak: /\b(undu|alle|aanu|illa|sheri)\b/g,
      },
      {
        lang: "te",
        strong:
          /\b(namaskaram|enti|ela|ekkada|cheppu|cheppandi|dhanyavadalu|meeru|kavali|elaundi)\b/g,
        weak: /\b(undi|ledu|avunu|sare|baga)\b/g,
      },
      {
        lang: "kn",
        strong:
          /\b(namaskara|enu|hege|elli|heli|dhanyavada|neevu|beku|yelli|hegiriri)\b/g,
        weak: /\b(ide|illa|sari|chennagide|hoguttade)\b/g,
      },
    ];
    var best = null;
    buckets.forEach(function (row) {
      var strongHits = t.match(row.strong);
      var weakHits = t.match(row.weak);
      var score =
        (strongHits ? strongHits.length * 2 : 0) +
        (weakHits ? weakHits.length : 0);
      if (score < 2 && !(strongHits && strongHits.length)) return;
      if (!best || score > best.score) best = { lang: row.lang, score: score };
    });
    return best ? best.lang : null;
  }

  function applyDetectedLang(code, opts) {
    if (!isSupportedLang(code)) return;
    var changed = lastDetectedLang !== code || currentLang !== code;
    lastDetectedLang = code;
    currentLang = code;
    speechLocale = LOCALE_BY_LANG[code] || "en-IN";
    pickVoice();
    try {
      localStorage.setItem("adoro-ai-detected-lang", code);
    } catch (e) {
      /* ignore */
    }
    if ((!opts || !opts.silent) && changed) {
      setStatus(
        (langMode === "auto" ? "Auto · " : "") +
          "Detected " +
          (LABEL_BY_LANG[code] || code),
        true,
      );
    }
  }

  try {
    var savedMode = localStorage.getItem("adoro-ai-lang-mode");
    var savedLang = localStorage.getItem("adoro-ai-lang");
    var savedDetected = localStorage.getItem("adoro-ai-detected-lang");
    if (savedMode === "auto" || savedLang === "auto") {
      langMode = "auto";
      currentLang = isSupportedLang(savedDetected)
        ? savedDetected
        : isSupportedLang(savedLang)
          ? savedLang
          : browserPreferredLang();
    } else if (isSupportedLang(savedLang)) {
      langMode = savedLang;
      currentLang = savedLang;
      speechLocale = LOCALE_BY_LANG[savedLang] || "en-IN";
    } else {
      langMode = "auto";
      currentLang = browserPreferredLang();
    }
    lastDetectedLang = currentLang;
    speechLocale = LOCALE_BY_LANG[currentLang] || "en-IN";
  } catch (e) {
    langMode = "auto";
    currentLang = browserPreferredLang();
    lastDetectedLang = currentLang;
    speechLocale = LOCALE_BY_LANG[currentLang] || "en-IN";
  }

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
    "aria-label": "Adoro AI voice assistant",
  });
  var launcher = el("button", "adoro-ai-launcher", {
    type: "button",
    "aria-expanded": "false",
    "aria-controls": "adoro-ai-panel",
  });
  launcher.innerHTML =
    '<span class="adoro-ai-launcher__orb" aria-hidden="true">AI</span><span class="adoro-ai-launcher__label">Adoro AI<span class="adoro-ai-launcher__sub">Chat &amp; Voice</span></span>';

  var panel = el("div", "adoro-ai-panel", {
    id: "adoro-ai-panel",
    role: "dialog",
    "aria-label": "Adoro AI chat",
    "aria-modal": "true",
    hidden: "hidden",
  });

  var header = el("div", "adoro-ai-header");
  header.innerHTML =
    '<div class="adoro-ai-header__identity"><div class="adoro-ai-header__mark" aria-hidden="true">AI</div><div class="adoro-ai-header__text"><strong>Adoro AI</strong><span>Chat &amp; Voice guide</span></div></div>';

  var headerActions = el("div", "adoro-ai-header__actions");
  var langSelect = el("select", "adoro-ai-lang", {
    "aria-label": "Assistant language",
    title: "Language",
  });
  function fillLangOptions(list) {
    langSelect.innerHTML = "";
    (list || languages).forEach(function (row) {
      var opt = document.createElement("option");
      opt.value = row.code;
      opt.textContent = row.nativeLabel || row.label || row.code;
      if (row.code === (langMode === "auto" ? "auto" : currentLang)) {
        opt.selected = true;
      }
      langSelect.appendChild(opt);
    });
  }
  fillLangOptions(languages);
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
  headerActions.appendChild(langSelect);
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
  micBtn.innerHTML =
    iconMic() +
    '<span class="adoro-ai-mic__wave" aria-hidden="true"><i></i><i></i><i></i></span>';
  var input = el("textarea", null, {
    rows: "1",
    placeholder: "Ask about courses, admissions, campuses…",
    "aria-label": "Message Adoro AI",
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

  loadAnnetteAudio(annetteIntroSrc);

  function setStatus(text, live) {
    status.textContent = text || "";
    if (live) status.setAttribute("data-live", "true");
    else status.removeAttribute("data-live");
  }

  function sourceLabel(source) {
    if (source === "rag+gemini") return "Adoro AI · Gemini";
    return "Adoro AI · RAG";
  }

  function pickVoice() {
    if (!window.speechSynthesis) return null;
    var voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    var want = (speechLocale || "en-IN").toLowerCase();
    var wantPrimary = want.split("-")[0];

    var rank = function (v) {
      var blob = (v.lang + " " + v.name).toLowerCase();
      var score = 0;
      var vLang = (v.lang || "").toLowerCase();
      if (vLang === want) score += 120;
      if (vLang.indexOf(wantPrimary) === 0) score += 70;
      if (wantPrimary === "ta" && /tamil|ta-in/.test(blob)) score += 80;
      if (wantPrimary === "hi" && /hindi|hi-in/.test(blob)) score += 80;
      if (wantPrimary === "ml" && /malayalam|ml-in/.test(blob)) score += 80;
      if (wantPrimary === "te" && /telugu|te-in/.test(blob)) score += 80;
      if (wantPrimary === "kn" && /kannada|kn-in/.test(blob)) score += 80;
      if (/annette/.test(blob)) score += 40;
      if (
        /female|woman|zira|susan|samantha|karen|moira|tessa|fiona|victoria|sara|raveena|neerja|veena|aria|jenny|emma|sonia|natasha|linda|hazel|google us english|google uk english female/.test(
          blob,
        )
      )
        score += 30;
      if (/en-in/.test(blob)) score += 12;
      if (/en-gb|en-us|en-au/.test(blob)) score += 8;
      if (/natural|neural|premium|enhanced|google|microsoft/.test(blob)) score += 10;
      if (/male|david|mark|daniel|alex\b|fred|jorge|thomas/.test(blob)) score -= 35;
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
    // Prefer sentence boundaries; keep chunks short enough for reliable TTS.
    var parts = clean.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [clean];
    var chunks = [];
    var buf = "";
    parts.forEach(function (part) {
      var p = part.trim();
      if (!p) return;
      if ((buf + " " + p).trim().length <= 180) buf = (buf + " " + p).trim();
      else {
        if (buf) chunks.push(buf);
        if (p.length > 180) {
          var words = p.split(/\s+/);
          var piece = "";
          words.forEach(function (w) {
            if ((piece + " " + w).trim().length <= 180) piece = (piece + " " + w).trim();
            else {
              if (piece) chunks.push(piece);
              piece = w;
            }
          });
          buf = piece;
        } else {
          buf = p;
        }
      }
    });
    if (buf) chunks.push(buf);
    return chunks.slice(0, 8);
  }

  function clearSpeechWatchdog() {
    if (speechWatchdog) {
      clearInterval(speechWatchdog);
      speechWatchdog = null;
    }
  }

  function kickSpeechEngine() {
    // Chrome sometimes leaves speechSynthesis paused after cancel/tab blur.
    if (!window.speechSynthesis) return;
    try {
      window.speechSynthesis.resume();
    } catch (e) {
      /* ignore */
    }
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
    activeUtterance = null;
    clearSpeechWatchdog();
    stopAnnetteSample();
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {
        /* ignore */
      }
    }
    root.classList.remove("adoro-ai--speaking");
  }

  function pumpSpeech() {
    if (!voiceOn || !window.speechSynthesis || speaking) return;
    var next = speakQueue.shift();
    if (!next) {
      root.classList.remove("adoro-ai--speaking");
      setStatus(uiCopy.statusReady);
      return;
    }

    speaking = true;
    root.classList.add("adoro-ai--speaking");
    setStatus(uiCopy.statusSpeaking, true);
    kickSpeechEngine();

    var utter = new SpeechSynthesisUtterance(next);
    activeUtterance = utter;
    utter.rate = 0.96;
    utter.pitch = 1.08;
    utter.volume = 1;
    if (!preferredVoice) pickVoice();
    utter.lang =
      (preferredVoice && preferredVoice.lang) || speechLocale || "en-IN";
    if (preferredVoice) utter.voice = preferredVoice;

    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      speaking = false;
      activeUtterance = null;
      clearSpeechWatchdog();
      pumpSpeech();
    };

    utter.onend = finish;
    utter.onerror = finish;

    // Watchdog: if Chrome stalls while "speaking", resume and eventually skip.
    var stalledAt = Date.now();
    clearSpeechWatchdog();
    speechWatchdog = setInterval(function () {
      if (!speaking) {
        clearSpeechWatchdog();
        return;
      }
      kickSpeechEngine();
      if (Date.now() - stalledAt > 20000) {
        finish();
      }
    }, 800);

    try {
      window.speechSynthesis.speak(utter);
    } catch (e) {
      finish();
    }
  }

  function speakSynthesized(text) {
    if (!voiceOn) return;
    if (!window.speechSynthesis) {
      setStatus("Spoken replies need a browser with speech synthesis.");
      return;
    }
    stopAnnetteSample();
    try {
      window.speechSynthesis.cancel();
    } catch (e) {
      /* ignore */
    }
    speakQueue = splitSpeechChunks(text);
    speaking = false;
    activeUtterance = null;
    // Brief delay after cancel — required for reliable Chrome TTS.
    setTimeout(function () {
      kickSpeechEngine();
      pumpSpeech();
    }, 60);
  }

  /** Play branded Annette mp3; optional fallback / follow-up TTS afterward. */
  function playAnnetteSample(src, afterText) {
    if (!voiceOn) return;
    stopSpeaking();
    root.classList.add("adoro-ai--speaking");
    setStatus(uiCopy.statusSpeaking, true);

    if (src && src !== annetteIntroSrc) loadAnnetteAudio(src);
    if (!annetteAudio) loadAnnetteAudio(src || annetteIntroSrc);
    var audio = annetteAudio;
    speaking = true;

    var finished = false;
    var done = function (fallbackOnly) {
      if (finished) return;
      finished = true;
      speaking = false;
      root.classList.remove("adoro-ai--speaking");
      audio.onended = null;
      audio.onerror = null;
      if (afterText) speakSynthesized(afterText);
      else if (fallbackOnly) {
        speakSynthesized(afterIntroText);
      } else {
        setStatus(uiCopy.statusReady);
      }
    };

    audio.onended = function () {
      done(false);
    };
    audio.onerror = function () {
      done(true);
    };

    audio.currentTime = 0;
    var playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(function () {
        // Autoplay blocked until gesture — synthesize instead.
        speaking = false;
        root.classList.remove("adoro-ai--speaking");
        speakSynthesized(afterText || afterIntroText);
      });
    }
  }

  function speak(payload) {
    if (!voiceOn) return;
    var voiceText = typeof payload === "string" ? payload : payload && payload.voice;
    var voiceAudio = typeof payload === "object" && payload ? payload.voiceAudio : null;
    var followUp =
      typeof payload === "object" && payload && payload.speakAfterAudio
        ? payload.speakAfterAudio
        : null;

    if (voiceAudio) {
      // Intro sample first; optionally speak welcome text after it ends.
      playAnnetteSample(voiceAudio, followUp || null);
      introPlayed = true;
      return;
    }

    speakSynthesized(voiceText || "");
  }

  function appendBubble(role, content, links) {
    var bubble = el("div", "adoro-ai-bubble adoro-ai-bubble--" + role);
    var meta = el("span", "adoro-ai-bubble__meta", {
      text: role === "user" ? uiCopy.you : uiCopy.assistant,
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
      // User gesture unlocks audio — play intro once, then a short welcome line.
      if (voiceOn && !introPlayed) {
        playAnnetteSample(annetteIntroSrc, afterIntroText);
        introPlayed = true;
      }
    } else {
      panel.setAttribute("hidden", "hidden");
      launcher.setAttribute("aria-expanded", "false");
      stopListening();
      stopSpeaking();
    }
  }

  function applyBootstrapData(data, clearMessages) {
    if (data.voiceAudio) loadAnnetteAudio(data.voiceAudio);
    llmMode = data.llm === "gemini" ? "gemini" : "off";
    if (data.langMode === "auto") langMode = "auto";
    else if (isSupportedLang(data.langMode)) langMode = data.langMode;
    if (isSupportedLang(data.lang)) {
      currentLang = data.lang;
      lastDetectedLang = data.lang;
    }
    if (data.speechLocale) speechLocale = data.speechLocale;
    if (data.afterIntro) afterIntroText = data.afterIntro;
    if (data.placeholder) input.placeholder = data.placeholder;
    if (data.languages && data.languages.length) {
      languages = data.languages;
      fillLangOptions(languages);
    }
    langSelect.value = langMode === "auto" ? "auto" : currentLang;
    if (data.ui) {
      Object.keys(data.ui).forEach(function (key) {
        if (typeof data.ui[key] === "string") uiCopy[key] = data.ui[key];
      });
    }
    pickVoice();
    if (clearMessages) messages.innerHTML = "";
    appendBubble(
      "assistant",
      data.welcome ||
        "Hi! I’m Adoro AI. Ask about courses, admissions, campuses, or tap the mic to talk.",
    );
    renderSuggestions(data.suggestions || []);
    setStatus(
      llmMode === "gemini" ? uiCopy.statusGeminiReady : uiCopy.statusReady,
    );
  }

  function requestLangParam() {
    return langMode === "auto" ? "auto" : currentLang;
  }

  async function bootstrap() {
    try {
      var res = await fetch(
        API + "?lang=" + encodeURIComponent(requestLangParam()),
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) throw new Error("bootstrap failed");
      var data = await res.json();
      applyBootstrapData(data, false);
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
      setStatus(uiCopy.statusReady);
    }
  }

  async function switchLanguage(nextLang) {
    if (!nextLang) return;
    if (nextLang === "auto") {
      if (langMode === "auto") return;
      langMode = "auto";
    } else if (isSupportedLang(nextLang)) {
      if (langMode === nextLang) return;
      langMode = nextLang;
      currentLang = nextLang;
      lastDetectedLang = nextLang;
      speechLocale = LOCALE_BY_LANG[nextLang] || "en-IN";
    } else {
      return;
    }

    try {
      localStorage.setItem("adoro-ai-lang-mode", langMode);
      localStorage.setItem(
        "adoro-ai-lang",
        langMode === "auto" ? "auto" : currentLang,
      );
    } catch (e) {
      /* ignore */
    }
    stopSpeaking();
    history = [];
    introPlayed = false;
    setStatus(uiCopy.statusRetrieving, true);
    try {
      var res = await fetch(
        API + "?lang=" + encodeURIComponent(requestLangParam()),
        { headers: { Accept: "application/json" } },
      );
      if (!res.ok) throw new Error("lang bootstrap failed");
      applyBootstrapData(await res.json(), true);
      if (open && voiceOn) {
        playAnnetteSample(annetteIntroSrc, afterIntroText);
        introPlayed = true;
      }
    } catch (err) {
      setStatus(uiCopy.statusReady);
    }
  }

  async function sendMessage(raw, sendOpts) {
    var text = (raw || "").trim();
    if (!text || busy) return;
    busy = true;
    stopListening();
    stopSpeaking();

    // Auto mode: detect from transcript before the request (voice or typed).
    var fromVoice = sendOpts && sendOpts.fromVoice;
    if (langMode === "auto") {
      var guessed = detectLangFromTranscript(text);
      if (guessed) applyDetectedLang(guessed, { silent: !fromVoice });
    }

    appendBubble("user", text);
    history.push({ role: "user", content: text });
    input.value = "";
    autoSize();
    var typing = showTyping();
    setStatus(
      llmMode === "gemini" ? uiCopy.statusThinking : uiCopy.statusRetrieving,
      true,
    );
    sendBtn.disabled = true;
    micBtn.disabled = true;

    try {
      var res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          message: text,
          history: history.slice(-8),
          lang: requestLangParam(),
        }),
      });
      var data = await res.json();
      typing.remove();
      if (!res.ok) throw new Error(data.error || "Request failed");
      if (isSupportedLang(data.lang)) {
        applyDetectedLang(data.lang, { silent: true });
      }
      if (data.speechLocale) {
        speechLocale = data.speechLocale;
        pickVoice();
      }
      history.push({ role: "assistant", content: data.reply });
      appendBubble("assistant", data.reply, data.links || []);
      renderSuggestions(data.suggestions || []);
      var statusBit = sourceLabel(data.source);
      if (langMode === "auto" && data.lang) {
        statusBit +=
          " · " + (LABEL_BY_LANG[data.lang] || data.lang);
      }
      setStatus(statusBit);
      speak({
        voice: data.voice || data.reply,
        voiceAudio: data.voiceAudio || null,
      });
    } catch (err) {
      typing.remove();
      appendBubble(
        "assistant",
        uiCopy.connectionError,
        [
          { label: "Contact", href: "/contact.php" },
          { label: "Enquiry", href: "/enquiry.php" },
        ],
      );
      setStatus("Connection issue");
      if (voiceOn) {
        speakSynthesized(uiCopy.connectionVoice);
      }
    } finally {
      busy = false;
      sendBtn.disabled = false;
      micBtn.disabled = !SpeechRecognition;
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
    if (busy) {
      setStatus("Wait for the reply, then tap the mic.");
      return;
    }
    if (listening) {
      stopListening();
      setStatus(uiCopy.statusMicOff);
      return;
    }

    // Barge-in: stop any spoken reply before listening.
    stopSpeaking();

    recognition = new SpeechRecognition();
    // Auto mode: STT uses last detected language so follow-up speech stays accurate.
    recognition.lang =
      langMode === "auto"
        ? LOCALE_BY_LANG[lastDetectedLang] || speechLocale || "en-IN"
        : speechLocale || "en-IN";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    var finalText = "";
    var gotResult = false;

    recognition.onstart = function () {
      listening = true;
      micBtn.setAttribute("aria-pressed", "true");
      root.classList.add("adoro-ai--listening");
      setStatus(
        langMode === "auto"
          ? "Listening… auto language (" +
              (LABEL_BY_LANG[lastDetectedLang] || lastDetectedLang) +
              ")"
          : uiCopy.statusListening,
        true,
      );
    };

    recognition.onerror = function (event) {
      var err = event.error || "";
      stopListening();
      if (err === "not-allowed") setStatus(uiCopy.statusMicBlocked);
      else if (err === "no-speech") setStatus(uiCopy.statusNoSpeech);
      else if (err === "network") setStatus("Voice network error — try again.");
      else if (err === "audio-capture") setStatus("No microphone found.");
      else if (err !== "aborted") setStatus("Voice error: " + err);
    };

    recognition.onend = function () {
      var wasListening = listening;
      var text = finalText.trim();
      stopListening();
      if (wasListening && text) {
        if (langMode === "auto") {
          var liveGuess = detectLangFromTranscript(text);
          if (liveGuess) applyDetectedLang(liveGuess);
        }
        sendMessage(text, { fromVoice: true });
      } else if (wasListening && !gotResult) {
        setStatus(
          langMode === "auto"
            ? "No speech — tap mic again (Auto listens in " +
                (LABEL_BY_LANG[lastDetectedLang] || lastDetectedLang) +
                ")"
            : "Tap mic and speak clearly",
        );
      } else if (wasListening) {
        setStatus("Tap mic to talk");
      }
    };

    recognition.onresult = function (event) {
      var interim = "";
      finalText = "";
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += piece;
          gotResult = true;
        } else {
          interim += piece;
          gotResult = true;
        }
      }
      var heard = (finalText || interim).trim();
      input.value = heard;
      autoSize();
      var guess =
        langMode === "auto" ? detectLangFromTranscript(heard) : null;
      if (guess) {
        applyDetectedLang(guess, { silent: !finalText });
        if (finalText)
          setStatus(
            "Got it · " + (LABEL_BY_LANG[guess] || guess),
            true,
          );
        else
          setStatus(
            "Hearing (" +
              (LABEL_BY_LANG[guess] || guess) +
              "): " +
              heard.slice(0, 36),
            true,
          );
      } else if (finalText) {
        setStatus("Got it — answering…", true);
      } else if (interim) {
        setStatus("Hearing: " + interim.slice(0, 42), true);
      }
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
    setStatus(voiceOn ? uiCopy.statusVoiceOn : uiCopy.statusVoiceOff);
  });
  langSelect.addEventListener("change", function () {
    switchLanguage(langSelect.value);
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

  // Resume TTS if the tab was backgrounded mid-speech.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && speaking) kickSpeechEngine();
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
