const openButton = document.getElementById("openEnvelope");
const envelope = document.getElementById("envelope");
const intro = document.getElementById("intro");
const reveal = document.getElementById("reveal");
const card = document.getElementById("scratchCard");
const canvas = document.getElementById("scratchCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const hint = document.getElementById("hint");
const instruction = document.getElementById("instruction");
const belowCardHint = document.getElementById("belowCardHint");
const progressBar = document.getElementById("progressBar");
const confetti = document.getElementById("confetti");
const revealAllButton = document.getElementById("revealAll");
const restartButton = document.getElementById("restart");
const rsvp = document.getElementById("rsvp");
let rsvpForm = document.getElementById("rsvpForm");
let rsvpNameInput = document.getElementById("rsvpName");
let rsvpHoneypot = document.getElementById("rsvpWebsite");
const rsvpResponse = document.getElementById("rsvpResponse");

const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbyoRzTMwoS3B2jUdkX88qYtPDSqOG0s5VQRTUCF5LEbjfga5x8cjWWGgwLumIuhlM0/exec";

const BRUSH_RADIUS = 24;
const REVEAL_AT = 0.5; // 50 % raspado = se muestra todo

let isScratching = false;
let hasRevealed = false;
let lastPoint = null;
let strokeCount = 0;
let layerWidth = 0;
let progressFrame = 0;

/* ---------- Paso 1: abrir el sobre ---------- */
openButton.addEventListener("click", () => {
  if (openButton.disabled) return;
  openButton.disabled = true;
  envelope.classList.add("open");

  window.setTimeout(() => {
    intro.classList.add("hidden");
    reveal.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
    // Espera a que la tarjeta tenga tamaño real y las fuentes estén listas.
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    fontsReady.then(() => requestAnimationFrame(setupScratchLayer));
  }, 1100);
});

/* ---------- Paso 2: capa dorada para raspar ---------- */
function setupScratchLayer() {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  // En iPhone se limita la densidad para no agotar memoria del canvas.
  const ratio = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
  const w = rect.width;
  const h = rect.height;
  layerWidth = w;

  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.globalCompositeOperation = "source-over";

  // Lámina dorada metálica
  const gold = ctx.createLinearGradient(0, 0, w, h);
  gold.addColorStop(0, "#c99a35");
  gold.addColorStop(0.2, "#f7dc8c");
  gold.addColorStop(0.4, "#d9a944");
  gold.addColorStop(0.6, "#fbe7a6");
  gold.addColorStop(0.8, "#cf9e3b");
  gold.addColorStop(1, "#f2c75c");
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, w, h);

  // Brillo diagonal
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  for (let x = -h; x < w + h; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h, h);
    ctx.stroke();
  }
  ctx.restore();

  // Destellos
  ctx.save();
  ctx.fillStyle = "rgba(255, 255, 255, .75)";
  for (let i = 0; i < 40; i++) {
    const r = Math.random() * 1.6 + 0.4;
    ctx.beginPath();
    ctx.arc(Math.random() * w, Math.random() * h, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Marco interior
  ctx.save();
  ctx.strokeStyle = "rgba(255, 250, 230, .7)";
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  roundRect(14, 14, w - 28, h - 28, 12);
  ctx.stroke();
  ctx.restore();

  // Textos sobre la lámina
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#6b4a12";

  ctx.font = `400 ${Math.round(w * 0.11)}px "Great Vibes", cursive`;
  ctx.fillText("Una bendición", w / 2, h * 0.2);
  ctx.fillText("especial", w / 2, h * 0.28);

  ctx.font = `${Math.round(w * 0.12)}px serif`;
  ctx.fillText("✦", w / 2, h * 0.42);

  ctx.font = `700 ${Math.round(w * 0.042)}px Montserrat, sans-serif`;
  ctx.fillText("R A S P A   A Q U Í", w / 2, h * 0.54);

  ctx.font = `500 ${Math.round(w * 0.034)}px Montserrat, sans-serif`;
  ctx.fillText("y descubre todos los detalles", w / 2, h * 0.6);

  ctx.font = `400 ${Math.round(w * 0.07)}px "Great Vibes", cursive`;
  ctx.fillText("Con cariño, te esperamos ♡", w / 2, h * 0.86);

  resetState();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function resetState() {
  hasRevealed = false;
  isScratching = false;
  lastPoint = null;
  strokeCount = 0;
  card.classList.remove("revealed");
  confetti.innerHTML = "";
  progressBar.style.width = "0%";
  hint.textContent = "✨ Sigue raspando hasta descubrirla";
  instruction.textContent = "Raspa la tarjeta dorada con tu dedo o con el mouse.";
  belowCardHint.classList.add("hidden");
  revealAllButton.classList.add("hidden");
  rsvp.classList.add("hidden");
  rsvpForm.reset();
  rsvpResponse.textContent = "";
}

/* ---------- Raspado ---------- */
function getPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function scratchTo(point) {
  ctx.globalCompositeOperation = "destination-out";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = BRUSH_RADIUS * 2;

  ctx.beginPath();
  if (lastPoint) {
    // Une los puntos para que el trazo no quede punteado al mover rápido.
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  } else {
    ctx.arc(point.x, point.y, BRUSH_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  lastPoint = point;

  strokeCount++;
  if (strokeCount === 6) revealAllButton.classList.remove("hidden");
  if (!progressFrame) {
    progressFrame = requestAnimationFrame(() => {
      progressFrame = 0;
      checkScratchProgress();
    });
  }
}

function checkScratchProgress() {
  if (hasRevealed) return;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const step = 4 * 24; // muestreo ligero para teléfonos
  let cleared = 0;
  let samples = 0;
  for (let i = 3; i < data.length; i += step) {
    samples++;
    if (data[i] < 40) cleared++;
  }
  const pct = cleared / samples;
  progressBar.style.width = `${Math.min(100, (pct / REVEAL_AT) * 100)}%`;
  if (pct >= REVEAL_AT) revealInvitation();
}

function revealInvitation() {
  if (hasRevealed) return;
  hasRevealed = true;
  isScratching = false;
  lastPoint = null;
  progressBar.style.width = "100%";
  card.classList.add("revealed"); // la capa dorada se desvanece (sin voltear la tarjeta)
  hint.textContent = "💙 ¡Sorpresa! Te esperamos en el bautizo de Aarón y Liam";
  instruction.textContent = "¡Aquí está tu invitación!";
  belowCardHint.classList.remove("hidden");
  revealAllButton.classList.add("hidden");
  launchConfetti();
}

canvas.addEventListener("transitionend", (event) => {
  if (event.target === canvas && event.propertyName === "opacity" && hasRevealed) {
    rsvp.classList.remove("hidden");
  }
});

function launchConfetti() {
  const colors = ["#f2c75c", "#ffe08a", "#8fd0dd", "#5fb3c4", "#ffffff"];
  confetti.innerHTML = "";
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement("i");
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.6}s`;
    piece.style.animationDuration = `${1.8 + Math.random() * 1.2}s`;
    confetti.appendChild(piece);
  }
  window.setTimeout(() => { confetti.innerHTML = ""; }, 3800);
}

canvas.addEventListener("pointerdown", (event) => {
  if (hasRevealed) return;
  event.preventDefault();
  isScratching = true;
  lastPoint = null;
  if (canvas.setPointerCapture) canvas.setPointerCapture(event.pointerId);
  scratchTo(getPoint(event));
});

canvas.addEventListener("pointermove", (event) => {
  if (!isScratching || hasRevealed) return;
  event.preventDefault();
  scratchTo(getPoint(event));
});

function stopScratching() {
  isScratching = false;
  lastPoint = null;
}
canvas.addEventListener("pointerup", stopScratching);
canvas.addEventListener("pointercancel", stopScratching);
canvas.addEventListener("pointerleave", stopScratching);

// Safari en iPhone: evita que la página se desplace o haga zoom mientras se raspa.
["touchstart", "touchmove"].forEach((type) => {
  canvas.addEventListener(type, (event) => {
    if (!hasRevealed) event.preventDefault();
  }, { passive: false });
});

// Si cambia el ancho (girar el teléfono) antes de descubrirla, se redibuja la capa.
// Se ignora el cambio de alto que provoca la barra de Safari al hacer scroll.
window.addEventListener("resize", () => {
  if (reveal.classList.contains("hidden") || hasRevealed) return;
  const width = canvas.getBoundingClientRect().width;
  if (Math.abs(width - layerWidth) > 2) setupScratchLayer();
});

revealAllButton.addEventListener("click", revealInvitation);

function ensureRSVPForm() {
  if (rsvpForm) return;

  const actions = rsvp.querySelector(".rsvp-actions");
  rsvpForm = document.createElement("form");
  rsvpForm.className = "rsvp-form";
  rsvpForm.id = "rsvpForm";

  const label = document.createElement("label");
  label.className = "rsvp-label";
  label.htmlFor = "rsvpName";
  label.textContent = "Tu nombre";

  rsvpNameInput = document.createElement("input");
  rsvpNameInput.className = "rsvp-input";
  rsvpNameInput.id = "rsvpName";
  rsvpNameInput.name = "name";
  rsvpNameInput.type = "text";
  rsvpNameInput.autocomplete = "name";
  rsvpNameInput.maxLength = 100;
  rsvpNameInput.required = true;

  rsvpHoneypot = document.createElement("input");
  rsvpHoneypot.id = "rsvpWebsite";
  rsvpHoneypot.name = "website";
  rsvpHoneypot.type = "text";
  rsvpHoneypot.tabIndex = -1;
  rsvpHoneypot.autocomplete = "off";
  rsvpHoneypot.hidden = true;

  rsvpForm.append(label, rsvpNameInput, actions, rsvpHoneypot);
  rsvp.insertBefore(rsvpForm, rsvpResponse);
}

ensureRSVPForm();
rsvpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!rsvpForm.reportValidity()) return;
  if (rsvpHoneypot.value) return;

  if (!RSVP_ENDPOINT) {
    rsvpResponse.textContent = "La confirmación todavía no está conectada. Por favor, avísanos directamente.";
    return;
  }

  const response = event.submitter?.value;
  if (response !== "yes" && response !== "no") return;

  const name = rsvpNameInput.value.trim();
  const submitButtons = rsvpForm.querySelectorAll("button[type='submit']");
  submitButtons.forEach((button) => { button.disabled = true; });
  rsvpResponse.textContent = response === "yes"
    ? `¡Gracias, ${name}! Te esperamos con mucho cariño. 💙`
    : `Gracias por avisarnos, ${name}. Te extrañaremos. 💙`;

  const formData = new URLSearchParams({
    name,
    response,
    website: rsvpHoneypot.value
  });

  try {
    await fetch(RSVP_ENDPOINT, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: formData.toString()
    });
  } catch {
    rsvpResponse.textContent = "No se pudo enviar. Inténtalo de nuevo o avísanos directamente.";
  } finally {
    submitButtons.forEach((button) => { button.disabled = false; });
  }
});

restartButton.addEventListener("click", () => {
  reveal.classList.add("hidden");
  intro.classList.remove("hidden");
  openButton.disabled = false;
  envelope.classList.remove("open");
  resetState();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
