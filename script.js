const canvas = document.querySelector('#wheel');
const ctx = canvas.getContext('2d');
const spinButton = document.querySelector('#spin');
const result = document.querySelector('#result');
const nudge = document.querySelector('#nudge');
const list = document.querySelector('#people-list');
const template = document.querySelector('#person-template');
const count = document.querySelector('#count');
const addButton = document.querySelector('#add-person');
const storageKey = 'fair-pick-people-v1';
const palette = ['#a9d9c8', '#c5b8e8', '#f0cc9d', '#aec8f1', '#e8b5c2', '#93c9c2', '#dcc989', '#b4c4d7', '#d5b9a8', '#9ec9df', '#c5d59f', '#edb492', '#9ebad9', '#d5afd6', '#c4d6c7', '#e8d99f', '#a9c8bd', '#c1c9e5', '#e0bca5', '#b4d2e9'];
const starterPeople = [
  { name: 'Alex', color: palette[0] },
  { name: 'Jamie', color: palette[1] },
  { name: 'Sam', color: palette[2] },
  { name: 'Taylor', color: palette[3] },
];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let people = loadPeople();
let rotation = 0;
let spinning = false;

function loadPeople() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && saved.length >= 2 && saved.length <= 20) {
      return saved.map((person, i) => ({
        name: String(person.name ?? '').slice(0, 24),
        color: /^#[0-9a-f]{6}$/i.test(person.color) ? person.color : palette[i % palette.length],
      }));
    }
  } catch (_) { /* Use the starter list when saved data is unavailable. */ }
  return starterPeople.map(person => ({ ...person }));
}

function savePeople() {
  try { localStorage.setItem(storageKey, JSON.stringify(people)); } catch (_) { /* The wheel still works without storage. */ }
}

function displayName(person, index) {
  return person.name.trim() || `Person ${index + 1}`;
}

function addPerson(name = '') {
  if (people.length >= 20) return;
  const index = people.length;
  people.push({ name: name || `Person ${index + 1}`, color: palette[index % palette.length] });
  renderPeople();
  updateWheel();
  list.lastElementChild?.querySelector('.name-input')?.focus();
}

function renderPeople() {
  list.replaceChildren();
  people.forEach((person, index) => {
    const row = template.content.firstElementChild.cloneNode(true);
    const number = row.querySelector('.person-number');
    const nameInput = row.querySelector('.name-input');
    const nameLabel = row.querySelector('.person-label');
    const colorInput = row.querySelector('.color-input');
    const removeButton = row.querySelector('.remove-button');

    number.textContent = String(index + 1).padStart(2, '0');
    nameInput.value = person.name;
    nameInput.placeholder = `Person ${index + 1}`;
    nameInput.setAttribute('aria-label', `Person ${index + 1} name`);
    nameLabel.textContent = `Person ${index + 1} name`;
    colorInput.value = person.color;
    colorInput.setAttribute('aria-label', `Color for ${displayName(person, index)}`);
    removeButton.disabled = people.length <= 2;
    removeButton.setAttribute('aria-label', `Remove ${displayName(person, index)}`);

    nameInput.addEventListener('input', () => {
      people[index].name = nameInput.value.slice(0, 24);
      colorInput.setAttribute('aria-label', `Color for ${displayName(people[index], index)}`);
      removeButton.setAttribute('aria-label', `Remove ${displayName(people[index], index)}`);
      savePeople();
      updateWheel();
    });
    nameInput.addEventListener('change', () => {
      if (!nameInput.value.trim()) {
        nameInput.value = `Person ${index + 1}`;
        people[index].name = nameInput.value;
        savePeople();
        updateWheel();
      }
    });
    colorInput.addEventListener('input', () => {
      people[index].color = colorInput.value;
      savePeople();
      updateWheel();
    });
    removeButton.addEventListener('click', () => {
      if (people.length <= 2) return;
      people.splice(index, 1);
      renderPeople();
      updateWheel();
    });
    list.append(row);
  });

  count.textContent = `${people.length} / 20`;
  addButton.disabled = people.length >= 20;
  addButton.setAttribute('aria-label', people.length >= 20 ? 'Maximum of 20 people reached' : 'Add a person');
}

