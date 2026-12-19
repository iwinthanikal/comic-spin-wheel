const canvas = document.querySelector('#wheel');
const ctx = canvas.getContext('2d');
const spinButton = document.querySelector('#spin');
const result = document.querySelector('#result');
const nudge = document.querySelector('#nudge');

const choices = [
  { label: 'PIZZA', color: '#ed4540' },
  { label: 'MOVIE', color: '#f7d849' },
  { label: 'ADVENTURE', color: '#56c7da' },
  { label: 'SNACK', color: '#9bd76e' },
  { label: 'GAME', color: '#b58bdf' },
  { label: 'SURPRISE!', color: '#ff985a' },
];
const slice = Math.PI * 2 / choices.length;
let rotation = 0;
let spinning = false;

function drawWheel() {
  const cx = canvas.width / 2, cy = canvas.height / 2, radius = canvas.width / 2 - 10;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  choices.forEach((choice, i) => {
    const start = -Math.PI / 2 + i * slice;
    const end = start + slice;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, radius, start, end); ctx.closePath();
    ctx.fillStyle = choice.color; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#171516'; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(start + slice / 2);
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.font = '900 30px Nunito, sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = '#171516'; ctx.lineJoin = 'round';
    ctx.strokeText(choice.label, radius - 33, 0); ctx.fillStyle = '#fff8e8'; ctx.fillText(choice.label, radius - 33, 0);
    ctx.restore();
  });
}

drawWheel();
document.fonts?.ready.then(drawWheel);

spinButton.addEventListener('click', () => {
  if (spinning) return;
  spinning = true;
  spinButton.disabled = true;
  result.textContent = '';
  nudge.textContent = 'WHIRRRR...';

  const winner = Math.floor(Math.random() * choices.length);
  const winnerCenter = winner * slice + slice / 2;
  const targetMod = (Math.PI * 2 - winnerCenter) % (Math.PI * 2);
  const currentMod = ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const extra = (targetMod - currentMod + Math.PI * 2) % (Math.PI * 2);
  const start = rotation;
  const end = rotation + Math.PI * 2 * (5 + Math.floor(Math.random() * 3)) + extra;
  const duration = 4300;
  const began = performance.now();

  function animate(now) {
    const progress = Math.min((now - began) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 5);
    rotation = start + (end - start) * eased;
    canvas.style.transform = `rotate(${rotation}rad)`;
    if (progress < 1) requestAnimationFrame(animate);
    else {
      rotation = end;
      spinning = false;
      spinButton.disabled = false;
      nudge.textContent = 'ONE SPIN. ONE ANSWER. NO TAKE-BACKS.';
      result.textContent = `★ ${choices[winner].label}! ★`;
    }
  }
  requestAnimationFrame(animate);
});
