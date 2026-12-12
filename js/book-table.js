/* BiteCraft – Book Table. Frontend demo: nothing is sent to a server. */
(function () {
  'use strict';
  const W = 1671, H = 941;
  const $ = id => document.getElementById('bt-' + id);

  // Shapes and label spots are in image pixels. Edit these if the image changes.
  const TABLES = [
    { id: 1, seats: 2, name: 'Oven side', about: 'A table for two beside the pizza counter.', tags: ['oven'], pin: [398, 462],
      shape: '272,490 320,487 385,465 420,468 490,522 445,575 447,630 395,642 290,648' },
    { id: 2, seats: 2, name: 'Front row', about: 'A quiet table for two at the front of the room.', tags: ['open'], pin: [722, 640],
      shape: '590,668 635,660 700,640 750,650 815,715 842,720 838,850 780,866 740,835 690,830 602,800' },
    { id: 3, seats: 4, name: 'Centre stage', about: 'In the middle of the room with a view of the oven.', tags: ['oven', 'open'], pin: [737, 388],
      shape: '603,440 628,405 685,394 720,400 765,400 815,402 862,420 865,590 800,588 720,565 610,582' },
    { id: 4, seats: 4, name: 'Garden light', about: 'A roomy table for four near the windows side.', tags: ['open'], pin: [1080, 492],
      shape: '937,548 962,508 1025,498 1160,502 1202,520 1224,557 1218,688 1158,706 1095,672 1000,702 940,682' },
    { id: 5, seats: 6, name: 'Corner booth', about: 'A booth for six under the first window.', tags: ['booth', 'window'], pin: [968, 272],
      shape: '815,265 955,245 1128,298 1065,345 1065,430 1008,440 970,405 930,412 840,375 815,370' },
    { id: 6, seats: 6, name: 'Window booth', about: 'A booth for six under the big window.', tags: ['booth', 'window'], pin: [1297, 372],
      shape: '1100,350 1255,336 1495,410 1470,450 1500,500 1420,590 1332,560 1330,520 1290,505 1235,522 1127,485 1070,465 1070,345' }
  ];
  const LAMPS = [[597,160,90],[598,195,70],[782,150,90],[950,170,90],[202,245,75],[113,285,75],[818,148,55],[1198,232,75],[1464,312,75],[490,370,190],[650,330,110],[300,390,110],[405,255,190],[640,285,110]];
  const WINDOWS = ['1005,128 1030,106 1080,104 1130,126 1158,160 1155,282 1005,236', '1248,190 1270,172 1330,170 1390,200 1422,232 1415,362 1248,304'];

  const state = { guests: 2, picked: null, booking: null };
  const pts = s => s.split(' ').map(p => p.split(',').map(Number));
  const box = t => {
    const p = pts(t.shape), xs = p.map(a => a[0]), ys = p.map(a => a[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };

  // Same date + time + table always gives the same answer (pretend bookings).
  function isBusy(t) {
    const key = $('date').value + $('time').value + t.id;
    let n = 7;
    for (const c of key) n = (n * 31 + c.charCodeAt(0)) % 9973;
    return n % 10 < 3;
  }
  const hour = () => Number($('time').value.slice(0, 2));
  const mood = () => hour() >= 19 ? 'night' : hour() >= 17 ? 'sunset' : 'day';
  const fits = t => t.seats >= state.guests;

  function setupTimes() {
    const now = new Date();
    const iso = d => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const day = new Date(now);
    if (now.getHours() >= 22) day.setDate(day.getDate() + 1);
    $('date').min = iso(day);
    $('date').value = iso(day);
    for (let h = 12; h <= 22; h++) {
      for (const m of ['00', '30']) $('time').add(new Option(`${h}:${m}`, `${h}:${m}`));
    }
    $('time').value = '20:00';
    dropPastTimes();
  }
  function dropPastTimes() {
    const now = new Date();
    const picked = $('date').value;
    const today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    for (const o of $('time').options) {
      const [h, m] = o.value.split(':').map(Number);
      o.disabled = picked === today && h * 60 + m <= now.getHours() * 60 + now.getMinutes();
    }
    if ($('time').selectedOptions[0]?.disabled) {
      const next = [...$('time').options].find(o => !o.disabled);
      if (next) $('time').value = next.value;
    }
  }

  // Lighting, reserved shading, spotlight and click areas.
  function drawEffects() {
    const m = mood(), picked = state.picked;
    const glow = m === 'night' ? .75 : m === 'sunset' ? .4 : .12;
    const room = '7,155 808,4 1662,231 1644,623 737,935 15,511';
    let s = `<defs>
      <radialGradient id="g-hole"><stop offset="0" stop-color="#000" stop-opacity=".95"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <radialGradient id="g-warm"><stop offset="0" stop-color="#ffc46b" stop-opacity=".9"/><stop offset="1" stop-color="#ff7900" stop-opacity="0"/></radialGradient>
      <filter id="g-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
      <mask id="m-light" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>
        ${LAMPS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g-hole)"/>`).join('')}
        ${picked ? `<polygon points="${picked.shape}" fill="#000" filter="url(#g-soft)"/>` : ''}</mask>
      <mask id="m-spot" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/>
        ${picked ? `<polygon points="${picked.shape}" fill="#000" stroke="#000" stroke-width="30" filter="url(#g-soft)"/>` : ''}</mask>
    </defs>`;
    if (m !== 'day') {
      const tint = m === 'night' ? '#35315e' : '#d9783a';
      s += `<polygon points="${room}" fill="${tint}" opacity="${m === 'night' ? .68 : .38}" mask="url(#m-light)" style="mix-blend-mode:multiply;pointer-events:none"/>`;
      s += WINDOWS.map(w => `<polygon points="${w}" fill="${m === 'night' ? '#243466' : '#ff9a55'}" opacity="${m === 'night' ? .93 : .65}" style="mix-blend-mode:multiply;pointer-events:none"/>`).join('');
    }
    s += LAMPS.slice(0, 9).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * .7}" fill="url(#g-warm)" opacity="${glow}" style="mix-blend-mode:screen;pointer-events:none"/>`).join('');
    s += `<ellipse class="bt-flicker" cx="405" cy="255" rx="80" ry="55" fill="url(#g-warm)" style="mix-blend-mode:screen;pointer-events:none"/>`;
    for (let i = 0; i < 9; i++) s += `<circle class="bt-ember" cx="${378 + i * 7}" cy="${262 - (i % 3) * 5}" r="${1.5 + (i % 3) * .6}" style="animation-delay:-${(i * .53).toFixed(2)}s"/>`;
    for (const t of TABLES) {
      if (isBusy(t)) s += `<polygon points="${t.shape}" fill="#8a8580" opacity=".8" filter="url(#g-soft)" style="mix-blend-mode:saturation;pointer-events:none"/>`;
    }
    if (picked) {
      s += `<polygon points="${room}" fill="#120a06" opacity=".48" mask="url(#m-spot)" style="pointer-events:none"/>`;
      const c = box(picked);
      s += `<ellipse cx="${c.x + c.w / 2}" cy="${c.y + c.h * .42}" rx="${c.w * .55}" ry="${c.h * .55}" fill="url(#g-warm)" opacity=".38" style="mix-blend-mode:soft-light;pointer-events:none"/>`;
    }
    s += TABLES.map(t => `<polygon class="bt-hit" data-id="${t.id}" points="${t.shape}"/>`).join('');
    $('fx').innerHTML = s;
  }

  function drawTables() {
    $('pins').innerHTML = '';
    $('list').innerHTML = '';
    for (const t of TABLES) {
      const busy = isBusy(t), on = state.picked === t;
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'bt-pin' + (busy ? ' is-busy' : '') + (on ? ' is-picked' : '');
      pin.style.left = t.pin[0] / W * 100 + '%';
      pin.style.top = t.pin[1] / H * 100 + '%';
      pin.textContent = busy ? `${t.id} taken` : t.id;
      pin.tabIndex = -1; // keyboard users use the list below
      pin.onclick = () => pick(t);
      $('pins').append(pin);

      const li = document.createElement('li');
      const note = busy ? 'Taken at this time' : !fits(t) ? 'Too small for your group' : 'Free';
      li.innerHTML = `<button type="button" aria-pressed="${on}" ${busy || !fits(t) ? 'disabled' : ''}><b>${t.id}. ${t.name}</b><span>${t.seats} seats · ${note}</span></button>`;
      li.firstChild.onclick = () => pick(t);
      $('list').append(li);
    }
  }

  // Move the "camera": keep the picked table centred without showing empty edges.
  function aim() {
    const view = $('view'), stage = $('stage');
    const vw = view.clientWidth, vh = view.clientHeight;
    const fit = Math.min(vw / W, vh / H);
    const sw = W * fit, sh = H * fit;
    stage.style.width = sw + 'px';
    stage.style.height = sh + 'px';
    let z = 1, x = (vw - sw) / 2, y = (vh - sh) / 2;
    if (state.picked) {
      const b = box(state.picked);
      z = Math.min(2.6, vw * .6 / (b.w * fit), vh * .65 / (b.h * fit));
      const clamp = (v, size, room) => size <= room ? (room - size) / 2 : Math.min(0, Math.max(room - size, v));
      x = clamp(vw / 2 - (b.x + b.w / 2) * fit * z, sw * z, vw);
      y = clamp(vh / 2 - (b.y + b.h / 2) * fit * z, sh * z, vh);
    }
    stage.style.transform = `translate(${x}px,${y}px) scale(${z})`;
    stage.style.setProperty('--z', z);
    $('whole').hidden = !state.picked;
  }

  function render() {
    drawEffects();
    drawTables();
    const m = mood();
    $('view').className = 'bt-view bt-' + m;
    $('mood').textContent = { day: 'Daylight lunch', sunset: 'Golden hour', night: 'Evening lights' }[m];
    const t = state.picked;
    $('empty').hidden = !!t || !!state.booking;
    $('form').hidden = !t || !!state.booking;
    $('done').hidden = !state.booking;
    if (t) {
      $('title').textContent = `Table ${t.id}: ${t.name}`;
      $('about').textContent = `${t.about} Seats ${t.seats}.`;
    }
    aim();
  }

  function say(text) { $('message').textContent = text; }

  function pick(t) {
    if (state.booking) return say('You are holding a table. Cancel it to choose another.');
    if (isBusy(t)) return say(`Table ${t.id} is taken at ${$('time').value}. Try another table or time.`);
    if (!fits(t)) return say(`Table ${t.id} seats ${t.seats}. Your group is ${state.guests}.`);
    state.picked = t;
    say(`Table ${t.id} selected.`);
    render();
  }

  function findBest() {
    if (state.booking) return say('Cancel your current table first.');
    const vibe = $('vibe').value;
    const free = TABLES.filter(t => !isBusy(t) && fits(t));
    if (!free.length) return say(`No free table for ${state.guests} at ${$('time').value}. Try another time.`);
    const score = t => (vibe === 'any' || t.tags.includes(vibe) ? 0 : 100) + t.seats - state.guests;
    const best = free.sort((a, b) => score(a) - score(b))[0];
    pick(best);
    if (vibe !== 'any' && !best.tags.includes(vibe)) say(`Nothing free matches that wish, so here is table ${best.id}.`);
  }

  // Anything that changes availability re-checks the selection.
  function refresh() {
    say('');
    if (state.picked && !state.booking && (isBusy(state.picked) || !fits(state.picked))) {
      say(`Table ${state.picked.id} no longer works for this choice. Pick another.`);
      state.picked = null;
    }
    render();
  }

  function setGuests(n) {
    if (state.booking) return say('Cancel your current table first.');
    if (n > 6) return say('For more than 6 guests, please contact the restaurant.');
    state.guests = Math.max(1, n);
    $('guests').textContent = state.guests;
    refresh();
  }

  // ---- Ticket ----
  function makeTicket(b) {
    const c = document.createElement('canvas');
    c.width = 720; c.height = 960;
    const g = c.getContext('2d');
    g.fillStyle = '#38231C'; g.fillRect(0, 0, 720, 960);
    const s = box(b.table), pad = 40;
    let cw = s.w + pad * 2, ch = cw * 2 / 3;
    if (ch < s.h + pad) { ch = s.h + pad; cw = ch * 1.5; }
    const sx = Math.max(0, Math.min(W - cw, s.x + s.w / 2 - cw / 2));
    const sy = Math.max(0, Math.min(H - ch, s.y + s.h / 2 - ch / 2));
    g.fillStyle = '#FFE5C5'; g.fillRect(0, 0, 720, 480);
    g.drawImage($('img'), sx, sy, cw, ch, 0, 0, 720, 480);
    const line = (text, y, font, color) => { g.font = font; g.fillStyle = color; g.fillText(text, 40, y, 640); };
    line('BiteCraft', 550, '700 46px Poppins, sans-serif', '#FF7900');
    line(`Table ${b.table.id}, ${b.table.name}`, 612, '600 34px Poppins, sans-serif', '#FFF8F0');
    line(`${b.date} at ${b.time}`, 678, '400 30px Inter, sans-serif', '#FFF8F0');
    line(`${b.guests} ${b.guests === 1 ? 'guest' : 'guests'} · ${b.occasion}`, 724, '400 30px Inter, sans-serif', '#FFF8F0');
    line(b.name, 770, '400 30px Inter, sans-serif', '#FFF8F0');
    g.setLineDash([12, 10]); g.strokeStyle = '#FF7900'; g.beginPath(); g.moveTo(40, 808); g.lineTo(680, 808); g.stroke();
    line(b.code, 870, '700 44px monospace', '#FFE5C5');
    line('Demo ticket. This is not a real reservation.', 920, '400 22px Inter, sans-serif', '#FFE5C5');
    return c.toDataURL('image/png');
  }

  function calendarFile(b) {
    const start = b.date.replace(/-/g, '') + 'T' + b.time.replace(':', '') + '00';
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BiteCraft//Demo//EN', 'BEGIN:VEVENT',
      `UID:${b.code}@bitecraft.demo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`, `DTSTART:${start}`, 'DURATION:PT1H30M',
      `SUMMARY:BiteCraft table ${b.table.id} (demo)`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'));
  }

  async function submit(e) {
    e.preventDefault();
    const name = $('name').value.trim(), phone = $('phone').value.replace(/\s/g, '');
    if (name.length < 2) { $('error').textContent = 'Enter your name.'; return $('name').focus(); }
    if (!/^\+?\d{8,15}$/.test(phone)) { $('error').textContent = 'Enter a phone number with 8 to 15 digits.'; return $('phone').focus(); }
    $('error').textContent = '';
    const b = { table: state.picked, name, guests: state.guests, date: $('date').value, time: $('time').value,
      occasion: $('occasion').value, code: 'BC-' + Math.random().toString(36).slice(2, 7).toUpperCase() };
    await document.fonts?.ready;
    state.booking = b;
    $('ticket').src = makeTicket(b);
    if ($('download')) $('download').href = $('ticket').src;
    if ($('ics')) $('ics').href = calendarFile(b);
    lock(true);
    render();
    say(`Demo hold created: ${b.code}.`);
  }
  function lock(on) { for (const k of ['date', 'time', 'vibe']) $(k).disabled = on; }

  // ---- Fire crackle, generated in the browser (no audio files) ----
  let audio = null;
  function toggleSound() {
    const btn = $('sound');
    if (audio) { audio.close(); audio = null; }
    else {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      const rate = audio.sampleRate, buf = audio.createBuffer(1, rate * 6, rate), d = buf.getChannelData(0);
      let low = 0, pop = 0;
      for (let i = 0; i < d.length; i++) {
        low = (low + .02 * (Math.random() * 2 - 1)) / 1.02;
        if (Math.random() < .00018) pop = Math.random();
        pop *= .992;
        d[i] = low * 1.4 + pop * (Math.random() * 2 - 1) * .5;
      }
      const src = audio.createBufferSource(), vol = audio.createGain();
      src.buffer = buf; src.loop = true; vol.gain.value = .35;
      src.connect(vol).connect(audio.destination);
      src.start();
    }
    btn.setAttribute('aria-pressed', !!audio);
    btn.textContent = audio ? 'Sound on' : 'Sound off';
  }

  $('img').src = window.BT_IMAGE;
  setupTimes();
  $('date').onchange = () => {
    if (!$('date').value || $('date').value < $('date').min) $('date').value = $('date').min;
    dropPastTimes(); refresh();
  };
  $('time').onchange = refresh;
  $('less').onclick = () => setGuests(state.guests - 1);
  $('more').onclick = () => setGuests(state.guests + 1);
  $('best').onclick = findBest;
  $('sound').onclick = toggleSound;
  $('whole').onclick = () => { if (!state.booking) state.picked = null; else return say('Your held table stays in view.'); say(''); render(); };
  $('form').onsubmit = submit;
  $('again').onclick = () => { state.booking = null; state.picked = null; lock(false); say('Demo hold cancelled.'); render(); };
  $('fx').addEventListener('click', e => {
    const t = TABLES.find(t => t.id === Number(e.target.dataset.id));
    if (t) pick(t);
  });
  new ResizeObserver(aim).observe($('view'));
  render();
})();
