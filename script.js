// Referencias a los elementos HTML que se actualizan con JavaScript.
const canvas = document.getElementById('wheel');
const ctx = canvas.getContext('2d');
const entriesEl = document.getElementById('entries');
const previewList = document.getElementById('previewList');
const winnersList = document.getElementById('winnersList');
const winnersCount = document.getElementById('winnersCount');
const countBadge = document.getElementById('countBadge');
const previewInfo = document.getElementById('previewInfo');
const winnerName = document.getElementById('winnerName');
const winnerHint = document.getElementById('winnerHint');
const spinBtn = document.getElementById('spinBtn');
const winnerModal = document.getElementById('winnerModal');
const modalWinnerName = document.getElementById('modalWinnerName');
const closeModalBtn = document.getElementById('closeModalBtn');
const modalCloseActionBtn = document.getElementById('modalCloseActionBtn');
const modalSpinAgainBtn = document.getElementById('modalSpinAgainBtn');
const confettiCanvas = document.getElementById('confettiCanvas');
const confettiCtx = confettiCanvas.getContext('2d');
const wheelWrap = document.querySelector('.wheel-wrap');

// Paleta llamativa para pintar los segmentos de la ruleta y el confeti.
const colors = [
  '#B13BD5', '#8641CE', '#757FF9', '#7090D1', '#FF8A6E', '#FF5993', '#F42AA0',
  '#7A41CE', '#4F49C6', '#3D8CF7', '#39A0CB', '#CA985B', '#CA6283', '#BF2E93',
  '#5FA4F8', '#3DA8F7', '#31D9FE', '#2BE8F8', '#9EE1E8', '#9DBBEF', '#9495F0',
  '#57C6D2', '#39C9CC', '#2BE8F8', '#28F0CE', '#90EC65', '#8FD38A', '#88BB9A',
  '#FEB807', '#FFBD06', '#FFE20A', '#FFEC08', '#FFE901', '#FFCB04', '#FFAC03',
  '#FF5C5D', '#FF6458', '#FFBA7E', '#FED35C', '#FFCB04', '#FF8422', '#FF4130',
  '#F42980', '#ED2E7B', '#EB57AD', '#EA647D', '#FF6004', '#FF3C2E', '#FF1C41'
];

// Estado principal del sorteo: participantes activos, ganadores y animaciones.
let entries = [
  'Participante 1',
  'Participante 2',
  'Participante 3',
  'Participante 4',
  'Participante 5',
  'Participante 6'
];
let winners = [];
let angle = 0;
let spinning = false;
let lastWinner = null;
let confettiPieces = [];
let confettiAnimation = null;

entriesEl.value = entries.join('\n');

// Convierte el texto pegado en una lista limpia, quitando espacios y líneas vacías.
function cleanEntries(raw) {
  return raw
    .split(/\n+/)
    .map(v => v.trim())
    .filter(Boolean);
}

