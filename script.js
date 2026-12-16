const openButton = document.getElementById("openEnvelope");
const envelope = document.getElementById("envelope");
const intro = document.getElementById("intro");
const reveal = document.getElementById("reveal");
const card = document.getElementById("scratchCard");
const canvas = document.getElementById("scratchCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const hint = document.getElementById("hint");
const restartButton = document.getElementById("restart");

let isScratching = false;
let hasRevealed = false;
let checkCounter = 0;

openButton.addEventListener("click", () => {
  if (openButton.disabled) return;
  openButton.disabled = true;
  envelope.classList.add("open");

  // Give the envelope time to open before showing the scratch card.
  window.setTimeout(() => {
    intro.classList.add("hidden");
    reveal.classList.remove("hidden");
    setupScratchLayer();
  }, 1050);
});

function setupScratchLayer() {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.max(1, window.devicePixelRatio || 1);

  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  // A soft metallic silver/gold scratch-off coating.
  const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
  gradient.addColorStop(0, "#c9d5d7");
  gradient.addColorStop(.25, "#f7f4e9");
  gradient.addColorStop(.5, "#b8c6c8");
  gradient.addColorStop(.72, "#eee4c9");
  gradient.addColorStop(1, "#c2d0d1");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, rect.width, rect.height);

  // Subtle diagonal shine.
  ctx.save();
  ctx.globalAlpha = .18;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  for (let x = -rect.height; x < rect.width + rect.height; x += 18) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + rect.height, rect.height);
    ctx.stroke();
  }
  ctx.restore();

  // Label drawn directly on the scratch coating.
  ctx.fillStyle = "#718f91";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 12px Montserrat, sans-serif";
  ctx.fillText("✦  RASPA PARA DESCUBRIR  ✦", rect.width / 2, rect.height * .49);
  ctx.font = "500 10px Montserrat, sans-serif";
  ctx.fillText("Usa tu dedo o el mouse", rect.width / 2, rect.height * .54);

  hasRevealed = false;
  checkCounter = 0;
  card.classList.remove("flipped");
  hint.textContent = "✨ Puedes raspar con el dedo o el mouse";
}

function getPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top
  };
}

function scratchAt(event) {
  if (!isScratching || hasRevealed) return;
  const point = getPoint(event);
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(point.x, point.y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";

  checkCounter++;
  if (checkCounter % 12 === 0) checkScratchProgress();
}

function checkScratchProgress() {
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let transparent = 0;
  const total = pixels.length / 4;

  // Sample every 20th pixel to keep this lightweight on phones.
  for (let i = 3; i < pixels.length; i += 4 * 20) {
    if (pixels[i] < 40) transparent++;
  }

  const percentage = transparent / Math.ceil(total / 20);
  if (percentage > 0.43) revealInvitation();
}

function revealInvitation() {
  if (hasRevealed) return;
  hasRevealed = true;
  isScratching = false;
  hint.textContent = "💙 ¡Sorpresa! Aquí está la invitación.";
  canvas.style.pointerEvents = "none";

  window.setTimeout(() => {
    card.classList.add("flipped");
  }, 180);
}

canvas.addEventListener("pointerdown", (event) => {
  if (hasRevealed) return;
  isScratching = true;
  canvas.setPointerCapture(event.pointerId);
  scratchAt(event);
});

canvas.addEventListener("pointermove", scratchAt);
canvas.addEventListener("pointerup", () => {
  isScratching = false;
});
canvas.addEventListener("pointercancel", () => {
  isScratching = false;
});

restartButton.addEventListener("click", () => {
  reveal.classList.add("hidden");
  intro.classList.remove("hidden");
  openButton.disabled = false;
  envelope.classList.remove("open");
  canvas.style.pointerEvents = "auto";
  window.scrollTo({ top: 0, behavior: "smooth" });
});
