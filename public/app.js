const canvas = document.getElementById('layoutCanvas');
const ctx = canvas.getContext('2d');

let items = [];
let selectedItem = null;
let draggedItem = null;
let photoPath = null;
let currentLayoutId = null;
let hallWidth = 20;
let hallLength = 30;
let guests = 100;
let currentLayoutName = 'My event layout';

const colors = {
  chair: '#a9a596', vipchair: '#c3ad8b', table: '#c2c0b4', stage: '#687b65',
  speaker: '#ad896c', light: '#c5b27f', dance: '#777b72', stall: '#b9a17d',
  barricade: '#aa746a', fence: '#858b82', greenroom: '#858f80', firstaid: '#b77c72', entry: '#b8a98e', vipzone: '#8f887b' 
};

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2600);
}

function getCheckedNeeds() {
  return Array.from(document.querySelectorAll('.choice input:checked')).map(input => input.value);
}

document.querySelectorAll('.choice input').forEach(input => {
  input.addEventListener('change', () => input.closest('.choice').classList.toggle('selected', input.checked));
});

document.getElementById('choosePhoto').addEventListener('click', () => document.getElementById('venuePhoto').click());
document.getElementById('uploadArea').addEventListener('click', event => {
  if (event.target.id !== 'choosePhoto') document.getElementById('venuePhoto').click();
});

document.getElementById('venuePhoto').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) return showToast('Photo must be smaller than 8 MB.');
  const formData = new FormData();
  formData.append('venuePhoto', file);
  try {
    const response = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    photoPath = data.photo;
    document.getElementById('previewImage').src = photoPath;
    document.getElementById('photoName').textContent = file.name;
    document.getElementById('photoPreview').classList.remove('hidden');
    document.getElementById('uploadArea').classList.add('hidden');
    showToast('Venue photo uploaded.');
  } catch (error) {
    showToast(error.message || 'Photo upload failed.');
  }
});

document.getElementById('removePhoto').addEventListener('click', () => {
  photoPath = null;
  document.getElementById('venuePhoto').value = '';
  document.getElementById('photoPreview').classList.add('hidden');
  document.getElementById('uploadArea').classList.remove('hidden');
});

function makeItem(type, x, y, width, height) {
  return { id: Date.now() + Math.floor(Math.random() * 10000), type, x, y, width, height, rotation: 0, originalWidth: width, originalHeight: height };
}

function generateLayout() {
  currentLayoutName = document.getElementById('layoutName').value.trim() || 'College fest layout';
  hallWidth = Number(document.getElementById('hallWidth').value);
  hallLength = Number(document.getElementById('hallLength').value);
  guests = Number(document.getElementById('guests').value);
  if (hallWidth < 5 || hallLength < 5 || guests < 1) return showToast('Enter valid venue dimensions and guest count.');

  const needs = getCheckedNeeds();
  const preference = document.getElementById('preference').value;
  items = [];
  // The positions below are starter positions. Move them to match the real venue.
  if (needs.includes('stage')) items.push(makeItem('stage', 350, 45, 200, 65));
  if (needs.includes('barricade')) items.push(makeItem('barricade', 300, 125, 300, 18));
  if (needs.includes('vip')) {
    items.push(makeItem('vipzone', 90, 145, 180, 105));
    for (let i = 0; i < 4; i++) items.push(makeItem('vipchair', 110 + (i % 2) * 75, 175 + Math.floor(i / 2) * 42, 28, 28));
  }
  if (needs.includes('seating')) {
    const count = Math.min(Math.max(Math.ceil(guests / 12), 10), preference === 'space' ? 20 : 36);
    const cols = preference === 'space' ? 5 : 7;
    for (let i = 0; i < count; i++) items.push(makeItem('chair', 280 + (i % cols) * 48, 190 + Math.floor(i / cols) * 48, 26, 26));
  }
  if (needs.includes('stall')) {
    for (let i = 0; i < 4; i++) items.push(makeItem('stall', 70 + i * 175, 470, 125, 75));
  }
  if (needs.includes('fence')) {
    items.push(makeItem('fence', 30, 30, 18, 550));
    items.push(makeItem('fence', 30, 30, 840, 18));
    items.push(makeItem('fence', 852, 30, 18, 550));
  }
  if (needs.includes('sound')) {
    items.push(makeItem('speaker', 260, 95, 34, 34));
    items.push(makeItem('speaker', 606, 95, 34, 34));
  }
  if (needs.includes('lighting')) {
    items.push(makeItem('light', 90, 80, 34, 34));
    items.push(makeItem('light', 775, 80, 34, 34));
  }
  if (needs.includes('food')) {
    items.push(makeItem('table', 80, 360, 100, 65));
    items.push(makeItem('table', 195, 360, 100, 65));
  }
  if (needs.includes('greenroom')) items.push(makeItem('greenroom', 700, 145, 125, 75));
  if (needs.includes('firstaid')) items.push(makeItem('firstaid', 700, 350, 100, 55));
  if (needs.includes('entry')) items.push(makeItem('entry', 390, 590, 120, 28));

  selectedItem = null;
  document.getElementById('editor').classList.remove('hidden');
  document.getElementById('dimensionLabel').textContent = hallWidth + 'm × ' + hallLength + 'm';
  document.getElementById('guestInsight').textContent = guests + ' guests';
  drawLayout(); updateInsights();
  document.getElementById('editor').scrollIntoView({ behavior: 'smooth' });
  showToast('College fest layout created. Drag items to adjust it.');
}

