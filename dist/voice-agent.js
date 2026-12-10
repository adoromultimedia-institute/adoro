(function () {
  'use strict';
  if (window.__adoroVoiceLoaded) return;
  window.__adoroVoiceLoaded = true;

  var config = Object.assign({
    browserModel: true,
    model: 'onnx-community/Qwen2.5-0.5B-Instruct'
  }, window.ADORO_CHAT_CONFIG || {}, window.ADORO_VOICE_CONFIG || {});

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  var recognition = null;
  var messages = [];
  var localGeneratorPromise;
  var listening = false;
  var speaking = false;

  var launcher = document.createElement('button');
  launcher.className = 'adoro-voice-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Open Adoro AI Voice Agent');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/></svg>';

  var panel = document.createElement('div');
  panel.className = 'adoro-voice-panel';
  panel.setAttribute('role', 'dialog');
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Adoro AI Voice Agent');
  panel.innerHTML = '<div class="adoro-voice-head"><strong>Adoro AI Voice Agent</strong><small>Speak to ask about courses, admissions or placements</small></div>' +
    '<div class="adoro-voice-status"><span class="adoro-voice-dot" aria-hidden="true"></span><span class="adoro-voice-status-text">Tap Start talking to begin</span></div>' +
    '<div class="adoro-voice-log" aria-live="polite"></div>' +
    '<div class="adoro-voice-actions"><button type="button" class="adoro-voice-talk">Start talking</button><button type="button" class="adoro-voice-stop" hidden>Stop</button></div>';

  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  var log = panel.querySelector('.adoro-voice-log');
  var statusText = panel.querySelector('.adoro-voice-status-text');
  var talkBtn = panel.querySelector('.adoro-voice-talk');
  var stopBtn = panel.querySelector('.adoro-voice-stop');

  function setStatus(text, mode) {
    statusText.textContent = text;
    panel.classList.toggle('is-listening', mode === 'listening');
    panel.classList.toggle('is-speaking', mode === 'speaking');
    launcher.classList.toggle('is-listening', mode === 'listening');
  }

  function addLine(text, role) {
    var el = document.createElement('div');
    el.className = 'adoro-voice-line ' + role;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    messages.push({ role: role === 'user' ? 'user' : 'assistant', content: text });
  }

  function speak(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    speaking = true;
    setStatus('Speaking…', 'speaking');
    utterance.onend = function () {
      speaking = false;
      if (!listening) setStatus(SpeechRecognition ? 'Tap Start talking when you are ready' : 'Voice reply ready. Speech recognition is unavailable in this browser.', 'idle');
    };
    utterance.onerror = function () {
      speaking = false;
      if (!listening) setStatus('Ready', 'idle');
    };
    window.speechSynthesis.speak(utterance);
  }

  async function getLocalGenerator() {
    if (!config.browserModel) throw new Error('Browser model disabled');
    if (!localGeneratorPromise) {
      localGeneratorPromise = import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2').then(async function (module) {
        module.env.allowLocalModels = false;
        module.env.allowRemoteModels = true;
        try {
          return await module.pipeline('text-generation', config.model, { device: 'webgpu', dtype: 'q4' });
        } catch (webgpuError) {
          return await module.pipeline('text-generation', config.model, { device: 'wasm', dtype: 'q4' });
        }
      });
    }
    return localGeneratorPromise;
  }

  async function askLocal(text) {
    setStatus('Loading private browser AI…', 'speaking');
    var generator = await getLocalGenerator();
    var promptMessages = [
      { role: 'system', content: 'You are Adoro Multimedia\'s helpful voice admissions assistant. Answer briefly about courses, admissions and placements. Use only this context: Adoro offers multimedia, animation, visual communication, UI/UX, web design, full stack and related creative courses. Never invent fees, dates, accreditation or placement statistics. If unsure, recommend submitting an enquiry or calling the campus.' },
      ...messages.slice(-8)
    ];
    var output = await generator(promptMessages, { max_new_tokens: 140, temperature: 0.3, do_sample: true, return_full_text: false });
    var generated = output?.[0]?.generated_text;
    var reply = Array.isArray(generated) ? generated[generated.length - 1]?.content : generated;
    return typeof reply === 'string' && reply.trim() ? reply.trim() : 'Please leave an enquiry and our team will help you.';
  }

  async function ask(text) {
    addLine(text, 'user');
    talkBtn.disabled = true;
    setStatus('Thinking…', 'speaking');
    try {
      var response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, history: messages.slice(-10) })
      });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Voice request failed');
      addLine(data.reply, 'bot');
      speak(data.reply);
    } catch (error) {
      try {
        var localReply = await askLocal(text);
        addLine(localReply, 'bot');
        speak(localReply);
      } catch (browserError) {
        var fallback = 'I could not reach the local AI right now. Please use the chat assistant, WhatsApp, or call Adoro for help.';
        addLine(fallback, 'bot');
        speak(fallback);
      }
    } finally {
      talkBtn.disabled = false;
    }
  }

  function stopListening() {
    listening = false;
    talkBtn.hidden = false;
    stopBtn.hidden = true;
    talkBtn.textContent = 'Start talking';
    if (recognition) {
      try { recognition.stop(); } catch (error) {}
    }
    if (!speaking) setStatus(SpeechRecognition ? 'Tap Start talking when you are ready' : 'Speech recognition is unavailable in this browser.', 'idle');
  }

  function startListening() {
    if (!SpeechRecognition) {
      setStatus('Speech recognition is unavailable in this browser. Use the chat assistant instead.', 'idle');
      return;
    }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    speaking = false;
    if (!recognition) {
      recognition = new SpeechRecognition();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = function (event) {
        var transcript = event.results?.[0]?.[0]?.transcript;
        stopListening();
        if (transcript && transcript.trim()) ask(transcript.trim());
      };
      recognition.onerror = function () {
        stopListening();
        setStatus('Could not hear that. Tap Start talking to try again.', 'idle');
      };
      recognition.onend = function () {
        if (listening) stopListening();
      };
    }
    listening = true;
    talkBtn.hidden = true;
    stopBtn.hidden = false;
    setStatus('Listening… speak now', 'listening');
    try {
      recognition.start();
    } catch (error) {
      stopListening();
      setStatus('Microphone is busy. Tap Start talking to try again.', 'idle');
    }
  }

  function openPanel() {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    launcher.setAttribute('aria-label', 'Close Adoro AI Voice Agent');
    if (!log.children.length) {
      var greeting = 'Hi! I am the Adoro voice agent. Ask me about courses, admissions or placements.';
      addLine(greeting, 'bot');
      speak(greeting);
    }
    if (!SpeechRecognition) setStatus('Speech recognition is unavailable in this browser. Use the chat assistant instead.', 'idle');
  }

  function closePanel() {
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    launcher.setAttribute('aria-label', 'Open Adoro AI Voice Agent');
    stopListening();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    speaking = false;
  }

  launcher.addEventListener('click', function () {
    if (panel.hidden) openPanel();
    else closePanel();
  });
  talkBtn.addEventListener('click', startListening);
  stopBtn.addEventListener('click', stopListening);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !panel.hidden) closePanel();
  });
})();
