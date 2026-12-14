/* BONE ORCHESTRA — living photo interface. The altar photograph is the instrument. Everything is mapped in
   image coordinates (2000×1114): 49 keys, ten round buttons, two wheels, two crystals, two rings, the reeds,
   the rose, the red screen and the skull. gl.js renders the photo with depth; overlays follow the same transform.
   Talks to the engine only through window.BO. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = BO.state;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  // optional curated build: window.BO_PICKS = { insts:[ids], scales:[indices], chambers:[indices] }
  const PK = window.BO_PICKS || {};
  const INSTS = PK.insts ? BO.INSTRUMENTS.filter((x) => PK.insts.includes(x.id)) : BO.INSTRUMENTS;
  const SCALE_IDX = PK.scales || BO.SCALES.map((_, i) => i);
  const CH_IDX = PK.chambers || BO.CHAMBERS.map((c) => c.i);
  if (!INSTS.some((x) => x.id === S.inst)) BO.set('inst', INSTS[0].id);
  if (!SCALE_IDX.includes(S.scale)) BO.set('scale', SCALE_IDX[0]);
  if (!CH_IDX.includes(S.chamber)) BO.setChamber(CH_IDX[0]);
  const OL = []; for (let c = 0x1c5a; c <= 0x1c77; c++) OL.push(String.fromCharCode(c)); // Ol Chiki letters

  /* ---------------- geometry measured from the photo ---------------- */
  const IW = 2000, IH = 1114, CX = IW / 2, CY = IH / 2;
  const KB = { y0: 909, y1: 1072, yb: 1000, n: 29 };
  const leftAt = (y) => 369 + (1073 - y) * 0.349, rightAt = (y) => 1813 - (1073 - y) * 0.4286;
  const X = (u, y) => leftAt(y) + u * (rightAt(y) - leftAt(y));
  const BUTTONS = Array.from({ length: 10 }, (_, i) => ({ x: 566 + i * 78.3, y: 843, r: 19 }));
  const EYES = [[868, 358], [1040, 353]];
  const SKULL = { x: 950, y: 470, rx: 215, ry: 235 };
  const SCREEN = { x: 760, y: 698, w: 525, h: 132 };
  const STARS = [[628, 562], [1255, 255], [375, 350], [1530, 505], [150, 210], [1215, 410], [760, 700]];
  const WSEMI = [0, 2, 4, 5, 7, 9, 11];
  // depth of each overlay layer, matching the shader's depth map
  const D_PANEL = 0.6, D_SKULL = 1.0, D_HAND = 0.85;

  /* ---------------- build the overlay ---------------- */
  const svg = $('#keys');
  const gRoot = el('g', {}, svg);
  const gW = el('g', {}, gRoot), gB = el('g', {}, gRoot), gMark = el('g', {}, gRoot), gHot = el('g', {}, gRoot), gBtn = el('g', {}, gRoot);
  const KEYS = [];
  for (let i = 0; i < KB.n; i++) {
    const u0 = i / KB.n, u1 = (i + 1) / KB.n, o = Math.floor(i / 7), k = o * 12 + WSEMI[i % 7];
    const pts = [[X(u0, KB.y0) + 1, KB.y0], [X(u1, KB.y0) - 1, KB.y0], [X(u1, KB.y1) - 1, KB.y1], [X(u0, KB.y1) + 1, KB.y1]];
    KEYS[k] = { k, black: false, poly: el('polygon', { points: pts.map((q) => q.join(',')).join(' '), class: 'w' }, gW), mx: X((u0 + u1) / 2, 1052), my: 1052 };
  }
  for (let i = 0; i < KB.n - 1; i++) {
    if (![0, 1, 3, 4, 5].includes(i % 7)) continue;
    const u = (i + 1) / KB.n, hw = 0.29 / KB.n, o = Math.floor(i / 7), k = o * 12 + WSEMI[i % 7] + 1;
    const pts = [[X(u - hw, KB.y0), KB.y0], [X(u + hw, KB.y0), KB.y0], [X(u + hw, KB.yb), KB.yb], [X(u - hw, KB.yb), KB.yb]];
    KEYS[k] = { k, black: true, poly: el('polygon', { points: pts.map((q) => q.join(',')).join(' '), class: 'b' }, gB), mx: X(u, 985), my: 985 };
  }
  const skull = el('ellipse', { cx: SKULL.x, cy: SKULL.y, rx: SKULL.rx, ry: SKULL.ry, class: 'skull', tabindex: 0, role: 'slider', 'aria-label': "Agyasur's Furnace: drag up or down to stoke, hold to pump the bellows" }, gHot);
  const btns = BUTTONS.map((b, i) => { const c = el('circle', { cx: b.x, cy: b.y, r: b.r, class: 'btn', tabindex: 0, role: 'button' }, gBtn); c.dataset.i = i; return c; });

  /* ---------------- photo controls: wheels, crystals, rings, reeds, rose ---------------- */
  const sliderEl = (id) => document.getElementById(id);
  function setParam(id, v) { const inp = sliderEl(id); inp.value = clamp(Math.round(v), 0, 100); inp.dispatchEvent(new Event('input')); }
  const DRAGS = [
    { id: 'possession', name: 'Possession (left wheel)', shape: ['rect', { x: 188, y: 890, width: 46, height: 125, rx: 8 }], d: D_PANEL },
    { id: 'echo', name: 'Echo (right wheel)', shape: ['rect', { x: 283, y: 890, width: 46, height: 125, rx: 8 }], d: D_PANEL },
    { id: 'space', name: 'Chamber send (left crystal)', shape: ['polygon', { points: '420,250 520,300 535,500 450,545 360,480 365,330' }], d: 0.3, glow: [450, 410] },
    { id: 'deltaVol', name: 'Delta waves (right crystal)', shape: ['polygon', { points: '1235,405 1310,420 1330,540 1270,575 1200,540 1205,450' }], d: 0.3, glow: [1265, 490] },
  ];
  DRAGS.forEach((g) => {
    const n = el(g.shape[0], Object.assign({ class: 'drag', tabindex: 0, role: 'slider', 'aria-label': g.name }, g.shape[1]), gHot);
    el('title', {}, n).textContent = g.name + ': drag up or down';
    let dr = null;
    n.addEventListener('pointerdown', (e) => { e.preventDefault(); n.setPointerCapture(e.pointerId); dr = { y: e.clientY, v: +sliderEl(g.id).value }; });
    n.addEventListener('pointermove', (e) => { if (dr) setParam(g.id, dr.v + (dr.y - e.clientY) * 0.5); });
    const up = () => (dr = null); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up);
    n.addEventListener('keydown', (e) => { const s2 = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 5 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -5 : 0; if (s2) { e.preventDefault(); e.stopPropagation(); setParam(g.id, +sliderEl(g.id).value + s2); } });
    g.node = n;
  });
  const HOTS = [
    { key: 'rakta', name: 'Raktabija (the big ring)', shape: ['circle', { cx: 1345, cy: 600, r: 40 }], at: [1345, 600], d: D_HAND, act: () => toggleRakta() },
    { key: 'hammer', name: "Lohasur's Hammer (the left ring)", shape: ['circle', { cx: 655, cy: 712, r: 34 }], at: [655, 712], d: D_HAND, act: () => BO.hammer() },
    { key: 'drone', name: 'Tanpura drone (the reeds)', shape: ['polygon', { points: '1690,160 1990,120 1995,1000 1830,1000 1760,700 1700,450' }], at: [1840, 520], d: 0.15, act: () => toggleDrone() },
    { key: 'rose', name: 'Next chamber (the rose)', shape: ['circle', { cx: 410, cy: 125, r: 85 }], at: [410, 125], d: 0.15, act: (e) => stepChamber(e && e.shiftKey ? -1 : 1) },
  ];
  HOTS.forEach((h) => {
    const n = el(h.shape[0], Object.assign({ class: 'hot', tabindex: 0, role: 'button', 'aria-label': h.name }, h.shape[1]), gHot);
    el('title', {}, n).textContent = h.name;
    n.addEventListener('click', (e) => h.act(e));
    n.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); h.act(e); } });
    h.node = n; h.pulse = 0;
  });

  /* ---------------- tuning: each piano key plays the nearest note of the mode ---------------- */
  let keyMap = [];
  function remap() {
    const r = BO.SCALES[S.scale].r, L = r.length, cents = r.map((x) => 1200 * Math.log2(x)).concat([1200]);
    keyMap = KEYS.map((K) => {
      const semi = K.k % 12, oct = Math.floor(K.k / 12) - 2, tgt = semi * 100;
      let best = 0, bd = 1e9; cents.forEach((c, d) => { const df = Math.abs(c - tgt); if (df < bd) { bd = df; best = d; } });
      return { deg: best, oct, inScale: bd < 40, sa: best % L === 0 && bd < 40 };
    });
    gMark.innerHTML = '';
    KEYS.forEach((K, i) => { const m = keyMap[i]; if (m.inScale) el('circle', { cx: K.mx, cy: K.my + (K.black ? 0 : 6), r: K.black ? 5 : 6, class: 'dot' + (m.sa ? ' sa' : '') }, gMark); });
    labelKeys();
  }

  /* ---------------- musical typing: the whole computer keyboard ----------------
     Each row plays consecutive degrees of the current mode, starting on Sa.
     Home row A S D F G H J K L ; ' is the middle, the top row Q..] an octave up,
     the bottom row Z../ an octave down. Keys are matched by physical position
     (e.code), so Shift, Caps Lock and other layouts never leave a note hanging. */
  const ROWS = [
    { name: 'top', off: 1, codes: ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'], caps: ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'] },
    { name: 'home', off: 0, codes: ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote'], caps: ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"] },
    { name: 'bottom', off: -1, codes: ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'], caps: ['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'] },
  ];
  const NOTE_KEY = {}; ROWS.forEach((R) => R.codes.forEach((c, j) => (NOTE_KEY[c] = { row: R, j, cap: R.caps[j] })));
  // some virtual keyboards and remote tools send no e.code: fall back to the character
  const KEY_CODE = { '-': 'Minus', '_': 'Minus', '=': 'Equal', '+': 'Equal', '9': 'Digit9', '0': 'Digit0', '\\': 'Backslash', '|': 'Backslash', ' ': 'Space', 'Enter': 'Enter', 'Tab': 'Tab', 'Escape': 'Escape' };
  ROWS.forEach((R) => R.caps.forEach((ch, j) => { KEY_CODE[ch.toLowerCase()] = R.codes[j]; }));
  Object.assign(KEY_CODE, { ':': 'Semicolon', '"': 'Quote', '{': 'BracketLeft', '}': 'BracketRight', '<': 'Comma', '>': 'Period', '?': 'Slash' });
  const codeOf = (e) => (e.code && e.code !== 'Unidentified' ? e.code : KEY_CODE[e.key && e.key.length === 1 ? e.key.toLowerCase() : e.key] || '');
  const OCT_MIN = -1, OCT_MAX = 2; let typOct = 0;
  const TOUCH = [0.3, 0.45, 0.6, 0.75, 0.9, 1]; let touchI = 3;
  const vel = () => TOUCH[touchI];
  function noteOf(code) { const n = NOTE_KEY[code], L = BO.SCALES[S.scale].r.length; return { deg: n.j % L, oct: typOct + n.row.off + Math.floor(n.j / L) }; }
  // photo key (0..48) that sounds a given degree, or -1 if it is off the keyboard
  function kiOf(deg, oct) { const k = Math.round(12 * Math.log2(BO.freqOf(deg, oct) / S.root)) + 24; return k >= 0 && k <= 48 ? k : -1; }

  function labelKeys() {
    gMark.querySelectorAll('.lbl').forEach((n) => n.remove());
    const per = {};
    ['home', 'bottom', 'top'].forEach((rn) => { const R = ROWS.find((x) => x.name === rn);
      R.codes.forEach((c, j) => { const { deg, oct } = noteOf(c), ki = kiOf(deg, oct); if (ki < 0) return; (per[ki] = per[ki] || []).push({ cap: R.caps[j], home: rn === 'home' }); }); });
    Object.keys(per).forEach((ki) => { const K = KEYS[ki]; if (!K) return;
      per[ki].slice(0, 2).forEach((x, n) => { const t = el('text', { x: K.mx, y: K.my - 14 - n * 26, class: 'lbl' + (K.black ? ' onb' : '') + (x.home ? '' : ' alt') }, gMark); t.textContent = x.cap; }); });
    const sa = S.root * Math.pow(2, typOct);
    $('#oct').innerHTML = `SA ${sa < 100 ? sa.toFixed(1) : Math.round(sa)}<small>${typOct > 0 ? '+' : ''}${typOct} oct</small>`;
    nameStrip();
  }

  /* the on-screen key strip in the drawer: the same three rows, lit while they sound */
  const kstrip = $('#kstrip'), STRIP = {};
  ROWS.forEach((R) => {
    const row = document.createElement('div'); row.className = 'krow ' + R.name;
    const lab = document.createElement('span'); lab.className = 'koct'; row.appendChild(lab); R.lab = lab;
    R.codes.forEach((c, j) => {
      const b = document.createElement('button'); b.className = 'kk'; b.tabIndex = -1; b.type = 'button'; b.dataset.code = c;
      b.innerHTML = `<b>${R.caps[j]}</b><i></i>`; row.appendChild(b); STRIP[c] = b;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); strike(c, e.shiftKey); });
      const up = () => release('kb:' + c); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    });
    kstrip.appendChild(row);
  });
  function nameStrip() {
    ROWS.forEach((R) => { const o = typOct + R.off; R.lab.textContent = (o > 0 ? '+' : '') + o;
      R.codes.forEach((c) => { const { deg, oct } = noteOf(c), b = STRIP[c]; b.lastChild.textContent = BO.degName(deg); b.classList.toggle('sa', deg === 0); b.classList.toggle('far', kiOf(deg, oct) < 0); }); });
  }

  /* ---------------- playing ---------------- */
  const held = {}; let lastHandle = null;
  const keyLit = new Map();
  let push = 0, lookKey = null;
  function press(id, deg, oct, glide, ki, v) {
    if (!BO.ready || held[id]) return false;
    if (ki == null) ki = kiOf(deg, oct);
    if (KEYS[ki]) { keyLit.set(ki, { life: 1, held: true, own: true }); lookKey = KEYS[ki]; lookT = performance.now(); }
    if (glide && lastHandle && !lastHandle.dead && BO.glide(lastHandle, deg, oct)) { held[id] = { glideOnly: true, ki }; return true; }
    const h = BO.noteOn(deg, oct, v != null ? v : vel()); held[id] = { h, ki }; lastHandle = h;
    push = Math.min(1.6, push + 0.45);
    return true;
  }
  function release(id) {
    const e = held[id]; delete held[id]; if (!e) return;
    const L = keyLit.get(e.ki); if (L) L.held = false; if (e.h) BO.noteOff(e.h);
    if (id.startsWith('kb:') && STRIP[id.slice(3)]) STRIP[id.slice(3)].classList.remove('on');
  }
  function strike(code, glide) { const { deg, oct } = noteOf(code); if (press('kb:' + code, deg, oct, glide)) STRIP[code].classList.add('on'); }
  function releaseAll() { Object.keys(held).forEach(release); BO.furnace.setHold(false); }
  KEYS.forEach((K, i) => {
    K.poly.addEventListener('pointerdown', (e) => { e.preventDefault(); K.poly.setPointerCapture(e.pointerId); const m = keyMap[i]; press('ptr' + i, m.deg, m.oct, e.shiftKey, i); });
    const up = () => release('ptr' + i); K.poly.addEventListener('pointerup', up); K.poly.addEventListener('pointercancel', up); K.poly.addEventListener('lostpointercapture', up);
  });
  const keyFromFreq = (f) => clamp(Math.round(12 * Math.log2(f / S.root)) + 24, 0, 48);

  /* ---------------- voices on the round buttons ---------------- */
  const btnVoice = (i) => INSTS[i] || null;
  btns.forEach((b, i) => {
    const v = btnVoice(i); if (!v) { b.style.display = 'none'; return; }
    el('title', {}, b).textContent = `${v.name} · ${v.origin}`; b.setAttribute('aria-label', v.name);
    const act = () => setInst(v.id);
    b.addEventListener('click', act); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); act(); } });
  });
  // the drawer's voice list: click a name to choose it and hear Sa
  const vgrid = $('#vgrid'), VCHIP = {};
  INSTS.forEach((v) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vc'; b.title = `${v.name} · ${v.origin}`; b.style.setProperty('--vc', v.color || '#ff2a33');
    b.innerHTML = `${v.name}<small>${v.origin}</small>`; b.onclick = () => { setInst(v.id); preview(); }; vgrid.appendChild(b); VCHIP[v.id] = b;
  });
  let pvT = 0;
  function preview() { if (!BO.ready) return; clearTimeout(pvT); release('pv'); press('pv', 0, typOct, false); pvT = setTimeout(() => release('pv'), 750); }
  function setInst(id) {
    BO.set('inst', id); const it = BO.INSTRUMENTS.find((x) => x.id === id);
    $('#voice').innerHTML = `${it.name.toUpperCase()}<small>${it.origin}</small>`;
    btns.forEach((b, i) => b.classList.toggle('on', !!btnVoice(i) && btnVoice(i).id === id));
    Object.keys(VCHIP).forEach((k) => VCHIP[k].classList.toggle('on', k === id));
    show(it.name.toUpperCase(), it.origin.toUpperCase());
  }
  const stepInst = (d) => { const i = INSTS.findIndex((x) => x.id === S.inst); setInst(INSTS[(i + d + INSTS.length) % INSTS.length].id); };
  $('#prevI').onclick = () => stepInst(-1); $('#nextI').onclick = () => stepInst(1);

  /* ---------------- drawer controls ---------------- */
  // a select gives focus back after a choice, so letter keys keep playing instead of jumping through its options
  const scaleSel = $('#scale'); SCALE_IDX.forEach((i) => scaleSel.add(new Option(BO.SCALES[i].name, i))); scaleSel.value = S.scale;
  scaleSel.onchange = () => { BO.set('scale', +scaleSel.value); remap(); scaleSel.blur(); show(BO.SCALES[S.scale].name.toUpperCase(), BO.SCALES[S.scale].region.toUpperCase()); };
  const rootSel = $('#root'); BO.ROOTS.forEach((r) => rootSel.add(new Option(r + ' Hz', r))); rootSel.value = S.root;
  rootSel.onchange = () => { BO.set('root', +rootSel.value); labelKeys(); rootSel.blur(); show('SA ' + S.root + ' HZ', ''); };
  const setOct = (o) => { const n = clamp(o, OCT_MIN, OCT_MAX); if (n === typOct) return; typOct = n; labelKeys(); show('OCTAVE ' + (typOct > 0 ? '+' : '') + typOct, 'HOME ROW SA ' + Math.round(S.root * Math.pow(2, typOct)) + ' HZ'); };
  $('#octDn').onclick = () => setOct(typOct - 1); $('#octUp').onclick = () => setOct(typOct + 1);
  const setTouch = (i) => { touchI = clamp(i, 0, TOUCH.length - 1); $('#vel').innerHTML = `${Math.round(vel() * 100)}<small>${['whisper', 'soft', 'gentle', 'firm', 'hard', 'fierce'][touchI]}</small>`; };
  $('#velDn').onclick = () => { setTouch(touchI - 1); show('TOUCH ' + Math.round(vel() * 100), ''); }; $('#velUp').onclick = () => { setTouch(touchI + 1); show('TOUCH ' + Math.round(vel() * 100), ''); };
  setTouch(touchI);
  const LABEL = { possession: 'POSSESSION', echo: 'ECHO', space: 'CHAMBER SEND', deltaVol: 'DELTA WAVES' };
  document.querySelectorAll('.sl input').forEach((inp) => inp.addEventListener('input', () => {
    inp.previousElementSibling.textContent = inp.value; if (inp.id === 'fert') BO.rakta.fert = inp.value / 100; else BO.set(inp.id, inp.value / 100);
    if (LABEL[inp.id]) show(LABEL[inp.id], inp.value + '%');
  }));
  const raktaBtn = $('#rakta');
  function toggleRakta() { BO.rakta.on = !BO.rakta.on; raktaBtn.classList.toggle('on', BO.rakta.on); pulseHot('rakta'); show(BO.rakta.on ? 'RAKTABIJA' : 'RAKTABIJA SLEEPS', BO.rakta.on ? 'EVERY DROP A BROTHER' : ''); }
  raktaBtn.onclick = toggleRakta;
  $('#hammer').onclick = () => BO.hammer();
  const droneBtn = $('#drone');
  function toggleDrone() { BO.set('drone', !S.drone); droneBtn.classList.toggle('on', S.drone); pulseHot('drone'); show(S.drone ? 'TANPURA' : 'TANPURA SILENT', S.drone ? 'FOUR STRINGS ON SA' : ''); }
  droneBtn.onclick = toggleDrone;
  function pulseHot(k) { const h = HOTS.find((x) => x.key === k); if (h) h.pulse = 1; }

  /* drawer + full screen */
  const strip = $('#strip'), handle = $('#handle');
  function setDrawer(open) {
    if (open !== strip.classList.contains('open')) releaseAll();
    // closing must not leave focus on a hidden control; opening never moves focus, so typing stays live
    if (!open && strip.contains(document.activeElement) && document.activeElement !== handle) document.activeElement.blur();
    strip.classList.toggle('open', open); handle.setAttribute('aria-expanded', open); handle.firstElementChild.textContent = (open ? '▼' : '▲') + ' ALTAR CONTROLS · TAB';
  }
  handle.addEventListener('click', (e) => { if (e.target.id === 'fsBtn') return; setDrawer(!strip.classList.contains('open')); });
  const fsBtn = $('#fsBtn');
  const goFull = (e) => { e.stopPropagation(); const d = document; try { if (d.fullscreenElement) d.exitFullscreen(); else d.documentElement.requestFullscreen().catch(() => { fsBtn.textContent = 'FULL SCREEN UNAVAILABLE'; }); } catch (err) { fsBtn.textContent = 'FULL SCREEN UNAVAILABLE'; } };
  fsBtn.addEventListener('click', goFull); fsBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goFull(e); } });

  /* ---------------- chambers ---------------- */
  const grid = $('#grid'); $('#chTitle').textContent = `${CH_IDX.length} Chambers`;
  BO.FAMILIES.forEach((F, fi) => {
    const mine = CH_IDX.filter((i) => Math.floor(i / 10) === fi); if (!mine.length) return;
    const row = document.createElement('div'); row.className = 'fam'; row.style.setProperty('--fc', F.color);
    row.innerHTML = `<h3>${F.name}</h3>`; const cells = document.createElement('div'); cells.className = 'cells' + (mine.length <= 2 ? ' two' : '');
    mine.forEach((ci) => { const c = BO.CHAMBERS[ci], b = document.createElement('button'); b.className = 'c'; b.dataset.i = ci; b.title = `${c.name} · delta ${c.beat} Hz`;
      b.innerHTML = `<b>${String(c.n).padStart(2, '0')}</b>${c.name}`; b.onclick = () => BO.setChamber(ci); cells.appendChild(b); });
    row.appendChild(cells); grid.appendChild(row);
  });
  let chamber = BO.CHAMBERS[S.chamber];
  function stepChamber(d) { const ci = CH_IDX.indexOf(S.chamber), n = CH_IDX.length; BO.setChamber(CH_IDX[(ci + d + n) % n]); pulseHot('rose'); }
  function showChamber(c) {
    chamber = c; grid.querySelectorAll('.c').forEach((b) => b.classList.toggle('on', +b.dataset.i === c.i));
    $('#cName').textContent = `№${c.n} ${c.name.toUpperCase()} · δ ${c.beat} HZ`; $('#cNote').textContent = `${c.family}. ${c.note || ''}`;
    show(`№${c.n} ${c.name.toUpperCase()}`, `DELTA ${c.beat} HZ`);
  }
  BO.on('chamber', showChamber);

  /* ---------------- keyboard input ---------------- */
  /* Runs in the capture phase on window, so it sees every key before any focused control does.
     Whatever has focus (a slider, a select, a button, the skull, a photo key), the note keys play.
     Only a real text field keeps its keys. Arrows still nudge a focused slider or select. */
  const isText = (t) => !!t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(range|button|checkbox|radio|submit|reset|color|file|image)$/i.test(t.type)));
  const ownsArrows = (t) => !!t && t.getAttribute && ((t.tagName === 'INPUT' && t.type === 'range') || t.tagName === 'SELECT' || t.getAttribute('role') === 'slider');
  const NAV = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown']);
  const eat = (e) => { e.preventDefault(); e.stopPropagation(); };
  window.addEventListener('keydown', (e) => {
    const t = e.target, c = codeOf(e);
    if (isText(t)) return;
    // browser shortcuts pass through; Cmd swallows other keys' keyup on a Mac, so let go of typed notes now
    if (e.metaKey || e.ctrlKey || e.altKey) { if (e.metaKey) releaseTyped(); return; }
    if (c === 'Tab') { eat(e); if (!e.repeat) setDrawer(!strip.classList.contains('open')); return; }
    if (c === 'Escape') { if (strip.classList.contains('open')) { eat(e); setDrawer(false); } return; }
    if (gate.isConnected) return;
    if (NAV.has(e.key)) {
      if (ownsArrows(t)) return;
      eat(e);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') stepInst(e.key === 'ArrowRight' ? 1 : -1);
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') stepChamber(e.key === 'ArrowDown' ? 1 : -1);
      return;
    }
    if (c === 'Space') { eat(e); if (!e.repeat) BO.furnace.setHold(true); return; }
    if (c === 'Enter' || c === 'NumpadEnter') { eat(e); if (!e.repeat) BO.hammer(); return; }
    if (c === 'Backslash') { eat(e); if (!e.repeat) toggleRakta(); return; }
    if (c === 'Minus' || c === 'NumpadSubtract') { eat(e); if (!e.repeat) setOct(typOct - 1); return; }
    if (c === 'Equal' || c === 'NumpadAdd') { eat(e); if (!e.repeat) setOct(typOct + 1); return; }
    if (c === 'Digit9' || c === 'Digit0') { eat(e); if (!e.repeat) { setTouch(touchI + (c === 'Digit0' ? 1 : -1)); show('TOUCH ' + Math.round(vel() * 100), ''); } return; }
    if (!NOTE_KEY[c]) return;
    eat(e); // also stops select type-ahead and Firefox quick-find on ' and /
    if (e.repeat || held['kb:' + c]) return;
    strike(c, e.shiftKey);
  }, true);
  window.addEventListener('keyup', (e) => {
    const c = codeOf(e);
    if (c === 'Space') { BO.furnace.setHold(false); if (!isText(e.target)) e.preventDefault(); return; } // no button "click" on Space release
    if (e.key === 'Meta') releaseTyped();
    if (NOTE_KEY[c]) release('kb:' + c);
  }, true);
  function releaseTyped() { Object.keys(held).forEach((id) => { if (id.startsWith('kb:')) release(id); }); }
  window.addEventListener('blur', releaseAll);
  window.addEventListener('pagehide', releaseAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });

  /* ---------------- the skull is the furnace ---------------- */
  const photo = $('#photo'); let fdrag = null;
  skull.addEventListener('pointerdown', (e) => {
    if (!BO.ready) return; skull.setPointerCapture(e.pointerId); fdrag = { y: e.clientY, base: BO.furnace.base, moved: false };
    fdrag.timer = setTimeout(() => { if (fdrag && !fdrag.moved) BO.furnace.setHold(true); }, 170);
  });
  skull.addEventListener('pointermove', (e) => {
    if (!fdrag) return; const dy = fdrag.y - e.clientY;
    if (Math.abs(dy) > 4 && !fdrag.moved) { fdrag.moved = true; BO.furnace.setHold(false); }
    if (fdrag.moved) BO.furnace.setBase(clamp(fdrag.base + dy / 240, 0, 1));
  });
  const fup = () => { if (fdrag) clearTimeout(fdrag.timer); fdrag = null; BO.furnace.setHold(false); };
  skull.addEventListener('pointerup', fup); skull.addEventListener('pointercancel', fup);
  skull.addEventListener('dblclick', () => BO.furnace.setBase(0));
  skull.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { BO.furnace.setBase(BO.furnace.base + 0.05); e.preventDefault(); e.stopPropagation(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { BO.furnace.setBase(BO.furnace.base - 0.05); e.preventDefault(); e.stopPropagation(); }
  });
  let lastStage = 0, ironMsg = false;
  BO.on('stage', (s) => {
    $('#fStage').firstChild.textContent = BO.STAGES[s.stage].toUpperCase(); $('#fGod').textContent = BO.STAGE_GODS[s.stage];
    if (s.stage > lastStage) { if (s.stage === 4) { show('THE IRON IS FORGED', 'LOHASUR LIVES IN THE KILN', true); push = 1.8; } else show(BO.STAGE_GODS[s.stage].toUpperCase(), BO.STAGES[s.stage].toUpperCase(), true); }
    lastStage = s.stage;
  });

  /* ---------------- events -> light ---------------- */
  const drips = []; let glitch = 0, lastNote = null, lastNoteT = 0, lookT = 0;
  BO.on('note', (n) => {
    const ki = keyFromFreq(n.f);
    if (n.clone) { keyLit.set(ki, { life: 0.8, held: false, own: false }); drips.push({ e: Math.random() < 0.5 ? 0 : 1, y: 0, v: 40 + Math.random() * 60, len: 60 + Math.random() * 120, life: 1 }); return; }
    lastNote = n; lastNoteT = performance.now();
  });
  BO.on('hammer', () => { glitch = 1; push = 1.4; drips.length = 0; pulseHot('hammer'); show("LOHASUR'S HAMMER", 'FORGED INTO ONE', true); });

  /* ---------------- pointer: parallax and the skull's gaze ---------------- */
  let mx = 0, my = 0, mIn = false, parX = 0, parY = 0, lookX = 0, lookY = 0;
  photo.addEventListener('pointermove', (e) => { const r = photo.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width) * 2 - 1; my = ((e.clientY - r.top) / r.height) * 2 - 1; mIn = true; lookAt = [((e.clientX - r.left) / r.width) * IW, ((e.clientY - r.top) / r.height) * IH]; });
  photo.addEventListener('pointerleave', () => { mIn = false; });
  let lookAt = [CX, 900];

  /* ---------------- message system for the red screen ---------------- */
  let msgA = '', msgB = '', msgT = 0, msgHot = false;
  function show(a, b, hot) { msgA = a; msgB = b || ''; msgT = performance.now() + 2600; msgHot = !!hot; $('#hstat').textContent = (a + (b ? ' · ' + b : '')).slice(0, 80); }
  const glyphGrid = Array.from({ length: 4 * 22 }, () => OL[(Math.random() * OL.length) | 0]);
  const scrBuf = document.createElement('canvas'), scx = scrBuf.getContext('2d');
  function drawScreen(t, lvl, R, pxPerImg) {
    const W = Math.max(2, Math.round(SCREEN.w * pxPerImg)), H = Math.max(2, Math.round(SCREEN.h * pxPerImg));
    if (scrBuf.width !== W || scrBuf.height !== H) { scrBuf.width = W; scrBuf.height = H; }
    const c = scx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(10,0,2,.88)'; c.clearRect(0, 0, W, H); c.fillRect(0, 0, W, H);
    if (Math.random() < 0.3) glyphGrid[(Math.random() * glyphGrid.length) | 0] = OL[(Math.random() * OL.length) | 0];
    c.font = `600 ${H * 0.2}px 'Noto Sans Ol Chiki', sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'center';
    c.fillStyle = `rgba(255,30,40,${0.16 + lvl * 0.25})`;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 22; col++) c.fillText(glyphGrid[row * 22 + col], (col + 0.5) * W / 22, (row + 0.5) * H / 4);
    const now = performance.now(); let A, B;
    if (now < msgT) { A = msgA; B = msgB; }
    else if (lastNote && now - lastNoteT < 1500) { A = `${lastNote.name.toUpperCase()}  ${lastNote.f.toFixed(1)} HZ`; B = BO.INSTRUMENTS.find((i) => i.id === lastNote.inst).name.toUpperCase(); }
    else { A = BO.INSTRUMENTS.find((i) => i.id === S.inst).name.toUpperCase(); B = `№${chamber.n} ${chamber.name.toUpperCase()} · ${BO.SCALES[S.scale].name.toUpperCase()} · ${BO.STAGES[BO.furnace.stage].toUpperCase()} ${Math.round(R * 100)}%`; }
    c.textAlign = 'left'; c.shadowColor = '#ff1f2c'; c.shadowBlur = H * 0.08;
    c.fillStyle = msgHot && now < msgT ? '#ffd2a0' : '#ff3b44'; c.font = `${H * 0.4}px VT323, monospace`; fitText(c, A, W * 0.04, H * 0.38, W * 0.92);
    c.fillStyle = '#ff5a62'; c.font = `${H * 0.24}px VT323, monospace`;
    const bw = c.measureText(B).width;
    if (bw > W * 0.92) { const off = (t * 0.45 * W) % (bw + W * 0.3); c.save(); c.beginPath(); c.rect(W * 0.04, 0, W * 0.92, H); c.clip(); c.fillText(B, W * 0.04 - off, H * 0.76); c.fillText(B, W * 0.04 - off + bw + W * 0.3, H * 0.76); c.restore(); }
    else c.fillText(B, W * 0.04, H * 0.76);
    c.shadowBlur = 0; c.fillStyle = 'rgba(0,0,0,.35)'; const step = Math.max(2, Math.round(H / 40)); for (let y = 0; y < H; y += step) c.fillRect(0, y, W, 1);
  }
  function fitText(c, s, x, y, maxW) { const w = c.measureText(s).width; if (w > maxW) { c.save(); c.translate(x, y); c.scale(maxW / w, 1); c.fillText(s, 0, 0); c.restore(); } else c.fillText(s, x, y); }

  /* ---------------- frame ---------------- */
  const glc = $('#gl'), img = $('#img'), fx = $('#fx'), fc = fx.getContext('2d'), ov = $('#ov'), oc = ov.getContext('2d');
  let R3 = null;
  function startGL() { if (R3) return; R3 = window.AltarGL ? AltarGL.init(glc, img) : null; if (R3) photo.classList.add('gl'); }
  if (img.complete && img.naturalWidth) startGL(); else img.addEventListener('load', startGL);
  const fit = (cv, d) => { const r = cv.getBoundingClientRect(), W = Math.max(2, Math.round(r.width * d)), H = Math.max(2, Math.round(r.height * d)); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return [W, H]; };
  let iron = 0, last = performance.now(), prev = last, dark = 1;
  const ASH = Array.from({ length: 60 }, () => ({ x: Math.random() * IW, y: Math.random() * IH, v: 10 + Math.random() * 26, w: 0.3 + Math.random() * 0.8, p: Math.random() * 6, s: 2 + Math.random() * 3, a: 0.5 + Math.random() * 0.5 }));
  const NX = { tint: [0, 0, 0], mist: 0.25, ash: 0.2, idle: 0, cur: [0, 0, 0, 0.25, 0.2] };
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000), realDt = Math.min(0.25, (now - prev) / 1000); prev = now; last = now; const t = now / 1000;
    const F = BO.furnace.tick(realDt), R = F.R, lvl = BO.ready ? BO.level() : 0;
    // motion state
    const tx = mIn ? mx : Math.sin(t * 0.21) * 0.35, ty = mIn ? my : Math.sin(t * 0.17) * 0.25;
    parX += (-tx * 14 - parX) * Math.min(1, dt * 3); parY += (-ty * 9 - parY) * Math.min(1, dt * 3);
    if (!mIn && lookKey && now - lookT < 2500) lookAt = [lookKey.mx, lookKey.my];
    const ex = (EYES[0][0] + EYES[1][0]) / 2, ey = EYES[0][1];
    let lx = (lookAt[0] - ex) / 600, ly = (lookAt[1] - ey) / 500; const ll = Math.hypot(lx, ly); if (ll > 1) { lx /= ll; ly /= ll; }
    lookX += (lx - lookX) * Math.min(1, dt * 8); lookY += (ly - lookY) * Math.min(1, dt * 8);
    push = Math.max(0, push * Math.pow(0.12, dt) + (lvl > 0.55 ? (lvl - 0.55) * dt * 4 : 0));
    glitch *= Math.pow(0.05, dt);
    iron += ((F.stage === 4 ? 1 : 0) - iron) * Math.min(1, dt * 1.5);
    const beat = Math.sin(t * Math.PI * 2 * (chamber.beat || 1));
    const breath = 0.006 * (0.5 + 0.5 * Math.sin(t * 0.6)) + 0.0015 * beat + push * 0.004;
    // the night layer (night.js) sets NX.tint / mist / ash; the door keeps the altar dark until you enter
    dark += ((gate.isConnected ? 1 : 0) - dark) * Math.min(1, dt * (gate.isConnected ? 3 : 0.7));
    NX.cur.forEach((v, i) => { NX.cur[i] += ((i < 3 ? NX.tint[i] : i === 3 ? NX.mist : NX.ash) - v) * Math.min(1, dt * 0.6); });
    const lit = 1 - dark; if (lit !== frame.lit) { frame.lit = lit; ov.style.opacity = lit; svg.style.opacity = Math.max(lit, 0.001); }
    if (R3) R3.draw({ t, R, lvl, push, glitch, iron, breath, beat, par: [parX, parY], look: [lookX, lookY], dark, tint: NX.cur.slice(0, 3), mist: NX.cur[3], ash: NX.cur[4], idle: NX.idle });
    // overlay transform: image px -> screen, with parallax at a given depth
    const sc = 1 + breath;
    svg.querySelector('g').setAttribute('transform', `translate(${CX} ${CY}) scale(${sc}) translate(${-CX + parX * D_PANEL} ${-CY + parY * D_PANEL})`);
    const dpr = Math.min(1.5, devicePixelRatio || 1);
    const [W] = fit(fx, dpr); fit(ov, dpr); const k = W / IW;
    const at = (c, depth) => c.setTransform(k * sc, 0, 0, k * sc, k * (CX - CX * sc + parX * depth * sc), k * (CY - CY * sc + parY * depth * sc));
    // ---- glow layer (screen blend)
    const c = fc; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, fx.width, fx.height);
    if (!R3) { at(c, 0); const vg = c.createRadialGradient(CX, CY, 500, CX, CY, 1200); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(120,0,8,${0.2 + (0.5 + 0.5 * beat) * 0.14})`); c.fillStyle = vg; c.fillRect(0, 0, IW, IH); }
    at(c, D_SKULL);
    const kindle = dark > 0.02 ? dark * (0.55 + 0.45 * Math.sin(t * 0.9)) : 0; // at the door the eyes breathe in the dark
    EYES.forEach(([x0, y0]) => { const ox = x0 + lookX * 6, oy = y0 + lookY * 6, rr = 20 + lvl * 30 + R * 34 + push * 12 + kindle * 26;
      const g = c.createRadialGradient(ox, oy, 0, ox, oy, rr); g.addColorStop(0, `rgba(255,${iron > 0.5 ? 230 : 90},${iron > 0.5 ? 160 : 80},${0.55 + lvl * 0.45})`); g.addColorStop(0.4, `rgba(255,20,30,${0.35 + lvl * 0.4 + R * 0.3})`); g.addColorStop(1, 'rgba(255,0,20,0)'); c.fillStyle = g; c.beginPath(); c.arc(ox, oy, rr, 0, 7); c.fill(); });
    if (R > 0.4) { const m = c.createRadialGradient(950, 600, 0, 950, 600, 120 + R * 90); m.addColorStop(0, `rgba(255,170,60,${(R - 0.4) * 1.1})`); m.addColorStop(1, 'rgba(255,60,20,0)'); c.fillStyle = m; c.fillRect(700, 450, 500, 320); }
    c.lineCap = 'round';
    for (let i = drips.length - 1; i >= 0; i--) { const q = drips[i]; q.y = Math.min(q.len, q.y + q.v * dt); q.life -= dt * 0.35; if (q.life <= 0) { drips.splice(i, 1); continue; }
      const [x0, y0] = EYES[q.e]; c.strokeStyle = `rgba(255,20,30,${q.life})`; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0 + 14); c.lineTo(x0 + (q.e ? 3 : -3), y0 + 14 + q.y); c.stroke(); }
    if (drips.length > 24) drips.splice(0, drips.length - 24);
    // photo controls glow: rings, reeds, rose, crystals
    HOTS.forEach((h) => { h.pulse *= Math.pow(0.08, dt); const on = (h.key === 'rakta' && BO.rakta.on) || (h.key === 'drone' && S.drone); const a = Math.max(on ? 0.55 + 0.25 * Math.sin(t * 5) : 0, h.pulse); if (a < 0.02) return;
      at(c, h.d); const rr = h.key === 'drone' ? 260 : h.key === 'rose' ? 120 : 70; const g = c.createRadialGradient(h.at[0], h.at[1], 0, h.at[0], h.at[1], rr);
      g.addColorStop(0, h.key === 'drone' ? `rgba(214,170,80,${a * 0.45})` : `rgba(255,40,40,${a * 0.8})`); g.addColorStop(1, 'rgba(255,0,0,0)'); c.fillStyle = g; c.fillRect(h.at[0] - rr, h.at[1] - rr, rr * 2, rr * 2); });
    DRAGS.forEach((g) => { if (!g.glow) return; const v = +sliderEl(g.id).value / 100; if (v < 0.02) return; at(c, g.d); const gr = c.createRadialGradient(g.glow[0], g.glow[1], 0, g.glow[0], g.glow[1], 110); gr.addColorStop(0, `rgba(255,${g.id === 'deltaVol' ? 120 : 60},${g.id === 'deltaVol' ? 220 : 60},${v * 0.5 * (0.75 + 0.25 * beat) * (1 - dark)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(g.glow[0] - 110, g.glow[1] - 110, 220, 220); });
    at(c, 0.1);
    STARS.forEach(([x0, y0], i) => { const a = Math.max(0, Math.sin(t * (1.3 + i * 0.37) + i * 2)) * (0.5 + lvl * 0.8) * (1 - dark); if (a < 0.05) return; const s2 = 18 + a * 30;
      c.strokeStyle = `rgba(255,240,220,${a * 0.8})`; c.lineWidth = 2; c.beginPath(); c.moveTo(x0 - s2, y0); c.lineTo(x0 + s2, y0); c.moveTo(x0, y0 - s2); c.lineTo(x0, y0 + s2); c.stroke(); });
    // ash: grey flecks drifting down through the dark, as many as the night asks for (NX.ash)
    const nAsh = Math.round(NX.cur[4] * ASH.length);
    for (let i = 0; i < nAsh; i++) { const q = ASH[i]; q.y += q.v * dt; q.x += Math.sin(t * q.w + q.p) * 9 * dt; if (q.y > IH) { q.y = -10; q.x = Math.random() * IW; }
      const a = (0.18 + 0.22 * Math.sin(t * 1.7 + q.p)) * (1 - dark) * q.a; if (a < 0.02) continue; c.fillStyle = `rgba(210,200,190,${a})`; c.fillRect(q.x, q.y, q.s, q.s * 0.7); }
    at(c, D_PANEL);
    if (R > 0.25) for (let i = 0; i < R * 14; i++) { const x0 = 400 + ((i * 137 + Math.sin(t + i) * 40) % 1400), y0 = 1100 - ((t * 140 + i * 83) % 700); c.fillStyle = `rgba(255,${120 + (i * 13) % 100},40,${R * 0.8})`; c.fillRect(x0, y0, 4, 4); }
    // ---- normal layer: the red screen and wheel positions
    const o = oc; o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, ov.width, ov.height);
    drawScreen(t, lvl, R, k * sc);
    at(o, D_PANEL); o.drawImage(scrBuf, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
    DRAGS.forEach((g) => { if (g.glow) return; const r = g.shape[1], v = +sliderEl(g.id).value / 100, yy = r.y + r.height - 8 - v * (r.height - 16);
      o.fillStyle = 'rgba(255,40,50,.85)'; o.shadowColor = '#ff2a33'; o.shadowBlur = 8; o.fillRect(r.x + 6, yy - 2, r.width - 12, 4); o.shadowBlur = 0; });
    // keys
    KEYS.forEach((K, i) => {
      const L = keyLit.get(i); let cls = K.black ? 'b' : 'w';
      if (L) { if (L.held) cls += ' hit'; else { L.life -= dt * (L.own ? 4 : 2.2); if (L.life <= 0) keyLit.delete(i); else cls += L.own ? ' hit' : ' ghost'; } }
      if (K.poly.getAttribute('class') !== cls) K.poly.setAttribute('class', cls);
    });
    $('#fBar').style.width = (R * 100) + '%';
    skull.setAttribute('aria-valuenow', Math.round(R * 100));
  }

  /* ---------------- gate ---------------- */
  const gate = $('#gate');
  let entering = false;
  async function enter() {
    if (entering) return; entering = true;
    try { await BO.init(); } catch (e) { console.error(e); entering = false; gate.querySelector('p').textContent = 'AUDIO COULD NOT START: ' + e.message; return; }
    if (BO.omen) BO.omen();
    gate.classList.add('gone'); setTimeout(() => { gate.remove(); document.dispatchEvent(new Event('bo:entered')); }, 1700);
    show('BONE ORCHESTRA', 'THE OSSUARY IS OPEN', true); push = 1.2; glitch = 0.35;
  }
  gate.addEventListener('click', enter);
  gate.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter(); } });

  remap(); setInst(S.inst); showChamber(BO.CHAMBERS[S.chamber]);
  requestAnimationFrame(frame);

  /* ---------------- what night.js may touch ---------------- */
  // image coordinates -> page pixels, for notes laid over the photo
  function imgToPage(x, y) { const r = photo.getBoundingClientRect(), sc = Math.max(r.width / IW, r.height / IH), ox = (r.width - IW * sc) / 2, oy = (r.height - IH * sc) / 2; return [r.left + ox + x * sc, r.top + oy + y * sc]; }
  window.BOUI = {
    INSTS, SCALE_IDX, CH_IDX, NX, show, setInst, setDrawer, releaseAll, imgToPage, setTouch, setOct,
    get typOct() { return typOct; }, get touch() { return vel(); }, get entered() { return !gate.isConnected; },
    setScale(i) { BO.set('scale', i); scaleSel.value = i; remap(); },
    setRoot(r) { BO.set('root', r); rootSel.value = r; labelKeys(); },
    setDrone(on) { if (!!S.drone !== !!on) toggleDrone(); },
    setRakta(on) { if (!!BO.rakta.on !== !!on) toggleRakta(); },
    setParam, pulse: (k) => pulseHot(k), shake: () => { glitch = Math.max(glitch, 0.5); push = Math.max(push, 1.2); },
    preview,
    keyFor: (k) => keyMap[k], // photo key 0..48 -> {deg, oct}
    pressKey: (id, ki, vel) => { const m = keyMap[ki]; if (!m) return false; return press(id, m.deg, m.oct, false, ki, vel); },
    releaseId: (id) => release(id),
  };
  document.dispatchEvent(new Event('bo:ui'));
})();