// Elimina nombres repetidos sin importar mayúsculas o minúsculas.
function dedupeEntries(list) {
  const seen = new Set();
  return list.filter(name => {
    const key = name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Ajusta el canvas del confeti al tamaño real de la ventana.
function resizeConfettiCanvas() {
  const dpr = Math.max(window.devicePixelRatio || 1, 1);
  confettiCanvas.width = window.innerWidth * dpr;
  confettiCanvas.height = window.innerHeight * dpr;
  confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// Ajusta el canvas de la ruleta al tamaño disponible y lo redibuja.
function fitCanvas() {
  const dpr = Math.max(window.devicePixelRatio || 1, 1);
  const size = Math.min(canvas.parentElement.clientWidth, 760);
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  resizeConfettiCanvas();
  drawWheel();
}

// Divide nombres largos en varias líneas para que quepan dentro de cada segmento.
function wrapText(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let current = '';

  words.forEach(word => {
    const test = current ? `${current} ${word}` : word;
    if (test.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  });

  if (current) lines.push(current);
  return lines.slice(0, 3);
}

// Elige texto blanco o negro según el brillo del color del segmento.
function readableTextColor(hex) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 166 ? '#050505' : '#ffffff';
}

// Dibuja la ruleta completa: segmentos, nombres, bordes y estado vacío.
function drawWheel() {
  const size = parseInt(canvas.style.width || 720, 10);
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.46;
  ctx.clearRect(0, 0, size, size);

  if (!entries.length) {
    ctx.fillStyle = '#f2f2f2';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#070707';
    ctx.font = `800 ${size * 0.04}px Poppins`;
    ctx.textAlign = 'center';
    ctx.fillText('Sin participantes', cx, cy);
    return;
  }

  const arc = (Math.PI * 2) / entries.length;
  const border = Math.max(3, size * 0.008);

  for (let i = 0; i < entries.length; i++) {
    const start = angle + i * arc - Math.PI / 2;
    const end = start + arc;
    const fill = colors[i % colors.length];

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.lineWidth = border;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + arc / 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = readableTextColor(fill);
    const fontSize = Math.max(12, Math.min(25, size * 0.029));
    ctx.font = `800 ${fontSize}px Poppins`;

    const lines = wrapText(entries[i], entries.length > 12 ? 12 : 16);
    const textRadius = radius * 0.84;
    const lineHeight = fontSize * 1.05;
    lines.forEach((line, idx) => {
      ctx.fillText(line, textRadius, (idx - (lines.length - 1) / 2) * lineHeight);
    });
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = size * 0.012;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
}

// Refresca la vista previa de participantes activos.
function updatePreview() {
  previewList.innerHTML = '';
  countBadge.textContent = `${entries.length} ${entries.length === 1 ? 'entrada' : 'entradas'}`;
  previewInfo.textContent = entries.length ? `${entries.length} en sorteo` : 'Sin participantes';

  entries.forEach((name, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="index">${idx + 1}.</span><span class="name">${name}</span>`;
    previewList.appendChild(li);
  });
}

// Refresca la lista visible de ganadores ya seleccionados.
function updateWinnersList() {
  winnersList.innerHTML = '';
  winnersCount.textContent = `${winners.length} ${winners.length === 1 ? 'seleccionado' : 'seleccionados'}`;

  winners.forEach(name => {
    const li = document.createElement('li');
    li.textContent = name;
    winnersList.appendChild(li);
  });
}

// Mantiene el textarea igual a la lista activa que queda en la ruleta.
function syncEntriesTextarea() {
  entriesEl.value = entries.join('\n');
}

// Carga participantes desde el textarea; los ganadores anteriores no se vuelven a meter.
function updateEntries({ dedupe = false } = {}) {
  let list = cleanEntries(entriesEl.value);
  if (dedupe) list = dedupeEntries(list);
  entries = list.filter(name => !winners.some(winner => winner.toLowerCase() === name.toLowerCase()));
  syncEntriesTextarea();
  lastWinner = null;
  winnerName.textContent = winners.length ? 'Listo para el siguiente' : 'Aún no hay ganador';
  winnerHint.textContent = entries.length ? 'La ruleta seleccionará a una persona al azar.' : 'Agrega participantes o reinicia para comenzar.';
  spinBtn.disabled = entries.length < 1;
  modalSpinAgainBtn.disabled = entries.length < 1;
  updatePreview();
  drawWheel();
}

// Calcula qué segmento quedó debajo del puntero al terminar el giro.
function getWinningIndex() {
  const normalized = ((Math.PI * 2) - (angle % (Math.PI * 2))) % (Math.PI * 2);
  const arc = (Math.PI * 2) / entries.length;
  return Math.floor(normalized / arc) % entries.length;
}

// Ubica el modal sobre el centro visual de la ruleta.
function alignModalToWheel() {
  const rect = wheelWrap.getBoundingClientRect();
  winnerModal.style.setProperty('--modal-left', `${rect.left + rect.width / 2}px`);
  winnerModal.style.setProperty('--modal-top', `${rect.top + rect.height / 2}px`);
}

// Abre la ventana emergente con el nombre seleccionado y lanza el confeti.
function showWinnerModal(name) {
  alignModalToWheel();
  modalWinnerName.textContent = name;
  winnerModal.classList.add('is-open');
  winnerModal.setAttribute('aria-hidden', 'false');
  closeModalBtn.focus();
  launchConfetti();
}

// Cierra la ventana emergente del ganador.
function closeWinnerModal() {
  winnerModal.classList.remove('is-open');
  winnerModal.setAttribute('aria-hidden', 'true');
}

// Crea las piezas de confeti con posición, color, velocidad y duración.
function launchConfetti() {
  resizeConfettiCanvas();
  confettiPieces = Array.from({ length: 220 }, () => ({
    x: window.innerWidth / 2 + (Math.random() - 0.5) * 240,
    y: window.innerHeight * 0.22 + (Math.random() - 0.5) * 80,
    size: 7 + Math.random() * 10,
    color: colors[Math.floor(Math.random() * colors.length)],
    speedX: (Math.random() - 0.5) * 12,
    speedY: -9 - Math.random() * 9,
    gravity: 0.25 + Math.random() * 0.16,
    rotation: Math.random() * Math.PI,
    rotationSpeed: (Math.random() - 0.5) * 0.3,
    life: 150 + Math.random() * 55
  }));

  if (confettiAnimation) cancelAnimationFrame(confettiAnimation);
  animateConfetti();
}

// Anima el confeti hasta que todas las piezas salen de pantalla o se agotan.
function animateConfetti() {
  confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  confettiPieces.forEach(piece => {
    piece.x += piece.speedX;
    piece.y += piece.speedY;
    piece.speedY += piece.gravity;
    piece.rotation += piece.rotationSpeed;
    piece.life -= 1;

    confettiCtx.save();
    confettiCtx.translate(piece.x, piece.y);
    confettiCtx.rotate(piece.rotation);
    confettiCtx.fillStyle = piece.color;
    confettiCtx.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 0.58);
    confettiCtx.restore();
  });

  confettiPieces = confettiPieces.filter(piece => piece.life > 0 && piece.y < window.innerHeight + 60);

  if (confettiPieces.length) {
    confettiAnimation = requestAnimationFrame(animateConfetti);
  } else {
    confettiCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    confettiAnimation = null;
  }
}

// Pasa el ganador a la lista de ganadores y lo elimina de la ruleta.
function moveWinnerOut(name) {
  winners.push(name);
  entries.splice(entries.indexOf(name), 1);
  syncEntriesTextarea();
  updatePreview();
  updateWinnersList();
  drawWheel();
}

// Inicia el giro, anima la ruleta y selecciona el ganador al finalizar.
function spin() {
  if (spinning || entries.length < 1) return;
  closeWinnerModal();
  spinning = true;
  spinBtn.disabled = true;

  const extraTurns = 8 + Math.random() * 4;
  const targetOffset = Math.random() * Math.PI * 2;
  const startAngle = angle;
  const finalAngle = angle + extraTurns * Math.PI * 2 + targetOffset;
  const duration = 4400;
  const startTime = performance.now();

  function animate(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    angle = startAngle + (finalAngle - startAngle) * eased;
    drawWheel();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      const winnerIndex = getWinningIndex();
      lastWinner = entries[winnerIndex];
      winnerName.textContent = lastWinner;
      winnerHint.textContent = 'Participante retirado automáticamente de la ruleta.';
      moveWinnerOut(lastWinner);
      spinBtn.disabled = entries.length < 1;
      modalSpinAgainBtn.disabled = entries.length < 1;
      spinning = false;
      showWinnerModal(lastWinner);
    }
  }

  requestAnimationFrame(animate);
}

// Limpia participantes, ganadores, resultado y ruleta para empezar de cero.
function resetAll() {
  angle = 0;
  lastWinner = null;
  winners = [];
  entries = [];
  entriesEl.value = '';
  winnerName.textContent = 'Aún no hay ganador';
  winnerHint.textContent = 'Agrega al menos una persona para comenzar.';
  spinBtn.disabled = true;
  modalSpinAgainBtn.disabled = true;
  closeWinnerModal();
  updatePreview();
  updateWinnersList();
  drawWheel();
}

// Eventos de botones y controles de la interfaz.
document.getElementById('updateBtn').addEventListener('click', () => updateEntries({ dedupe: false }));
document.getElementById('dedupeBtn').addEventListener('click', () => updateEntries({ dedupe: true }));
document.getElementById('resetBtn').addEventListener('click', resetAll);
spinBtn.addEventListener('click', spin);
closeModalBtn.addEventListener('click', closeWinnerModal);
modalCloseActionBtn.addEventListener('click', closeWinnerModal);
modalSpinAgainBtn.addEventListener('click', spin);
winnerModal.addEventListener('click', event => {
  if (event.target.matches('[data-close-modal]')) closeWinnerModal();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeWinnerModal();
});
entriesEl.addEventListener('input', () => {
  const list = cleanEntries(entriesEl.value);
  countBadge.textContent = `${list.length} ${list.length === 1 ? 'entrada' : 'entradas'}`;
});
window.addEventListener('resize', () => {
  fitCanvas();
  if (winnerModal.classList.contains('is-open')) alignModalToWheel();
});

// Pintado inicial cuando abre la página.
updatePreview();
updateWinnersList();
fitCanvas();
