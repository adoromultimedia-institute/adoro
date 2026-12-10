(function () {
  'use strict';
  if (window.__adoroChatLoaded) return;
  window.__adoroChatLoaded = true;

  var config = Object.assign({
    browserModel: true,
    model: 'onnx-community/Qwen2.5-0.5B-Instruct'
  }, window.ADORO_CHAT_CONFIG || {});
  var whatsapp = config.whatsappNumber || '';
  var messages = [];
  var localGeneratorPromise;
  var launcher = document.createElement('button');
  launcher.className = 'adoro-chat-launcher';
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'Open Adoro AI chat');
  launcher.setAttribute('aria-expanded', 'false');
  launcher.textContent = '💬';

  var panel = document.createElement('div');
  panel.className = 'adoro-chat-panel';
  panel.setAttribute('role', 'dialog');
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Adoro AI chat');
  panel.innerHTML = '<div class="adoro-chat-head"><strong>Adoro AI Assistant</strong><small>Ask about courses, admissions or placements</small></div>' +
    '<div class="adoro-chat-messages" aria-live="polite"></div>' +
    '<div class="adoro-chat-quick"><button type="button">Courses</button><button type="button">Admission enquiry</button><button type="button">Placement help</button></div>' +
    '<div class="adoro-chat-lead"><input name="name" placeholder="Your name" aria-label="Your name"><input name="phone" placeholder="Phone / WhatsApp" aria-label="Phone or WhatsApp"><button type="button">Send enquiry</button></div>' +
    '<a class="adoro-chat-whatsapp" target="_blank" rel="noopener">Continue on WhatsApp</a>' +
    '<form class="adoro-chat-compose"><input name="message" autocomplete="off" placeholder="Type your question…" aria-label="Message"><button type="submit">Send</button></form>';
  document.body.appendChild(launcher);
  document.body.appendChild(panel);

  var messageBox = panel.querySelector('.adoro-chat-messages');
  var form = panel.querySelector('.adoro-chat-compose');
  var input = form.querySelector('input');
  var lead = panel.querySelector('.adoro-chat-lead');
  var whatsappLink = panel.querySelector('.adoro-chat-whatsapp');

  function addMessage(text, role) {
    var el = document.createElement('div');
    el.className = 'adoro-chat-message ' + role;
    el.textContent = text;
    messageBox.appendChild(el);
    messageBox.scrollTop = messageBox.scrollHeight;
    messages.push({ role: role === 'user' ? 'user' : 'assistant', content: text });
  }
  function showLead() { lead.classList.add('is-visible'); }
  function showWhatsApp(text) {
    if (!whatsapp) return;
    whatsappLink.href = 'https://wa.me/' + whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(text || 'Hello, I would like an enquiry about Adoro Multimedia.');
    whatsappLink.classList.add('is-visible');
  }
  function syncViewportHeight() {
    if (!window.visualViewport) return;
    document.documentElement.style.setProperty('--adoro-chat-vh', window.visualViewport.height + 'px');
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
    addMessage('Loading the private browser AI for the first time…', 'bot');
    var generator = await getLocalGenerator();
    var promptMessages = [
      { role: 'system', content: 'You are Adoro Multimedia\'s helpful admissions assistant. Answer briefly about courses, admissions and placements. Use only this context: Adoro offers multimedia, animation, visual communication, UI/UX, web design, full stack and related creative courses. Never invent fees, dates, accreditation or placement statistics. If unsure, recommend submitting an enquiry.' },
      ...messages.filter(function (message) { return message.content !== 'Loading the private browser AI for the first time…'; }).slice(-8)
    ];
    var output = await generator(promptMessages, { max_new_tokens: 160, temperature: 0.3, do_sample: true, return_full_text: false });
    var generated = output?.[0]?.generated_text;
    var reply = Array.isArray(generated) ? generated[generated.length - 1]?.content : generated;
    return typeof reply === 'string' && reply.trim() ? reply.trim() : 'Please submit an enquiry and our team will help you.';
  }
  async function ask(text) {
    addMessage(text, 'user');
    input.disabled = true;
    try {
      var response = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, history: messages.slice(-10) }) });
      var data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Chat request failed');
      addMessage(data.reply, 'bot');
      if (data.suggestLead) showLead();
      if (data.whatsappText) showWhatsApp(data.whatsappText);
    } catch (error) {
      try {
        var localReply = await askLocal(text);
        addMessage(localReply, 'bot');
        if (/admission|enroll|join|fee|course|contact|call|phone/i.test(text)) showLead();
        showWhatsApp(text);
      } catch (browserError) {
        addMessage('The local AI is unavailable. Start Ollama with `npm run chat`, or leave your details below and our team can contact you.', 'bot');
        showLead();
        showWhatsApp(text);
      }
    } finally { input.disabled = false; input.focus(); }
  }
  launcher.addEventListener('click', function () {
    panel.hidden = !panel.hidden;
    launcher.setAttribute('aria-expanded', String(!panel.hidden));
    launcher.setAttribute('aria-label', panel.hidden ? 'Open Adoro AI chat' : 'Close Adoro AI chat');
    if (!panel.hidden && !messageBox.children.length) addMessage('Hi! I can help with Adoro courses, admissions and placements. What would you like to know?', 'bot');
    if (!panel.hidden) input.focus();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !panel.hidden) {
      panel.hidden = true;
      launcher.setAttribute('aria-expanded', 'false');
      launcher.setAttribute('aria-label', 'Open Adoro AI chat');
    }
  });
  if (window.visualViewport) {
    syncViewportHeight();
    window.visualViewport.addEventListener('resize', syncViewportHeight);
  }
  form.addEventListener('submit', function (event) { event.preventDefault(); var text = input.value.trim(); if (text) { input.value = ''; ask(text); } });
  panel.querySelectorAll('.adoro-chat-quick button').forEach(function (button) { button.addEventListener('click', function () { ask(button.textContent); }); });
  lead.querySelector('button').addEventListener('click', async function () {
    var name = lead.querySelector('[name=name]').value.trim();
    var phone = lead.querySelector('[name=phone]').value.trim();
    if (!name || !phone) return addMessage('Please enter your name and phone number so we can follow up.', 'bot');
    try { await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, phone: phone, page: location.href, transcript: messages }) }); addMessage('Thanks! Your enquiry has been saved for the Adoro team.', 'bot'); showWhatsApp('Hello, I am ' + name + '. My number is ' + phone + '. I would like an Adoro enquiry.'); }
    catch (error) { addMessage('I could not save the enquiry locally. Please use WhatsApp to contact the team.', 'bot'); showWhatsApp(); }
  });
}());