document.getElementById('generateBtn').addEventListener('click', generateLayout);

function drawLayout() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#303135';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#414247';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
  ctx.strokeStyle = '#8c8b83';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = '#c2bdb2';
  ctx.font = '11px Arial';
  ctx.fillText('MAIN EVENT SPACE', 22, 28);

  items.forEach(item => {
    ctx.save();
    const centerX = item.x + item.width / 2;
    const centerY = item.y + item.height / 2;
    ctx.translate(centerX, centerY);
    ctx.rotate((item.rotation || 0) * Math.PI / 180);
    ctx.translate(-centerX, -centerY);
    if (item.type === 'chair') {
      ctx.fillStyle = colors.chair;
      ctx.strokeStyle = '#6e8c70';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(item.x, item.y, item.width, item.height, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#526c56'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('C', item.x + item.width / 2, item.y + 18);
    } else if (item.type === 'table') {
      ctx.fillStyle = colors.table; ctx.strokeStyle = '#779477'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#5f7a61'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('TABLE', item.x + item.width / 2, item.y + item.height / 2 + 3);
    } else if (item.type === 'stage') {
      ctx.fillStyle = colors.stage; ctx.beginPath(); ctx.roundRect(item.x, item.y, item.width, item.height, 5); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 13px DM Sans'; ctx.textAlign = 'center'; ctx.fillText('STAGE', item.x + item.width / 2, item.y + item.height / 2 + 4);
    } else if (item.type === 'speaker' || item.type === 'light') {
      ctx.fillStyle = colors[item.type]; ctx.beginPath(); ctx.roundRect(item.x, item.y, item.width, item.height, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(item.type === 'speaker' ? '♫' : '✦', item.x + item.width / 2, item.y + 22);
    } else if (item.type === 'dance') {
      ctx.fillStyle = colors.dance; ctx.strokeStyle = '#8ba68a'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2; ctx.strokeRect(item.x, item.y, item.width, item.height); ctx.setLineDash([]);
      ctx.fillStyle = '#66836b'; ctx.font = 'bold 12px DM Sans'; ctx.textAlign = 'center'; ctx.fillText('DANCE FLOOR', item.x + item.width / 2, item.y + item.height / 2 + 4);
    } else if (item.type === 'entrance' || item.type === 'entry') {
      ctx.fillStyle = colors.entry; ctx.fillRect(item.x, item.y, item.width, item.height);
      ctx.fillStyle = '#705b43'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ENTRY GATE', item.x + item.width / 2, item.y + 18);
    } else if (item.type === 'vipchair') {
      ctx.fillStyle = colors.vipchair; ctx.strokeStyle = '#98764f'; ctx.fillRect(item.x, item.y, item.width, item.height); ctx.strokeRect(item.x, item.y, item.width, item.height);
      ctx.fillStyle = '#634d35'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('V', item.x + item.width / 2, item.y + 18);
    } else if (item.type === 'stall') {
      ctx.fillStyle = colors.stall; ctx.strokeStyle = '#a58a5c'; ctx.lineWidth = 2; ctx.fillRect(item.x, item.y, item.width, item.height); ctx.strokeRect(item.x, item.y, item.width, item.height);
      ctx.fillStyle = '#5f5037'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('CANOPY STALL', item.x + item.width / 2, item.y + item.height / 2 + 4);
    } else if (item.type === 'barricade' || item.type === 'fence') {
      ctx.fillStyle = colors[item.type]; ctx.fillRect(item.x, item.y, item.width, item.height);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      if (item.width > item.height) { for (let x = item.x + 8; x < item.x + item.width; x += 22) { ctx.beginPath(); ctx.moveTo(x, item.y); ctx.lineTo(x, item.y + item.height); ctx.stroke(); } }
      else { for (let y = item.y + 8; y < item.y + item.height; y += 22) { ctx.beginPath(); ctx.moveTo(item.x, y); ctx.lineTo(item.x + item.width, y); ctx.stroke(); } }
    } else if (item.type === 'vipzone' || item.type === 'greenroom' || item.type === 'firstaid') {
      ctx.fillStyle = colors[item.type]; ctx.strokeStyle = '#8c927f'; ctx.lineWidth = 1.5; ctx.fillRect(item.x, item.y, item.width, item.height); ctx.strokeRect(item.x, item.y, item.width, item.height);
      ctx.fillStyle = '#465448'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      const labels = { vipzone: 'VIP ZONE', greenroom: 'GREEN ROOM', firstaid: 'FIRST AID' };
      ctx.fillText(labels[item.type], item.x + item.width / 2, item.y + item.height / 2 + 4);
    }
    if (selectedItem && selectedItem.id === item.id) {
      ctx.strokeStyle = '#d2b995'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.strokeRect(item.x - 5, item.y - 5, item.width + 10, item.height + 10); ctx.setLineDash([]);
    }
    ctx.restore();
  });
  document.getElementById('itemCount').textContent = items.length + ' items';
  document.getElementById('placedInsight').textContent = items.length + ' items';
}

function getCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * canvas.width / rect.width, y: (event.clientY - rect.top) * canvas.height / rect.height };
}

