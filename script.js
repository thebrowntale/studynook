const KEY = 'ppsu-study-spots-v1';
const LABELS = {
  noise: ['Silent', 'Quiet', 'Moderate', 'Chatty', 'Loud'],
  wifi: ['Barely there', 'Weak', 'OK', 'Good', 'Excellent'],
  outlets: ['None', 'A few', 'Some', 'Plenty', 'Everywhere'],
  busy: ['Empty', 'Calm', 'Steady', 'Busy', 'Packed']
};
const NAMES = { noise: 'Noise', wifi: 'Wi-Fi', outlets: 'Outlets', busy: 'Crowd' };

// Starting guesses for PPSU spots (values 1-5). Students correct them with ratings.
// Edit names, areas and numbers to match what you actually know about the campus.
const SEED = [
  { id: 1, name: 'Central Library (AC reading hall)', area: 'PPSU Library, open about 8 am to 10 pm', noise: 1, wifi: 4, outlets: 3, busy: 4 },
  { id: 2, name: 'Lakeside Cafeteria', area: 'By the campus lake', noise: 3, wifi: 3, outlets: 2, busy: 3 },
  { id: 3, name: 'Main Canteen', area: 'Canteen block', noise: 5, wifi: 3, outlets: 2, busy: 5 },
  { id: 4, name: 'Garden and Fountain Area', area: 'Open lawn near the fountain', noise: 2, wifi: 2, outlets: 1, busy: 2 },
  { id: 5, name: 'Engineering Building Corridors', area: 'School of Engineering buildings', noise: 3, wifi: 4, outlets: 3, busy: 3 },
  { id: 6, name: 'Computer Lab Seating', area: 'CSE / MLAI labs, when no class is on', noise: 2, wifi: 5, outlets: 5, busy: 3 },
  { id: 7, name: 'Hostel Common Room', area: 'Boys and girls hostel blocks', noise: 3, wifi: 4, outlets: 4, busy: 2 }
];

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fresh = () => SEED.map(s => ({ ...s, reviews: [] }));

let spots = (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { return fresh(); }
})();

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(spots)); }
  catch { alert('Browser storage is full. Try a smaller photo.'); }
}

// The starting values count as one vote; each student review adds another.
const avg = (s, k) => [s[k], ...s.reviews.map(r => r[k])].reduce((a, b) => a + b, 0) / (s.reviews.length + 1);
const stars = s => s.reviews.length ? s.reviews.reduce((a, r) => a + r.stars, 0) / s.reviews.length : 0;
const dots = n => '●'.repeat(Math.round(n)) + '○'.repeat(5 - Math.round(n));

function render() {
  const f = { noise: +$('f-noise').value, wifi: +$('f-wifi').value, outlets: +$('f-outlets').value, busy: +$('f-busy').value };
  const sort = $('f-sort').value;
  const list = spots
    .filter(s => avg(s, 'noise') <= f.noise + .49 && avg(s, 'wifi') >= f.wifi - .49 && avg(s, 'outlets') >= f.outlets - .49 && avg(s, 'busy') <= f.busy + .49)
    .sort((a, b) => sort === 'rating' ? stars(b) - stars(a)
      : sort === 'wifi' ? avg(b, 'wifi') - avg(a, 'wifi')
      : avg(a, sort) - avg(b, sort));
  $('count').textContent = list.length ? `${list.length} spot${list.length > 1 ? 's' : ''} found` : 'No spots match. Loosen a filter or add a new spot.';
  $('grid').innerHTML = list.map(card).join('');
}

function card(s) {
  const latest = [...s.reviews].reverse();
  const photo = (latest.find(r => r.photo) || {}).photo || s.photo;
  const comment = latest.find(r => r.text);
  const rows = Object.keys(LABELS).map(k => {
    const v = avg(s, k);
    return `<dt>${NAMES[k]}</dt><dd><span class="dots" aria-hidden="true">${dots(v)}</span> ${LABELS[k][Math.round(v) - 1]}</dd>`;
  }).join('');
  return `<article class="card">
    <div class="photo" ${photo ? `style="background-image:url('${photo}')"` : ''}>${photo ? '' : 'no photo yet'}</div>
    <div class="body">
      <h2>${esc(s.name)}</h2><p class="area">${esc(s.area || '')}</p>
      <p class="rating">${s.reviews.length ? '★ ' + stars(s).toFixed(1) : 'Not rated yet'} <small>(${s.reviews.length} review${s.reviews.length === 1 ? '' : 's'})</small></p>
      <dl>${rows}</dl>
      ${comment ? `<p class="quote">“${esc(comment.text)}”</p>` : ''}
      <button onclick="openForm(${s.id})">Rate this spot</button>
    </div></article>`;
}

const sel = (name, opts, def) =>
  `<select name="${name}">${opts.map((o, i) => `<option value="${i + 1}" ${i === def ? 'selected' : ''}>${i + 1} – ${o}</option>`).join('')}</select>`;

function openForm(id) {
  const spot = spots.find(s => s.id === id);
  const adding = !spot;
  const q = { noise: 'How loud is it?', wifi: 'How good is the Wi-Fi?', outlets: 'How many outlets?', busy: 'How crowded is it?' };
  $('dlg').innerHTML = `<form id="f">
    <h2>${adding ? 'Add a study spot' : 'Rate ' + esc(spot.name)}</h2>
    ${adding
      ? `<label>Name<input name="name" required maxlength="60"></label><label>Where is it?<input name="area" maxlength="60"></label>`
      : `<label>Overall rating<select name="stars">${[1, 2, 3, 4, 5].map(n => `<option value="${n}" ${n === 4 ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select></label>`}
    ${Object.keys(LABELS).map(k => `<label>${q[k]}${sel(k, LABELS[k], 2)}</label>`).join('')}
    ${adding ? '' : '<label>Comment<textarea name="text" rows="2" maxlength="200" placeholder="Best seats are by the window"></textarea></label>'}
    <label>Photo (optional)<input type="file" name="photo" accept="image/*"></label>
    <div class="row"><button type="button" id="cancel">Cancel</button><button class="primary">${adding ? 'Add spot' : 'Post rating'}</button></div>
  </form>`;
  $('cancel').onclick = () => $('dlg').close();
  $('f').onsubmit = async e => {
    e.preventDefault();
    const d = new FormData(e.target);
    const photo = await shrink(d.get('photo'));
    const nums = Object.fromEntries(Object.keys(LABELS).map(k => [k, +d.get(k)]));
    if (adding) spots.push({ id: Date.now(), name: d.get('name').trim(), area: d.get('area').trim(), ...nums, photo, reviews: [] });
    else spot.reviews.push({ stars: +d.get('stars'), ...nums, text: d.get('text').trim(), photo, date: new Date().toISOString() });
    save(); render(); $('dlg').close();
  };
  $('dlg').showModal();
}

// Shrinks photos so they fit in browser storage.
const shrink = file => new Promise(done => {
  if (!file || !file.size) return done('');
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'), k = Math.min(1, 600 / img.width);
      c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      done(c.toDataURL('image/jpeg', .7));
    };
    img.onerror = () => done('');
    img.src = r.result;
  };
  r.readAsDataURL(file);
});

['noise', 'wifi', 'outlets', 'busy', 'sort'].forEach(k => $('f-' + k).onchange = render);
$('addBtn').onclick = () => openForm();
render();
