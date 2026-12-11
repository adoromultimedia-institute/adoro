/**
 * Adoro AI Voice Agent — hands-free Google Gemini voice call UI.
 * Separate add-on from the floating chat widget.
 */
(function () {
  "use strict";

  var API = "/api/voice-agent";
  var SPEAK_API = "/api/voice-agent/speak";

  var history = [];
  var callActive = false;
  var busy = false;
  var repliesMuted = false;
  var listening = false;
  var recognition = null;
  var currentAudio = null;
  var preferredVoice = null;
  var speechLocale = "en-IN";
  var langMode = "auto";
  var currentLang = "en";
  var lastDetectedLang = "en";
  var ttsProvider = "browser";
  var googleTtsReady = false;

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

  var orb = document.getElementById("va-orb");
  var statusEl = document.getElementById("va-status");
  var hintEl = document.getElementById("va-hint");
  var logEl = document.getElementById("va-log");
  var form = document.getElementById("va-form");
  var input = document.getElementById("va-input");
  var langSelect = document.getElementById("va-lang");
  var startBtn = document.getElementById("va-start");
  var endBtn = document.getElementById("va-end");
  var muteBtn = document.getElementById("va-mute-tts");
  var badge = document.getElementById("va-tts-badge");
  var quick = document.getElementById("va-quick");
  var lede = document.getElementById("va-lede");
  var worldDepth = document.querySelector(".va-world-depth");
  var waveCanvas = document.getElementById("va-wave");
  var waveCtx = waveCanvas ? waveCanvas.getContext("2d") : null;
  var waveMode = "idle";
  var wavePhase = 0;
  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
  } catch (e) {
    reduceMotion = false;
  }

  var SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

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

  function browserPreferredLang() {
    var list = [];
    try {
      if (navigator.languages && navigator.languages.length) {
        list = navigator.languages.slice();
      } else if (navigator.language) list = [navigator.language];
    } catch (e) {
      list = [];
    }
    for (var i = 0; i < list.length; i++) {
      var base = String(list[i] || "")
        .toLowerCase()
        .split("-")[0];
      if (isSupportedLang(base)) return base;
    }
    return "en";
  }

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
          /\b(vanakkam|vanakam|epdi|eppadi|enga|yenga|yenna|enna|irukka|irukku|sollunga|sollu|nandri|padippu)\b/g,
        weak: /\b(illa|illai|aama|romba|konjam|seri|sari)\b/g,
      },
      {
        lang: "hi",
        strong:
          /\b(namaste|namaskar|kaise|kaisa|kahan|kahaan|kya|chahiye|dhanyavad|mujhe|batao|kitna)\b/g,
        weak: /\b(hai|hain|hoga|karo|bahut|acha|accha)\b/g,
      },
      {
        lang: "ml",
        strong: /\b(namaskaram|entha|enthu|evide|parayu|nanni|kurichu)\b/g,
        weak: /\b(undu|alle|aanu|illa)\b/g,
      },
      {
        lang: "te",
        strong:
          /\b(namaskaram|enti|ela|ekkada|cheppu|cheppandi|meeru|kavali)\b/g,
        weak: /\b(undi|ledu|avunu|sare)\b/g,
      },
      {
        lang: "kn",
        strong: /\b(namaskara|enu|hege|elli|heli|neevu|beku|yelli)\b/g,
        weak: /\b(ide|illa|sari)\b/g,
      },
    ];
    var best = null;
    buckets.forEach(function (row) {
      var s = t.match(row.strong);
      var w = t.match(row.weak);
      var score = (s ? s.length * 2 : 0) + (w ? w.length : 0);
      if (score < 2 && !(s && s.length)) return;
      if (!best || score > best.score) best = { lang: row.lang, score: score };
    });
    return best ? best.lang : null;
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function setOrbMode(mode) {
    orb.classList.remove(
      "va-orb--listening",
      "va-orb--thinking",
      "va-orb--speaking",
    );
    document.body.classList.remove(
      "va-mode-listening",
      "va-mode-thinking",
      "va-mode-speaking",
    );
    if (mode) {
      orb.classList.add("va-orb--" + mode);
      document.body.classList.add("va-mode-" + mode);
      waveMode = mode;
    } else {
      waveMode = callActive ? "idle" : "idle";
    }
  }

  function resizeWave() {
    if (!waveCanvas || !waveCtx) return;
    var ratio = window.devicePixelRatio || 1;
    var cssW = waveCanvas.clientWidth || 640;
    var cssH = waveCanvas.clientHeight || 120;
    waveCanvas.width = Math.floor(cssW * ratio);
    waveCanvas.height = Math.floor(cssH * ratio);
    waveCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function drawWave() {
    if (!waveCanvas || !waveCtx) return;
    var w = waveCanvas.clientWidth || 640;
    var h = waveCanvas.clientHeight || 120;
    waveCtx.clearRect(0, 0, w, h);

    var amp =
      waveMode === "listening"
        ? 28
        : waveMode === "speaking"
          ? 34
          : waveMode === "thinking"
            ? 12
            : 6;
    var speed =
      waveMode === "speaking" ? 0.12 : waveMode === "listening" ? 0.09 : 0.035;
    wavePhase += speed;

    function strokeWave(color, offset, thickness, gain) {
      waveCtx.beginPath();
      for (var x = 0; x <= w; x += 4) {
        var y =
          h / 2 +
          Math.sin(x * 0.028 + wavePhase + offset) * amp * gain +
          Math.sin(x * 0.01 - wavePhase * 0.7) * (amp * 0.35 * gain);
        if (x === 0) waveCtx.moveTo(x, y);
        else waveCtx.lineTo(x, y);
      }
      waveCtx.strokeStyle = color;
      waveCtx.lineWidth = thickness;
      waveCtx.lineCap = "round";
      waveCtx.stroke();
    }

    strokeWave("rgba(227, 30, 36, 0.22)", 0, 6, 1.15);
    strokeWave("#E31E24", 0.4, 2.4, 1);
    strokeWave("rgba(10, 10, 10, 0.35)", 1.2, 1.5, 0.55);
  }

  function loopWave() {
    drawWave();
    if (!reduceMotion) requestAnimationFrame(loopWave);
  }

  function initParallax() {
    if (!worldDepth || reduceMotion) return;
    var targetX = 0;
    var targetY = 0;
    var curX = 0;
    var curY = 0;

    window.addEventListener(
      "pointermove",
      function (event) {
        var nx = (event.clientX / window.innerWidth - 0.5) * 2;
        var ny = (event.clientY / window.innerHeight - 0.5) * 2;
        targetX = nx * 8;
        targetY = ny * -6;
      },
      { passive: true },
    );

    function tick() {
      curX += (targetX - curX) * 0.06;
      curY += (targetY - curY) * 0.06;
      worldDepth.style.transform =
        "rotateX(" +
        (18 + curY) +
        "deg) rotateY(" +
        (-12 + curX) +
        "deg)";
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function applyLang(code, silent) {
    if (!isSupportedLang(code)) return;
    lastDetectedLang = code;
    currentLang = code;
    speechLocale = LOCALE_BY_LANG[code] || "en-IN";
    pickBrowserVoice();
    if (!silent) {
      setStatus(
        (langMode === "auto" ? "Auto · " : "") +
          "Detected " +
          (LABEL_BY_LANG[code] || code),
      );
    }
  }

  function requestLangParam() {
    return langMode === "auto" ? "auto" : currentLang;
  }

  function appendBubble(role, text) {
    var row = document.createElement("div");
    row.className =
      "va-bubble " + (role === "user" ? "va-bubble--user" : "va-bubble--agent");
    var who = document.createElement("strong");
    who.textContent = role === "user" ? "You" : "Adoro Voice Agent";
    var body = document.createElement("div");
    body.textContent = text;
    row.appendChild(who);
    row.appendChild(body);
    logEl.appendChild(row);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function renderSuggestions(list) {
    quick.innerHTML = "";
    (list || []).slice(0, 6).forEach(function (label) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "va-chip";
      btn.textContent = label;
      btn.addEventListener("click", function () {
        sendTurn(label, { fromVoice: false });
      });
      quick.appendChild(btn);
    });
  }

  function fillLanguages(languages) {
    langSelect.innerHTML = "";
    (languages || []).forEach(function (row) {
      var opt = document.createElement("option");
      opt.value = row.code;
      opt.textContent = row.nativeLabel || row.label || row.code;
      langSelect.appendChild(opt);
    });
    langSelect.value = langMode === "auto" ? "auto" : currentLang;
  }

  function pickBrowserVoice() {
    if (!window.speechSynthesis) return;
    var voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return;
    var locale = speechLocale.toLowerCase();
    var base = locale.split("-")[0];
    var scored = voices
      .map(function (v) {
        var lang = (v.lang || "").toLowerCase();
        var score = 0;
        if (lang === locale) score += 50;
        else if (lang.indexOf(base) === 0) score += 30;
        if (/google/i.test(v.name)) score += 20;
        if (/natural|neural|premium/i.test(v.name)) score += 8;
        if (/female|samantha|veena|raveena|shruti|kore/i.test(v.name))
          score += 4;
        return { v: v, score: score };
      })
      .sort(function (a, b) {
        return b.score - a.score;
      });
    preferredVoice = scored[0] ? scored[0].v : null;
  }

  function stopAudio() {
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.src = "";
      } catch (e) {
        /* ignore */
      }
      currentAudio = null;
    }
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (e2) {
        /* ignore */
      }
    }
  }

  function stopListening() {
    listening = false;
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

  function syncCallChrome() {
    if (startBtn) {
      startBtn.textContent = callActive ? "Call live" : "Start call";
      startBtn.disabled = callActive;
    }
    endBtn.disabled = !callActive;
    orb.setAttribute("aria-pressed", callActive ? "true" : "false");
  }

  function endCall() {
    callActive = false;
    syncCallChrome();
    stopListening();
    stopAudio();
    setOrbMode("");
    setStatus("Call ended");
    hintEl.textContent = "Tap Start call or the mic to begin again.";
  }

  function startCall() {
    if (!SpeechRecognition) {
      setStatus("Voice needs Chrome, Edge, or Safari");
      return;
    }
    callActive = true;
    syncCallChrome();
    hintEl.textContent =
      "Call live — speak naturally. Say “stop” to end.";
    beginListening();
  }

  function beginListening() {
    if (!callActive || busy || repliesMuted === "block") return;
    if (!SpeechRecognition) return;
    stopListening();
    stopAudio();

    recognition = new SpeechRecognition();
    recognition.lang =
      langMode === "auto"
        ? LOCALE_BY_LANG[lastDetectedLang] || speechLocale
        : speechLocale;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    var finalText = "";
    var gotResult = false;

    recognition.onstart = function () {
      listening = true;
      setOrbMode("listening");
      setStatus(
        "Listening… (" +
          (LABEL_BY_LANG[lastDetectedLang] || lastDetectedLang) +
          ")",
      );
    };

    recognition.onerror = function (event) {
      var err = event.error || "";
      stopListening();
      if (!callActive) return;
      if (err === "not-allowed") {
        setStatus("Microphone blocked — allow mic access");
        endCall();
      } else if (err === "no-speech") {
        setStatus("Didn’t catch that — listening again");
        setTimeout(beginListening, 400);
      } else if (err !== "aborted") {
        setStatus("Mic error: " + err);
        setTimeout(beginListening, 700);
      }
    };

    recognition.onend = function () {
      var was = listening;
      var text = finalText.trim();
      stopListening();
      if (!callActive) return;
      if (was && text) {
        if (/^(stop|end call|cancel|நிறுத்து|बंद|നിർത്തുക)$/i.test(text)) {
          endCall();
          return;
        }
        if (langMode === "auto") {
          var guess = detectLangFromTranscript(text);
          if (guess) applyLang(guess);
        }
        sendTurn(text, { fromVoice: true });
      } else if (was && !gotResult && callActive && !busy) {
        setTimeout(beginListening, 350);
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
      if (langMode === "auto") {
        var g = detectLangFromTranscript(heard);
        if (g) applyLang(g, !finalText);
      }
      if (!finalText && interim) {
        setStatus("Hearing: " + interim.slice(0, 48));
      }
    };

    try {
      recognition.start();
    } catch (e) {
      setStatus("Could not start microphone");
      setTimeout(beginListening, 800);
    }
  }

  function speakBrowser(text) {
    return new Promise(function (resolve) {
      if (!window.speechSynthesis || !text) {
        resolve();
        return;
      }
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = speechLocale;
      if (preferredVoice) utter.voice = preferredVoice;
      utter.rate = 1.02;
      utter.onend = function () {
        resolve();
      };
      utter.onerror = function () {
        resolve();
      };
      window.speechSynthesis.speak(utter);
    });
  }

  function speakGoogleWav(base64) {
    return new Promise(function (resolve) {
      try {
        var src = "data:audio/wav;base64," + base64;
        var audio = new Audio(src);
        currentAudio = audio;
        audio.onended = function () {
          currentAudio = null;
          resolve();
        };
        audio.onerror = function () {
          currentAudio = null;
          resolve();
        };
        var playPromise = audio.play();
        if (playPromise && playPromise.catch) {
          playPromise.catch(function () {
            resolve();
          });
        }
      } catch (e) {
        resolve();
      }
    });
  }

  async function speakReply(payload) {
    if (repliesMuted) return;
    setOrbMode("speaking");
    setStatus(
      payload.ttsProvider === "gemini-tts"
        ? "Speaking · Google voice"
        : "Speaking · browser voice",
    );
    if (payload.googleAudioBase64) {
      await speakGoogleWav(payload.googleAudioBase64);
      return;
    }
    await speakBrowser(payload.voice || payload.reply || "");
  }

  async function sendTurn(raw, opts) {
    var text = (raw || "").trim();
    if (!text || busy) return;
    busy = true;
    stopListening();
    stopAudio();

    if (langMode === "auto") {
      var guessed = detectLangFromTranscript(text);
      if (guessed) applyLang(guessed, !(opts && opts.fromVoice));
    }

    appendBubble("user", text);
    history.push({ role: "user", content: text });
    input.value = "";
    setOrbMode("thinking");
    setStatus("Thinking…");

    try {
      var res = await fetch(API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          message: text,
          history: history.slice(-8),
          lang: requestLangParam(),
          speak: !repliesMuted,
        }),
      });
      var data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");

      if (isSupportedLang(data.lang)) applyLang(data.lang, true);
      if (data.speechLocale) {
        speechLocale = data.speechLocale;
        pickBrowserVoice();
      }
      if (data.ttsProvider) ttsProvider = data.ttsProvider;
      updateBadge(data);

      history.push({ role: "assistant", content: data.reply });
      appendBubble("agent", data.reply);
      renderSuggestions(data.suggestions || []);

      await speakReply(data);
    } catch (err) {
      appendBubble(
        "agent",
        "I couldn’t reach the agent just now. Try again, or call 0422-4370439.",
      );
      setStatus("Connection issue");
    } finally {
      busy = false;
      setOrbMode("");
      if (callActive) {
        setStatus("Listening again…");
        setTimeout(beginListening, 280);
      } else {
        setStatus("Ready when you are");
      }
    }
  }

  function updateBadge(data) {
    if (!badge) return;
    if (data && data.ttsProvider === "gemini-tts") {
      badge.textContent =
        "Google TTS · " + (data.ttsVoice || "Kore");
      badge.classList.add("va-badge--google");
      googleTtsReady = true;
      ttsProvider = "gemini-tts";
    } else if (googleTtsReady || ttsProvider === "gemini-tts") {
      badge.textContent = "Google TTS ready";
      badge.classList.add("va-badge--google");
    } else {
      badge.textContent = "Browser voice · Gemini chat";
      badge.classList.remove("va-badge--google");
    }
  }

  async function bootstrap() {
    lastDetectedLang = browserPreferredLang();
    currentLang = lastDetectedLang;
    speechLocale = LOCALE_BY_LANG[currentLang] || "en-IN";
    try {
      var res = await fetch(API + "?lang=auto", { headers: { Accept: "application/json" } });
      var data = await res.json();
      if (data.agent && data.agent.tagline) lede.textContent = data.agent.tagline;
      if (data.welcome) {
        appendBubble("agent", data.welcome);
      }
      fillLanguages(data.languages || []);
      renderSuggestions(data.suggestions || []);
      if (data.tts) {
        ttsProvider = data.tts.provider;
        googleTtsReady = Boolean(data.tts.configured);
        updateBadge({
          ttsProvider: data.tts.provider,
          ttsVoice: data.tts.voice,
        });
      }
      setStatus(
        data.tts && data.tts.configured
          ? "Google voice ready — tap to start"
          : "Voice ready — tap to start",
      );
    } catch (e) {
      setStatus("Could not load agent — refresh");
      fillLanguages([
        { code: "auto", nativeLabel: "Auto" },
        { code: "en", nativeLabel: "English" },
        { code: "ta", nativeLabel: "தமிழ்" },
        { code: "hi", nativeLabel: "हिन्दी" },
        { code: "ml", nativeLabel: "മലയാളം" },
        { code: "te", nativeLabel: "తెలుగు" },
        { code: "kn", nativeLabel: "ಕನ್ನಡ" },
      ]);
    }
    pickBrowserVoice();
  }

  orb.addEventListener("click", function () {
    if (callActive) endCall();
    else startCall();
  });

  if (startBtn) {
    startBtn.addEventListener("click", function () {
      if (!callActive) startCall();
    });
  }

  endBtn.addEventListener("click", endCall);

  muteBtn.addEventListener("click", function () {
    repliesMuted = !repliesMuted;
    muteBtn.textContent = repliesMuted ? "Unmute replies" : "Mute replies";
    if (repliesMuted) stopAudio();
  });

  langSelect.addEventListener("change", function () {
    var next = langSelect.value;
    if (next === "auto") {
      langMode = "auto";
      setStatus("Auto language on");
    } else if (isSupportedLang(next)) {
      langMode = next;
      applyLang(next, true);
      setStatus("Language locked · " + (LABEL_BY_LANG[next] || next));
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!callActive) {
      callActive = true;
      orb.setAttribute("aria-pressed", "true");
      endBtn.disabled = false;
    }
    sendTurn(input.value, { fromVoice: false });
  });

  if (window.speechSynthesis) {
    pickBrowserVoice();
    window.speechSynthesis.onvoiceschanged = pickBrowserVoice;
  }

  if (!SpeechRecognition) {
    hintEl.textContent =
      "This browser can’t use the mic. Type your questions below, or open in Chrome.";
  }

  resizeWave();
  window.addEventListener("resize", resizeWave);
  if (waveCtx) {
    if (reduceMotion) drawWave();
    else loopWave();
  }
  initParallax();
  bootstrap();
})();