function findItemAt(x, y) {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    const centerX = item.x + item.width / 2;
    const centerY = item.y + item.height / 2;
    const angle = -(item.rotation || 0) * Math.PI / 180;
    const dx = x - centerX;
    const dy = y - centerY;
    const localX = dx * Math.cos(angle) - dy * Math.sin(angle) + centerX;
    const localY = dx * Math.sin(angle) + dy * Math.cos(angle) + centerY;
    if (localX >= item.x && localX <= item.x + item.width && localY >= item.y && localY <= item.y + item.height) return item;
  }
  return null;
}

canvas.addEventListener('pointerdown', event => {
  const point = getCanvasPosition(event);
  selectedItem = findItemAt(point.x, point.y);
  draggedItem = selectedItem;
  if (draggedItem) {
    draggedItem.offsetX = point.x - draggedItem.x;
    draggedItem.offsetY = point.y - draggedItem.y;
  }
  updateSelectedPanel();
  drawLayout();
});

canvas.addEventListener('pointermove', event => {
  if (!draggedItem) return;
  const point = getCanvasPosition(event);
  draggedItem.x = Math.max(10, Math.min(canvas.width - draggedItem.width - 10, point.x - draggedItem.offsetX));
  draggedItem.y = Math.max(10, Math.min(canvas.height - draggedItem.height - 10, point.y - draggedItem.offsetY));
  drawLayout();
});

canvas.addEventListener('pointerup', () => { draggedItem = null; updateInsights(); });
canvas.addEventListener('pointerleave', () => { draggedItem = null; });

