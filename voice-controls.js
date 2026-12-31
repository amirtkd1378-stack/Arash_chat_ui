(() => {
  "use strict";
  const chat = document.getElementById("chat");
  const composer = document.querySelector(".composer-bottom");
  const message = document.getElementById("message");
  const status = document.getElementById("status");
  if (!chat || !composer || !message) return;

  const style = document.createElement("style");
  style.textContent = `
    .arash-voice-btn{border:1px solid rgba(120,207,255,.35);background:#12314d;color:#e9f7ff;border-radius:11px;padding:9px 12px;font:inherit;font-size:12px;cursor:pointer}
    .arash-voice-btn[aria-pressed="true"]{background:#7a2630;border-color:#ff9da8;color:#fff}
    .arash-voice-btn:disabled{opacity:.45;cursor:not-allowed}
    .arash-speak-row{display:flex;justify-content:flex-start;margin-top:8px}
    .arash-speak-btn{border:1px solid rgba(120,207,255,.25);background:rgba(17,48,73,.82);color:#cdeaff;border-radius:9px;padding:6px 10px;font:inherit;font-size:11px;cursor:pointer}
    .arash-voice-note{font-size:10px;color:#91a9bf;margin:4px 2px 0}
    @media(max-width:760px){.arash-voice-btn{padding:9px 10px;font-size:11px}}
  `;
  document.head.append(style);

  const recognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = document.createElement("button");
  mic.type = "button";
  mic.className = "arash-voice-btn";
  mic.textContent = "🎙 گفتار";
  mic.title = "تبدیل گفتار فارسی به متن";
  mic.setAttribute("aria-label", "شروع یا توقف گفتار فارسی");
  if (!recognitionApi) {
    mic.disabled = true;
    mic.title = "تشخیص گفتار در این مرورگر پشتیبانی نمی‌شود؛ از مرورگر سازگار استفاده کن.";
  }
  const speakAll = document.createElement("button");
  speakAll.type = "button";
  speakAll.className = "arash-voice-btn";
  speakAll.textContent = "🔊 توقف صدا";
  speakAll.hidden = true;
  speakAll.title = "توقف خواندن پاسخ";
  composer.insertBefore(mic, composer.querySelector("#send"));
  composer.insertBefore(speakAll, composer.querySelector("#send"));

  let recognition = null;
  let listening = false;
  let speaking = false;
  let currentUtterance = null;

  function setStatus(text) {
    if (status) status.textContent = text;
  }
  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    speaking = false;
    currentUtterance = null;
    speakAll.hidden = true;
  }
  function speak(text) {
    if (!("speechSynthesis" in window)) {
      setStatus("خواندن صوتی در این مرورگر پشتیبانی نمی‌شود.");
      return;
    }
    stopSpeaking();
    const clean = String(text || "").replace(/https?:\/\/\S+/g, " ").trim();
    if (!clean) return;
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "fa-IR";
    utterance.rate = 0.94;
    utterance.pitch = 1;
    currentUtterance = utterance;
    speaking = true;
    speakAll.hidden = false;
    utterance.onend = utterance.onerror = () => {
      if (currentUtterance === utterance) stopSpeaking();
    };
    window.speechSynthesis.speak(utterance);
    setStatus("در حال خواندن پاسخ با صدای مرورگر...");
  }
  speakAll.addEventListener("click", stopSpeaking);

  if (recognitionApi) {
    recognition = new recognitionApi();
    recognition.lang = "fa-IR";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onstart = () => {
      listening = true;
      mic.textContent = "■ توقف گفتار";
      mic.setAttribute("aria-pressed", "true");
      setStatus("گوش می‌دهم؛ فارسی صحبت کن...");
    };
    recognition.onresult = (event) => {
      let finalText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) finalText += event.results[i][0].transcript;
      }
      if (finalText.trim()) {
        const prefix = message.value.trim() ? message.value.trim() + " " : "";
        message.value = prefix + finalText.trim();
        message.dispatchEvent(new Event("input", { bubbles: true }));
        message.focus();
        setStatus("گفتار به متن تبدیل شد؛ برای ارسال دکمه ارسال را بزن.");
      }
    };
    recognition.onerror = (event) => {
      setStatus(event.error === "not-allowed"
        ? "دسترسی میکروفن داده نشد؛ مجوز میکروفن مرورگر را بررسی کن."
        : "تشخیص گفتار ناموفق بود: " + event.error);
    };
    recognition.onend = () => {
      listening = false;
      mic.textContent = "🎙 گفتار";
      mic.setAttribute("aria-pressed", "false");
    };
    mic.addEventListener("click", () => {
      if (listening) recognition.stop();
      else {
        try { recognition.start(); }
        catch (error) { setStatus("شروع میکروفن ممکن نشد؛ دوباره تلاش کن."); }
      }
    });
  }

  function attachSpeakButton(node) {
    if (!(node instanceof HTMLElement) || !node.classList.contains("bot") || node.classList.contains("name-setup") || node.dataset.voiceReady === "1") return;
    const text = node.textContent.trim();
    if (!text) return;
    node.dataset.voiceReady = "1";
    const row = document.createElement("div");
    row.className = "arash-speak-row";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "arash-speak-btn";
    button.textContent = "🔊 پخش صوتی پاسخ";
    button.addEventListener("click", () => speak(text));
    row.append(button);
    node.append(row);
  }

  for (const node of chat.children) attachSpeakButton(node);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLElement) attachSpeakButton(node);
      }
    }
  });
  observer.observe(chat, { childList: true });
  window.addEventListener("beforeunload", stopSpeaking);
})();
