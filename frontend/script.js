// MediGuide frontend — talks to the FastAPI backend at /api/chat.
// When developing locally with `vercel dev` or `uvicorn`, this same
// relative path works because the frontend is served from the same origin.

const chatLog = document.getElementById("chat-log");
const composer = document.getElementById("composer");
const input = document.getElementById("input");
const sendBtn = document.getElementById("send-btn");
const statusPill = document.getElementById("status-pill");

const API_BASE = ""; // same-origin; set to e.g. "https://your-app.vercel.app" if hosted separately

let history = [];
let isSending = false;

function autoGrow() {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 140) + "px";
}
input.addEventListener("input", autoGrow);

function scrollToBottom() {
  chatLog.scrollTop = chatLog.scrollHeight;
}

function addMessage(role, text) {
  const wrapper = document.createElement("div");
  wrapper.className = `msg msg-${role}`;
  const bubble = document.createElement("div");
  bubble.className = "msg-bubble";
  bubble.textContent = text;
  wrapper.appendChild(bubble);
  chatLog.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function addLoadingMessage() {
  const wrapper = document.createElement("div");
  wrapper.className = "msg msg-assistant msg-loading";
  wrapper.innerHTML = `
    <div class="msg-bubble">
      <svg class="pulse-line" viewBox="0 0 120 20" xmlns="http://www.w3.org/2000/svg">
        <path d="M0,10 L35,10 L42,2 L50,18 L58,10 L120,10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>`;
  chatLog.appendChild(wrapper);
  scrollToBottom();
  return wrapper;
}

function setOffline(isOffline) {
  statusPill.classList.toggle("offline", isOffline);
  statusPill.innerHTML = isOffline
    ? `<span class="dot"></span> Connection issue`
    : `<span class="dot"></span> Connected`;
}

async function sendMessage(message) {
  isSending = true;
  sendBtn.disabled = true;

  addMessage("user", message);
  history.push({ role: "user", content: message });
  const loadingEl = addLoadingMessage();

  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history: history.slice(0, -1) }),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      throw new Error(errBody.detail || `Request failed (${res.status})`);
    }

    const data = await res.json();
    loadingEl.remove();
    addMessage("assistant", data.reply);
    history.push({ role: "assistant", content: data.reply });
    setOffline(false);
  } catch (err) {
    loadingEl.remove();
    addMessage(
      "error",
      `Something went wrong reaching MediGuide: ${err.message}. If this persists, the server may be missing its ANTHROPIC_API_KEY.`
    );
    setOffline(true);
  } finally {
    isSending = false;
    sendBtn.disabled = false;
  }
}

composer.addEventListener("submit", (e) => {
  e.preventDefault();
  const message = input.value.trim();
  if (!message || isSending) return;
  input.value = "";
  autoGrow();
  sendMessage(message);
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    composer.requestSubmit();
  }
});