function updateSelectedPanel() {
  const hasItem = Boolean(selectedItem);
  document.getElementById('selectedName').textContent = hasItem ? selectedItem.type.charAt(0).toUpperCase() + selectedItem.type.slice(1) : 'Nothing selected';
  document.getElementById('deleteBtn').disabled = !hasItem;
  document.getElementById('rotateLeft').disabled = !hasItem;
  document.getElementById('rotateRight').disabled = !hasItem;
  document.getElementById('itemWidth').disabled = !hasItem;
  document.getElementById('itemHeight').disabled = !hasItem;
  document.getElementById('resetSize').disabled = !hasItem;
  if (hasItem) {
    document.getElementById('itemWidth').value = selectedItem.width;
    document.getElementById('itemHeight').value = selectedItem.height;
    document.getElementById('widthValue').textContent = Math.round(selectedItem.width) + ' px';
    document.getElementById('heightValue').textContent = Math.round(selectedItem.height) + ' px';
  } else {
    document.getElementById('widthValue').textContent = '—';
    document.getElementById('heightValue').textContent = '—';
  }
}

document.getElementById('deleteBtn').addEventListener('click', () => {
  if (!selectedItem) return;
  items = items.filter(item => item.id !== selectedItem.id);
  selectedItem = null;
  updateSelectedPanel(); drawLayout(); updateInsights();
});

// Rotate the selected item by 15 degrees.
document.getElementById('rotateLeft').addEventListener('click', () => changeRotation(-15));
document.getElementById('rotateRight').addEventListener('click', () => changeRotation(15));

function changeRotation(amount) {
  if (!selectedItem) return;
  selectedItem.rotation = (selectedItem.rotation || 0) + amount;
  drawLayout();
}

// Change the selected item's width and height with the sliders.
document.getElementById('itemWidth').addEventListener('input', event => {
  if (!selectedItem) return;
  selectedItem.width = Number(event.target.value);
  document.getElementById('widthValue').textContent = selectedItem.width + ' px';
  drawLayout(); updateInsights();
});

document.getElementById('itemHeight').addEventListener('input', event => {
  if (!selectedItem) return;
  selectedItem.height = Number(event.target.value);
  document.getElementById('heightValue').textContent = selectedItem.height + ' px';
  drawLayout(); updateInsights();
});

document.getElementById('resetSize').addEventListener('click', () => {
  if (!selectedItem) return;
  selectedItem.width = selectedItem.originalWidth || selectedItem.width;
  selectedItem.height = selectedItem.originalHeight || selectedItem.height;
  updateSelectedPanel(); drawLayout(); updateInsights();
});

document.querySelectorAll('.tool').forEach(button => {
  button.addEventListener('click', () => {
    const type = button.dataset.add;
    const sizes = { chair: [28, 28], vipchair: [28, 28], table: [90, 65], stage: [180, 55], speaker: [32, 32], light: [34, 34], dance: [170, 90], stall: [125, 75], barricade: [220, 18], fence: [18, 220], greenroom: [125, 75], firstaid: [100, 55], entry: [120, 28] };
    const size = sizes[type];
    const item = makeItem(type, 350, 260, size[0], size[1]);
    items.push(item);
    selectedItem = item;
    updateSelectedPanel(); drawLayout(); updateInsights();
  });
});

function updateInsights() {
  const overlaps = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.type === 'entrance' || b.type === 'entrance') continue;
      const touching = a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
      if (touching) overlaps.push([a, b]);
    }
  }
  document.getElementById('spaceInsight').textContent = overlaps.length ? overlaps.length + ' overlaps found' : 'No overlaps found';
  document.getElementById('tipText').textContent = overlaps.length ? 'Some objects overlap. Move them apart to make the layout easier to use.' : 'Keep a clear path from the entrance to the main event area.';
  updateSelectedPanel();
}

document.getElementById('resetBtn').addEventListener('click', () => {
  if (confirm('Reset the current layout?')) generateLayout();
});
document.getElementById('newLayoutBtn').addEventListener('click', () => {
  document.getElementById('editor').classList.add('hidden');
  document.getElementById('planner').scrollIntoView({ behavior: 'smooth' });
});