function relativeLuminance(hex) {
  const channels = hex.slice(1).match(/.{2}/g).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
}

function drawWheel() {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = canvas.width / 2 - 13;
  const slice = Math.PI * 2 / people.length;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  people.forEach((person, index) => {
    const start = -Math.PI / 2 + index * slice;
    const end = start + slice;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, start, end);
    ctx.closePath();
    ctx.fillStyle = person.color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,.96)';
    ctx.stroke();

    const label = displayName(person, index);
    const sizeForCount = Math.max(11, 23 - Math.max(0, people.length - 4) * .62);
    const sizeForName = Math.min(sizeForCount, 235 / Math.max(label.length, 8));
    const fontSize = Math.max(10, Math.min(sizeForCount, sizeForName));
    const radialPosition = Math.max(radius * .59, radius * .81 - (label.length > 12 ? 9 : 0));
    const middleAngle = (start + slice / 2 + Math.PI * 2) % (Math.PI * 2);
    const flipLabel = middleAngle > Math.PI / 2 && middleAngle < Math.PI * 1.5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(middleAngle);
    ctx.textBaseline = 'middle';
    ctx.font = `650 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillStyle = relativeLuminance(person.color) > .55 ? '#27313c' : '#ffffff';
    ctx.shadowColor = relativeLuminance(person.color) > .55 ? 'rgba(255,255,255,.24)' : 'rgba(20,30,40,.16)';
    ctx.shadowBlur = 1;
    if (flipLabel) {
      ctx.translate(radialPosition, 0);
      ctx.rotate(Math.PI);
      ctx.textAlign = 'left';
      ctx.fillText(label.length > 20 ? `${label.slice(0, 19)}…` : label, 0, 0, radius * .5);
    } else {
      ctx.textAlign = 'right';
      ctx.fillText(label.length > 20 ? `${label.slice(0, 19)}…` : label, radialPosition, 0, radius * .5);
    }
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 12;
  ctx.stroke();
  canvas.setAttribute('aria-label', `A spin wheel with ${people.length} people: ${people.map((person, index) => displayName(person, index)).join(', ')}`);
}

function updateWheel() {
  drawWheel();
  result.textContent = '';
  nudge.textContent = 'No hard feelings. It’s the wheel’s call.';
  savePeople();
}

addButton.addEventListener('click', () => addPerson());
spinButton.addEventListener('click', () => {
  if (spinning) return;
  spinning = true;
  spinButton.disabled = true;
  result.textContent = '';
  nudge.textContent = 'The wheel is deciding…';

  const winner = Math.floor(Math.random() * people.length);
  const slice = Math.PI * 2 / people.length;
  const target = (Math.PI * 2 - (winner * slice + slice / 2)) % (Math.PI * 2);
  const current = ((rotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const alignment = (target - current + Math.PI * 2) % (Math.PI * 2);
  const start = rotation;
  const end = rotation + Math.PI * 2 * 6 + alignment;
  const duration = reduceMotion ? 650 : 3900;
  const began = performance.now();
  const winnerName = displayName(people[winner], winner);

  function animate(now) {
    const progress = Math.min((now - began) / duration, 1);
    const eased = 1 - (1 - progress) ** 5;
    rotation = start + (end - start) * eased;
    canvas.style.transform = `rotate(${rotation}rad)`;
    if (progress < 1) {
      requestAnimationFrame(animate);
      return;
    }
    rotation = end;
    spinning = false;
    spinButton.disabled = false;
    nudge.textContent = 'The table has spoken.';
    result.textContent = `${winnerName} is picking up the bill.`;
  }

  requestAnimationFrame(animate);
});

document.fonts?.ready.then(drawWheel);
renderPeople();
drawWheel();