async function saveLayout() {
  const data = {
    name: currentLayoutName,
    eventType: document.getElementById('eventType').value,
    guests,
    hallWidth,
    hallLength,
    items,
    photo: photoPath
  };
  try {
    const response = await fetch('/api/layouts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    currentLayoutId = result.id;
    showToast('Layout saved successfully.');
    loadSavedLayouts();
  } catch (error) { showToast(error.message || 'Could not save layout.'); }
}
document.getElementById('saveBtn').addEventListener('click', saveLayout);

async function loadSavedLayouts() {
  const container = document.getElementById('savedLayouts');
  try {
    const response = await fetch('/api/layouts');
    const layouts = await response.json();
    if (!layouts.length) {
      container.innerHTML = '<div class="empty-state"><span>▤</span><b>No saved layouts yet</b><p>Generate and save your first event layout to see it here.</p></div>';
      return;
    }
    container.innerHTML = '';
    layouts.forEach(layout => {
      const card = document.createElement('div');
      card.className = 'saved-card';
      const title = document.createElement('h3'); title.textContent = layout.name;
      const details = document.createElement('p'); details.textContent = `${layout.eventType} · ${layout.guests} guests · ${layout.hallWidth}m × ${layout.hallLength}m`;
      const actions = document.createElement('div'); actions.className = 'card-actions';
      const open = document.createElement('button'); open.className = 'primary-btn'; open.textContent = 'Open layout'; open.addEventListener('click', () => openLayout(layout.id));
      const remove = document.createElement('button'); remove.className = 'outline-btn'; remove.textContent = 'Delete'; remove.addEventListener('click', () => deleteLayout(layout.id));
      actions.append(open, remove); card.append(title, details, actions); container.append(card);
    });
  } catch (error) { container.innerHTML = '<p>Could not load saved layouts. Is the server running?</p>'; }
}

async function openLayout(id) {
  try {
    const response = await fetch('/api/layouts/' + id);
    const layout = await response.json();
    if (!response.ok) throw new Error(layout.error);
    currentLayoutId = layout.id; currentLayoutName = layout.name; guests = layout.guests;
    hallWidth = layout.hallWidth; hallLength = layout.hallLength; items = layout.items.map(item => ({ rotation: 0, originalWidth: item.width, originalHeight: item.height, ...item }));
    photoPath = layout.photo;
    document.getElementById('layoutName').value = layout.name;
    document.getElementById('eventType').value = layout.eventType;
    document.getElementById('guests').value = guests;
    document.getElementById('hallWidth').value = hallWidth;
    document.getElementById('hallLength').value = hallLength;
    document.getElementById('dimensionLabel').textContent = hallWidth + 'm × ' + hallLength + 'm';
    document.getElementById('guestInsight').textContent = guests + ' guests';
    selectedItem = null;
    document.getElementById('editor').classList.remove('hidden');
    drawLayout(); updateInsights();
    document.getElementById('editor').scrollIntoView({ behavior: 'smooth' });
    showToast('Saved layout opened.');
  } catch (error) { showToast(error.message); }
}

async function deleteLayout(id) {
  if (!confirm('Delete this saved layout?')) return;
  const response = await fetch('/api/layouts/' + id, { method: 'DELETE' });
  if (response.ok) { showToast('Layout deleted.'); loadSavedLayouts(); }
  else showToast('Could not delete layout.');
}

document.getElementById('refreshSaved').addEventListener('click', loadSavedLayouts);

function downloadPDF() {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return showToast('Please allow pop-ups to download the PDF.');
  const image = canvas.toDataURL('image/png');
  printWindow.document.write(`<!DOCTYPE html><html><head><title>${currentLayoutName}</title><style>body{font-family:Arial,sans-serif;padding:35px;color:#263b30}h1{font-size:24px}p{color:#66756b;font-size:12px}img{width:100%;max-width:850px;border:1px solid #ddd;margin-top:20px}.note{margin-top:20px;font-size:10px}</style></head><body><h1>${escapeHtml(currentLayoutName)}</h1><p>${escapeHtml(document.getElementById('eventType').value)} · ${guests} guests · ${hallWidth}m × ${hallLength}m</p><img src="${image}"><p class="note">Planning preview only. Confirm final arrangements with your venue and qualified professionals.</p><script>window.onload=()=>window.print()<\/script></body></html>`);
  printWindow.document.close();
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
}
document.getElementById('downloadBtn').addEventListener('click', downloadPDF);

loadSavedLayouts();
