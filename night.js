/* BONE ORCHESTRA — the night. Black Dragon's companion: same care, its own world.
   Loaded after ui.js. Talks to the sound only through window.BO and to the photo through window.BOUI.
   Blocks: THE NIGHTS, THE NIGHT CARD, THE BONES (codex), THE ? LAYER.
   Names to confirm with ROKTOBIJASUR are listed in CONFIRM at the end; they never show on screen. */
(function () {
  'use strict';
  const U = window.BOUI, S = BO.state;
  if (!U) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const mk = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const store = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ==== THE NIGHTS (2026-12-13) ====
     Ten whole scenes. One press sets voice, mode, Sa, chamber, tanpura, furnace, ornaments, ensemble, possession,
     space, echo, delta, room, Raktabija and the colour of the dark on the photo. Press the lit one again to let it go.
     inst / scale / chamber are lists: the first one this build has wins (the test version carries fewer). */
  const NIGHTS = [
    { id: 'smelt', name: 'The Smelting', line: 'iron is born', inst: ['banam'], scale: [0], root: 136.1, ch: [0], drone: 1, furnace: 0.45,
      set: { ornament: 50, ensemble: 35, possession: 0, space: 50, echo: 20, deltaVol: 25, ambVol: 70 }, tint: [0.1, 0.035, 0], mist: 0.3, ash: 0.6,
      tell: 'The Asur were the first iron smelters of the Chotanagpur hills. The bellows go, the charcoal glows, Lohasur wakes in the kiln. Stoke the skull until the iron comes.' },
    { id: 'hudur', name: 'Hudur Durga', line: 'the buffalo king', inst: ['horn', 'banam'], scale: [4, 2], root: 120, ch: [10], drone: 1, furnace: 0.12,
      set: { ornament: 60, ensemble: 50, possession: 5, space: 70, echo: 30, deltaVol: 30, ambVol: 65 }, tint: [0.12, 0, 0.02], mist: 0.35, ash: 0.3,
      tell: 'Mahishasur, Hudur Durga to the Santal and the Asur: the buffalo king, a hero and an ancestor. The horn calls for him across the hills.' },
    { id: 'rakta', name: 'Raktabija', line: 'every drop a brother', inst: ['sitar'], scale: [2], root: 128, ch: [29], drone: 0, furnace: 0.2, rakta: 1,
      set: { ornament: 40, ensemble: 30, possession: 15, space: 75, echo: 35, deltaVol: 30, ambVol: 65 }, tint: [0.16, 0, 0.03], mist: 0.3, ash: 0.15,
      tell: 'Every drop of his blood that touches the ground becomes another of him. Tonight the drops win. Play, and his brothers answer. Strike Enter and the hammer makes them one.' },
    { id: 'horse', name: 'The Black Horse', line: 'Narak rides', inst: ['didge', 'tamak'], scale: [3, 0], root: 108, ch: [49, 40], drone: 1, furnace: 0.3,
      set: { ornament: 35, ensemble: 40, possession: 30, space: 70, echo: 45, deltaVol: 35, ambVol: 75 }, tint: [0.06, 0, 0.12], mist: 0.45, ash: 0.35,
      tell: 'The winged black horse and the horsemen of Narak, worshipped by fire. Hooves pass in the dark from one ear to the other.' },
    { id: 'purkha', name: 'Purkha', line: 'the old ones come', inst: ['choir'], scale: [1], root: 111, ch: [51], drone: 1, furnace: 0.08,
      set: { ornament: 30, ensemble: 55, possession: 0, space: 80, echo: 25, deltaVol: 30, ambVol: 55, droneVol: 32 }, tint: [0.05, 0.04, 0.03], mist: 0.55, ash: 0.2,
      tell: 'The ancestors are called by name: Pilchu Haram and Pilchu Budhi, the first man and woman, and the twelve Asur brothers. They sing low and slow.' },
    { id: 'sohrai', name: 'Sohrai', line: 'the cattle are thanked', inst: ['tiriyo'], scale: [5, 0], root: 144, ch: [35, 30], drone: 0, furnace: 0.1,
      set: { ornament: 70, ensemble: 45, possession: 0, space: 45, echo: 25, deltaVol: 20, ambVol: 100 }, tint: [0.08, 0.05, 0], mist: 0.2, ash: 0.1,
      tell: 'The harvest night when the cattle are honoured and the village sings until dawn. A bamboo flute over hand drums.' },
    { id: 'fire', name: 'The First Fire', line: 'before every name', inst: ['bone'], scale: [12, 0], root: 160, ch: [99], drone: 0, furnace: 0.25,
      set: { ornament: 45, ensemble: 30, possession: 0, space: 85, echo: 30, deltaVol: 25, ambVol: 95 }, tint: [0.09, 0.04, 0], mist: 0.3, ash: 0.4,
      tell: 'Older than any name: ochre hands on the cave wall, a flute cut from bird bone, and the first fire.' },
    { id: 'forest', name: 'Night Forest', line: 'the sal wakes', inst: ['mbira'], scale: [11], root: 136.1, ch: [85], drone: 0, furnace: 0,
      set: { ornament: 40, ensemble: 35, possession: 0, space: 55, echo: 40, deltaVol: 25, ambVol: 100 }, tint: [0, 0.06, 0.03], mist: 0.4, ash: 0,
      tell: 'The Chotanagpur plateau after dark: sal trees, fireflies, crickets, the river far off. Mbira notes fall like water.' },
    { id: 'ulgulan', name: 'Ulgulan', line: 'the great tumult', inst: ['tumdak', 'tamak'], scale: [9, 2], root: 152, ch: [66], drone: 1, furnace: 0.35,
      set: { ornament: 30, ensemble: 50, possession: 10, space: 40, echo: 20, deltaVol: 20, ambVol: 75 }, tint: [0.1, 0.06, 0], mist: 0.2, ash: 0.45,
      tell: "Birsa Munda's rising and the Hul of Sido and Kanhu: drums on the hills and a people standing up. Abua raj, our own rule." },
    { id: 'ossuary', name: 'Ossuary', line: 'where the bones sleep', inst: ['ektara', 'banam'], scale: [10], root: 108, ch: [90, 97], drone: 0, furnace: 0,
      set: { ornament: 35, ensemble: 20, possession: 0, space: 90, echo: 30, deltaVol: 40, ambVol: 80 }, tint: [0.03, 0.03, 0.06], mist: 0.6, ash: 0.1,
      tell: 'The deepest room of the cave, where the dead are laid. One string, low, and water dripping in the dark.' },
  ];
  // NTRIM (2026-12-13): each Night's level in dB so a Night with its voice playing sits near -18.5 LUFS, Black Dragon's level.
  // Measured at OUT_TRIM .4 with an 8-note phrase: smelt -15.4, hudur -15.1, rakta -15, horse -13.9, purkha -14.4,
  // sohrai -19.4, fire -14.4, forest -20.8, ulgulan -17.4, ossuary -16.7.
  // Second pass at OUT_TRIM .27: plain -22, smelt -19.8, hudur -17.6, rakta -18.9, horse -18.6, purkha -18.4, sohrai -18.8,
  // fire -19, forest -19.5, ulgulan -19.4, ossuary -16.5. Peaks now sit 5 to 9 dB under the limiter.
  const NTRIM = { plain: 3.5, smelt: 1.5, hudur: -1.1, rakta: 0.2, horse: -1.3, purkha: -0.8, sohrai: 4.5, fire: -0.3, forest: 6.6, ulgulan: 3.1, ossuary: -0.5 };
  const first = (list, have) => list.find((x) => have.includes(x));
  const instIds = U.INSTS.map((x) => x.id);
  let litNight = null;
  // the plain altar, as it was at load, for letting a night go
  const PLAIN = { id: 'plain', inst: S.inst, scale: S.scale, root: S.root, ch: S.chamber, drone: 0, furnace: 0,
    set: { ornament: 50, ensemble: 35, possession: 0, space: 55, echo: 22, deltaVol: 25, ambVol: 65 }, tint: [0, 0, 0], mist: 0.25, ash: 0.2 };
  function applyScene(n) {
    U.releaseAll();
    const inst = Array.isArray(n.inst) ? first(n.inst, instIds) || instIds[0] : n.inst;
    const scale = Array.isArray(n.scale) ? first(n.scale, U.SCALE_IDX) : n.scale;
    const ch = Array.isArray(n.ch) ? first(n.ch, U.CH_IDX) : n.ch;
    U.setInst(inst); if (scale != null) U.setScale(scale); U.setRoot(n.root);
    if (ch != null) BO.setChamber(ch);
    U.setDrone(!!n.drone); U.setRakta(!!n.rakta);
    if (BO.ready) BO.furnace.setBase(n.furnace || 0);
    Object.keys(n.set).forEach((k) => U.setParam(k, n.set[k]));
    if (n.set.droneVol == null) U.setParam('droneVol', 50);
    U.NX.tint = n.tint; U.NX.mist = n.mist; U.NX.ash = n.ash;
    if (BO.setLevel) BO.setLevel(NTRIM[n.id] || 0);
  }
  function setNight(i, quiet) {
    if (i === litNight || i == null) { // the lit night again: let it go
      litNight = null; applyScene(PLAIN); paintNights(); store.set('bone-night', -1);
      if (!quiet) U.show('THE ALTAR', 'NO NIGHT HOLDS IT'); return;
    }
    const n = NIGHTS[i]; litNight = i; applyScene(n); paintNights(); store.set('bone-night', i);
    if (!quiet) { U.show(n.name.toUpperCase(), n.line.toUpperCase(), true); U.shake(); }
  }
  window.BONIGHT = { NIGHTS, set: setNight, get lit() { return litNight; } };

  /* ==== THE LOOK OF EVERYTHING night.js adds ==== */
  mk('style', null, `
  .nrow{padding:10px 16px 12px}
  .ngrid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
  @media (max-width:900px){.ngrid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  .nt{background:none;border:1px solid var(--line);padding:7px 9px 6px;text-align:left;cursor:pointer;color:var(--text);min-width:0}
  .nt b{display:block;font-family:var(--goth);font-weight:600;font-size:17px;line-height:1.05;color:#efe2cb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nt i{display:block;font-style:normal;font-family:var(--vfd);font-size:15px;color:var(--red);opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nt:hover{border-color:var(--line2)}
  .nt.on{border-color:var(--red);background:var(--redd);box-shadow:0 0 14px rgba(255,30,40,.4)}
  .nt.on b{color:#fff}
  .ntell{font-size:14px;color:var(--dim);font-style:italic;margin:8px 0 0;max-width:80ch;min-height:1.4em}
  .hb{font-family:var(--vfd);font-size:17px;letter-spacing:.06em;color:var(--dim);border:1px solid var(--line2);padding:0 8px;line-height:22px;cursor:pointer;white-space:nowrap}
  .hb:hover{color:var(--text);border-color:var(--gold)}
  .hb.on{color:#fff;border-color:var(--red);background:var(--redd)}
  .handle .hbs{display:flex;gap:8px;align-items:center}
  /* the night card, shown once the door opens */
  .ncard{position:fixed;inset:0;z-index:20;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,.35),rgba(0,0,0,.78));opacity:0;transition:opacity .9s ease;pointer-events:none}
  .ncard.show{opacity:1;pointer-events:auto}
  .ncard .in{width:min(760px,94vw);max-height:88vh;overflow:auto;background:rgba(8,3,4,.94);border:1px solid var(--line2);box-shadow:0 0 60px rgba(120,0,10,.45);padding:22px 22px 18px}
  .ncard h2{margin:0;text-align:center;font-family:var(--goth);font-weight:800;font-size:clamp(30px,4.2vw,44px);color:#f1e6d2;text-shadow:0 0 18px rgba(255,30,40,.45)}
  .ncard .sub{margin:4px 0 16px;text-align:center;font-family:var(--vfd);font-size:19px;letter-spacing:.12em;color:var(--red)}
  .ncard .ngrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
  .ncard .nt{padding:9px 11px 8px}
  .ncard .nt b{font-size:21px}
  .ncard .nt.last{border-color:#6e5426}
  .ncard .foot{display:flex;justify-content:center;gap:10px;margin-top:14px}
  .ncard .foot button{background:none;border:1px solid var(--line2);color:var(--text);padding:7px 16px;cursor:pointer;font-family:var(--serif);font-size:15px;letter-spacing:.06em}
  .ncard .foot button:hover{border-color:var(--gold)}
  .ncard .hint{text-align:center;color:var(--dim);font-size:12px;letter-spacing:.18em;margin-top:10px;text-transform:uppercase}
  /* the bones: the codex */
  .codex{position:fixed;inset:0;z-index:30;display:none;background:rgba(0,0,0,.6)}
  .codex.show{display:block}
  .codex .pg{position:absolute;right:0;top:0;bottom:0;width:min(720px,100vw);overflow:auto;background:rgba(7,3,4,.97);border-left:1px solid var(--line2);padding:20px 26px 40px}
  .codex h2{margin:0 0 2px;font-family:var(--goth);font-weight:800;font-size:38px;color:#f1e6d2}
  .codex .x{position:sticky;top:0;float:right;background:rgba(7,3,4,.97);border:1px solid var(--line2);color:var(--text);padding:3px 12px;cursor:pointer;font-family:var(--serif)}
  .codex h3{margin:22px 0 6px;font-family:var(--goth);font-weight:600;font-size:23px;color:#efe2cb;border-bottom:1px solid var(--line);padding-bottom:3px}
  .codex p{margin:6px 0;line-height:1.55;color:var(--text);font-size:15px}
  .codex p b{color:var(--red);font-weight:500}
  .codex p i{color:var(--dim)}
  .codex .lead{color:var(--dim);font-style:italic}
  .codex .rooms{color:var(--dim);font-size:13px;line-height:1.5}
  /* the ? layer */
  .qlay{position:fixed;inset:0;z-index:25;background:rgba(0,0,0,.5);cursor:pointer}
  .qn{position:fixed;z-index:2;max-width:250px;background:rgba(10,4,5,.95);border:1px solid #6e3a24;box-shadow:0 0 18px rgba(140,10,10,.35);padding:8px 11px 9px;color:var(--text);font-size:13.5px;line-height:1.45;pointer-events:none}
  .qn b{display:block;font-family:var(--goth);font-weight:600;font-size:17px;color:#f1e6d2;margin-bottom:2px}
  .qn:before{content:'';position:absolute;left:var(--ax,50%);top:var(--ay,50%);width:7px;height:7px;margin:-4px;border-radius:50%;background:var(--red);box-shadow:0 0 8px var(--red);display:var(--dot,none)}
  .qline{position:fixed;height:1px;background:rgba(255,60,60,.55);transform-origin:0 50%;pointer-events:none}
  .qdot{position:fixed;width:10px;height:10px;border-radius:50%;background:var(--red);box-shadow:0 0 10px var(--red);pointer-events:none}
  .qhead{position:fixed;left:50%;transform:translateX(-50%);max-width:min(520px,92vw);text-align:center;background:rgba(10,4,5,.96);border:1px solid var(--line2);padding:10px 16px;color:var(--text);font-size:15px;line-height:1.5;pointer-events:none}
  .qhead small{display:block;color:var(--dim);font-size:12px;letter-spacing:.14em;margin-top:4px;text-transform:uppercase}
  @media (max-width:760px){.qn{max-width:190px;font-size:12.5px}.qn b{font-size:15px}}
  `, document.head);

  /* ---- the Nights row at the top of the drawer ---- */
  const inner = $('#strip .inner');
  const nrow = mk('div', 'row', '<div class="nrow cell grow" id="nightRow"><span class="k">Nights · one press sets the whole altar, press again to let it go</span><div class="ngrid" id="ngrid"></div><div class="ntell" id="ntell"></div></div>');
  inner.insertBefore(nrow, inner.firstElementChild);
  const ngrid = $('#ngrid'), ntell = $('#ntell');
  const nightBtn = (n, i, parent) => { const b = mk('button', 'nt', `<b>${n.name}</b><i>${n.line}</i>`, parent); b.type = 'button'; b.dataset.i = i; b.title = n.tell; return b; };
  NIGHTS.forEach((n, i) => { const b = nightBtn(n, i, ngrid); b.onclick = () => setNight(i); });
  function paintNights() {
    document.querySelectorAll('.nt[data-i]').forEach((b) => b.classList.toggle('on', +b.dataset.i === litNight));
    ntell.textContent = litNight == null ? 'No night holds the altar. Choose one, or play it as it is.' : NIGHTS[litNight].tell;
  }
  paintNights();

  /* ---- buttons on the drawer handle: ? and the bones ---- */
  const handle = $('#handle'), fs = $('#fsBtn');
  const hbs = mk('span', 'hbs'); handle.insertBefore(hbs, fs); hbs.appendChild(fs);
  const qBtn = mk('span', 'hb', '?'); qBtn.setAttribute('role', 'button'); qBtn.setAttribute('aria-label', 'What is everything'); hbs.insertBefore(qBtn, fs);
  const cBtn = mk('span', 'hb', 'THE BONES'); cBtn.setAttribute('role', 'button'); cBtn.setAttribute('aria-label', 'The codex'); hbs.insertBefore(cBtn, fs);
  fs.classList.add('hb');
  [qBtn, cBtn].forEach((b) => b.addEventListener('click', (e) => e.stopPropagation()));
  qBtn.addEventListener('click', () => toggleQ());
  cBtn.addEventListener('click', () => openCodex(true));

  /* ==== THE NIGHT CARD (2026-12-13) ====
     After the door opens: choose your night, or just the altar. The last choice is lit. A share link skips it. */
  const card = mk('div', 'ncard', `<div class="in" role="dialog" aria-label="Choose your night"><h2>Choose your night</h2><div class="sub">THE OSSUARY IS OPEN</div>
    <div class="ngrid"></div><div class="foot"><button type="button" data-x="altar">just the altar</button><button type="button" data-x="bones">read the bones</button></div>
    <div class="hint">or just start typing · A S D F G H J K L</div></div>`, document.body);
  const cgrid = $('.ngrid', card), lastN = store.get('bone-night', null);
  NIGHTS.forEach((n, i) => { const b = nightBtn(n, i, cgrid); if (i === lastN) b.classList.add('last'); b.onclick = () => { closeCard(); setNight(i); }; });
  $('[data-x=altar]', card).onclick = () => { closeCard(); U.show('THE ALTAR', 'PLAY'); };
  $('[data-x=bones]', card).onclick = () => { closeCard(); openCodex(true); };
  card.addEventListener('click', (e) => { if (e.target === card) closeCard(); });
  let cardOpen = false;
  function openCard() { cardOpen = true; card.classList.add('show'); }
  function closeCard() { if (!cardOpen) return; cardOpen = false; card.classList.remove('show'); }
  document.addEventListener('bo:entered', () => { if (litNight == null && BO.setLevel) BO.setLevel(NTRIM.plain); });
  document.addEventListener('bo:entered', () => { if (!location.hash.startsWith('#b=')) setTimeout(openCard, 400); });
  // a note struck while the card is up means: just play
  BO.on('note', (n) => { if (cardOpen && !n.clone) closeCard(); });

  /* ==== THE BONES (codex, 2026-12-13) ====
     One plain line for every voice, mode, chamber family and figure. Short and blunt: what it is, where it comes from. */
  const VINFO = {
    banam: 'The Santal fiddle: one string, bowed, its body carved from a single piece of wood.',
    sitar: 'Long neck, moving frets, and strings underneath that ring on their own. The buzz comes from the bridge, the jawari.',
    ektara: 'One string on a gourd, plucked by the Baul singers of Bengal.',
    kora: 'Twenty-one strings on a calabash, played by the griots of West Africa.',
    tiriyo: 'The Santal bamboo flute, played by herders and at the dances.',
    bansuri: 'The bamboo flute of India. Six holes, breath and bamboo.',
    bone: 'A flute cut from bird bone. The oldest instruments ever found are flutes like this, about 40,000 years old.',
    suling: 'A ring flute of bamboo from Java and Bali, soft and airy.',
    gamelan: 'Bronze keys of Java and Bali, tuned in pairs a little apart, so every note shimmers.',
    mbira: 'Metal tongues on a wooden board inside a gourd. In Zimbabwe it calls the ancestors.',
    morsing: 'The jaw harp of South India. Your mouth is the filter.',
    tamak: 'The Santal kettle drum: a big bowl with a hide head, beaten with sticks. The thunder of the village.',
    tumdak: 'The Santal hand drum, two-headed, the drum of every dance.',
    tabla: 'The pair of hand drums of North India. The small one is tuned, the big one bends.',
    didge: 'A tree trunk hollowed by termites, played with buzzing lips and circular breath. From northern Australia.',
    choir: 'The old ones singing, low and wordless, on the open vowels.',
    horn: "A buffalo horn blown like a trumpet. Mahisha's call.",
  };
  const MINFO = {
    Bhairav: 'A dawn raga: flat second and flat sixth around a bright third. Grave and devotional.',
    Malkauns: 'A midnight raga of five notes, with no second and no fifth. Deep and heavy.',
    Todi: 'A morning raga, tense and close: flat second, flat third, raised fourth.',
    Marwa: 'A sunset raga with no fifth. The flat second pulls toward Sa and never settles.',
    Bhairavi: 'All the flat notes. Sung last, at the end of a night of music.',
    Yaman: 'The evening raga, with a raised fourth. Bright and open.',
    Pelog: 'Seven uneven steps from the gamelan of Java and Bali.',
    Slendro: 'Five nearly equal steps from Java, neither major nor minor.',
    Hirajoshi: 'A Japanese five-note mode, dark and hollow.',
    Hijaz: 'The Arab and Persian mode with the wide step after a flat second.',
    Anchihoye: 'An Ethiopian five-note mode with two half steps. Heavy and strange.',
    Nyamaropa: 'The old mbira tuning of Zimbabwe: seven steps of nearly equal size.',
    'Jiahu Bone': 'The notes of the Jiahu flutes of China, cut from crane wing bones about 9,000 years ago.',
  };
  const FIGURES = [
    ['Lohasur', 'The iron god of the Asur. He lives in the fired kiln.'],
    ['Koelasur', 'The charcoal god. No iron without him.'],
    ['Agyasur', 'The fire god of the furnace mouth.'],
    ['The twelve brothers', 'The twelve Asur brothers, the first smelters.'],
    ['Hudur Durga', 'Mahishasur, the buffalo king. To the Santal and the Asur he is a hero and an ancestor, and his fall is remembered at Dasain.'],
    ['Raktabija', 'The asur whose every drop of blood becomes another of him.'],
    ['The black horse', 'The winged black horse of Narak, ridden by the malevolent horsemen and worshipped by fire.'],
    ['Marang Buru', 'The great mountain, highest of the Santal bongas.'],
    ['Jaher Era', 'The lady of the sacred grove.'],
    ['Moreko-Turuiko', 'The five-six brothers, bongas of the grove.'],
    ['Pilchu Haram and Pilchu Budhi', 'The first man and the first woman.'],
    ['The bongas', 'The spirits of hill, grove, house and village, honoured at the Jaher Than and the Manjhi Than.'],
    ['Birsa Munda', 'Led the Ulgulan, the great tumult, in 1899 and 1900. Dharti Aba, father of the earth.'],
    ['Sido and Kanhu', 'The Murmu brothers who led the Santal Hul of 1855.'],
  ];
  const POWERS = [
    ["Agyasur's furnace", 'The skull. Drag it up to stoke, hold it (or Space) to pump the bellows. Five stages: Ore, Charcoal, Bellows, Fire, Iron. When the iron comes, the horn and the anvils answer.'],
    ['Raktabija', 'The big ring, or \\. Every note you play breeds clones of itself across the room. Fertility sets how many.'],
    ["Lohasur's Hammer", 'The small ring, or Enter. One strike, and every clone is gone.'],
    ['Tanpura', 'The reeds. Four plucked strings on Sa and Pa, and two bowed earth strings under them.'],
    ['Possession', 'The left wheel. The notes bend off pitch and burn.'],
    ['Echo', 'The right wheel. The notes come back from the cave wall.'],
    ['Chamber send', 'The left crystal. How much of the room the voices take.'],
    ['Delta waves', 'The right crystal. A slow beat between the ears, in the delta band of deep sleep, set by each chamber.'],
  ];
  const codex = mk('div', 'codex', '<div class="pg" role="dialog" aria-label="The bones"><button class="x" type="button">close</button><div class="body"></div></div>', document.body);
  const cbody = $('.body', codex);
  function buildCodex() {
    const h = [];
    h.push('<h2>The Bones</h2><p class="lead">What everything on the altar is, and where it comes from.</p>');
    h.push('<h3>About Bone Orchestra</h3>');
    h.push('<p><b>What it is.</b> An instrument of the night, played on a photograph: a horned skull altar, skeletal hands and a keyboard. Ancient Eastern and African instruments, in Eastern modes tuned in true ratios. It plays in the browser. Use headphones.</p>');
    h.push('<p><b>New to this?</b> Choose a night and play the keys. Nothing else is needed.</p>');
    h.push('<p><b>The keys.</b> Tap the keys in the photo, or type. The home row A S D F G H J K L ; \' climbs the mode from Sa. The top row Q to ] starts an octave up, the bottom row Z to / an octave down. Every key is a note of the mode, so nothing sounds wrong. - and = move the octave, 9 and 0 soften or harden your touch, Shift slides from the last note.</p>');
    h.push('<p><b>Made with</b> ⛧ROKTOBIJASUR⛧. From the Asur side: the iron smelters of the Chotanagpur hills, the Sarna grove, Hudur Durga as a hero. Every sound is made live in your browser. Nothing is recorded, nothing is sent anywhere.</p>');
    h.push('<h3>The Nights</h3><p class="lead">Each sets the whole altar. Press the lit one again to let it go.</p>');
    NIGHTS.forEach((n) => h.push(`<p><b>${n.name}</b> <i>· ${n.line}.</i> ${n.tell}</p>`));
    h.push('<h3>The voices</h3>');
    U.INSTS.forEach((v) => h.push(`<p><b>${v.name}</b> <i>· ${v.origin}.</i> ${VINFO[v.id] || ''}</p>`));
    h.push('<h3>The modes</h3><p class="lead">Every mode is tuned in true ratios, not piano tuning. Sa is the root you choose.</p>');
    U.SCALE_IDX.forEach((i) => { const m = BO.SCALES[i]; h.push(`<p><b>${m.name}</b> <i>· ${m.region}.</i> ${MINFO[m.name] || ''}</p>`); });
    h.push(`<h3>The chambers</h3><p class="lead">${U.CH_IDX.length} rooms in ten families. Each has its own sounds, its own reverb and its own slow delta beat.</p>`);
    BO.FAMILIES.forEach((F, fi) => { const mine = U.CH_IDX.filter((i) => Math.floor(i / 10) === fi); if (!mine.length) return;
      h.push(`<p><b style="color:${F.color}">${F.name}</b>. ${F.note}</p><p class="rooms">${mine.map((i) => BO.CHAMBERS[i].name).join(' · ')}</p>`); });
    h.push('<h3>The figures</h3>');
    FIGURES.forEach(([n, l]) => h.push(`<p><b>${n}</b>. ${l}</p>`));
    h.push('<h3>The powers</h3>');
    POWERS.forEach(([n, l]) => h.push(`<p><b>${n}</b>. ${l}</p>`));
    h.push('<h3>Volume</h3><p>Night sounds are best heard quiet. Keep it at the level of a low voice, and take the headphones off if your ears ring.</p>');
    cbody.innerHTML = h.join('');
  }
  function openCodex(on) { if (on) { buildCodex(); codex.classList.add('show'); cBtn.classList.add('on'); $('.pg', codex).scrollTop = 0; } else { codex.classList.remove('show'); cBtn.classList.remove('on'); } }
  $('.x', codex).onclick = () => openCodex(false);
  codex.addEventListener('click', (e) => { if (e.target === codex) openCodex(false); });

  /* ==== THE ? LAYER (2026-12-13) ====
     A plain note over every part you can see, for someone who knows nothing about music.
     [where, title, text]: where is a point on the photo [x, y] (image pixels) or a selector. Only visible parts get a note,
     and notes are pushed apart so none covers another. Any tap closes. */
  const NOTES = [
    [[1090, 990], 'The keys', 'Tap them, or type on your computer keyboard. Every key is a note of the mode, so nothing sounds wrong. The letters show which key types which note.'],
    [[920, 843], 'Voices', 'Each round button under the screen is an instrument. Pick one, then play.'],
    [[950, 250], 'The skull is the furnace', 'Drag it up to stoke the fire. Hold it, or Space, to pump the bellows. Five stages, ore to iron.'],
    [[1022, 764], 'The red screen', 'What is sounding: the note, its pitch, the voice, the chamber.'],
    [[258, 955], 'Possession and Echo', 'Drag the two wheels up or down. Possession bends the notes and burns them. Echo throws them back.'],
    [[450, 410], 'Chamber send', 'Drag the left crystal: how much of the room the voices take.'],
    [[1265, 490], 'Delta waves', 'Drag the right crystal: a slow beat under everything, the pulse of deep sleep.'],
    [[1345, 600], 'Raktabija', 'Tap the big ring and every note breeds more of itself.'],
    [[655, 712], "Lohasur's Hammer", 'Tap the small ring, or Enter, and the clones are gone.'],
    [[1840, 520], 'The reeds', 'Tap them for the tanpura: strings that hum Sa under everything.'],
    [[410, 125], 'The rose', 'Tap it to walk to the next chamber. Each is a different place in the dark.'],
    ['#handle', 'Altar controls', 'Nights, voices, modes, sliders and the hundred chambers. Tab opens and closes it. THE BONES says what everything is.'],
    ['#nightRow', 'Nights', 'Each one sets the whole altar for a night: voice, mode, chamber, fire. Press it again to let it go.'],
    ['#kstrip', 'Strike the keys', 'Your computer keyboard, drawn out. Each square shows its letter and the note it plays. They light while they sound.'],
    ['#vgrid', 'Voices', 'Click a name to choose it and hear it.'],
    ['.sliders', 'Sliders', 'How much of each thing: the room, the echo, the ornaments a player adds, a second player, the drone.'],
    ['#grid', 'Chambers', 'A hundred rooms in ten families. Each has its own sounds and its own echo.'],
  ];
  // candidate offsets for a note, nearest first (sideways costs a little more than up or down)
  const CANDS = []; for (let dy = -900; dy <= 900; dy += 12) for (let dx = -480; dx <= 480; dx += 24) CANDS.push([dx, dy]);
  CANDS.sort((a, b) => Math.abs(a[0]) * 1.15 + Math.abs(a[1]) - (Math.abs(b[0]) * 1.15 + Math.abs(b[1])));
  let qOn = null;
  function toggleQ(force) {
    const on = force != null ? force : !qOn;
    if (qOn) { qOn.remove(); qOn = null; qBtn.classList.remove('on'); }
    if (!on) return;
    qBtn.classList.add('on');
    const lay = mk('div', 'qlay', null, document.body); qOn = lay;
    const W = innerWidth, H = innerHeight, placed = [];
    const head = mk('div', 'qhead', '<b style="font-family:var(--goth);font-weight:600;color:#f1e6d2;font-size:18px">Bone Orchestra</b> is an instrument of the night. Put on headphones, choose a night, and play the keys in the photo or on your keyboard.<small>tap anywhere to close</small>', lay);
    head.style.top = '10px'; { const r = head.getBoundingClientRect(); placed.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6]); }
    const hit = (a) => placed.some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
    NOTES.forEach(([where, title, text]) => {
      let ax, ay;
      if (Array.isArray(where)) { [ax, ay] = U.imgToPage(where[0], where[1]); const pr = $('#photo').getBoundingClientRect(); if (ay < pr.top || ay > pr.bottom || ay > H - 34 && $('#strip').classList.contains('open')) return;
        if ($('#strip').classList.contains('open') && ay > $('#strip').getBoundingClientRect().top) return; }
      else { const e = $(where); if (!e || !e.offsetParent) return; const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > H) return; ax = r.left + Math.min(r.width / 2, 160); ay = Math.max(0, r.top) + Math.min(r.height, H - Math.max(0, r.top)) / 2; }
      const n = mk('div', 'qn', `<b>${title}</b>${text}`, lay); const w = n.offsetWidth, h = n.offsetHeight;
      let best = null;
      for (const [dx, dy] of CANDS) { const x = Math.max(6, Math.min(W - w - 6, ax - w / 2 + dx)), y = Math.max(6, Math.min(H - h - 6, ay - h / 2 + dy)), box = [x - 4, y - 4, x + w + 4, y + h + 4];
        if (!hit(box)) { best = [x, y]; break; } }
      if (!best) { n.remove(); return; }
      n.style.left = best[0] + 'px'; n.style.top = best[1] + 'px'; placed.push([best[0] - 4, best[1] - 4, best[0] + w + 4, best[1] + h + 4]);
      const inside = ax >= best[0] && ax <= best[0] + w && ay >= best[1] && ay <= best[1] + h;
      if (Array.isArray(where) && !inside) { // a dot on the part and a thin line to its note
        const cx = Math.max(best[0], Math.min(best[0] + w, ax)), cy = Math.max(best[1], Math.min(best[1] + h, ay)), len = Math.hypot(ax - cx, ay - cy);
        const ln = mk('div', 'qline', '', lay); ln.style.cssText = `left:${cx}px;top:${cy}px;width:${len}px;transform:rotate(${Math.atan2(ay - cy, ax - cx)}rad)`;
        const m = mk('div', 'qdot', '', lay); m.style.left = ax - 5 + 'px'; m.style.top = ay - 5 + 'px'; }
    });
    lay.addEventListener('click', () => toggleQ(false));
  }
  addEventListener('resize', () => { if (qOn) toggleQ(true); });
  // Escape closes the layers first (capture, before the drawer's own Escape)
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape') return;
    if (qOn || codex.classList.contains('show') || cardOpen) { e.preventDefault(); e.stopImmediatePropagation(); toggleQ(false); openCodex(false); closeCard(); }
  }, true);

  /* ==== THE KEYS' HAND (2026-12-13) ====
     The standard controls Bone Synth lacked: attack, release, tone, fine tune, hold (a sustain pedal), silence (panic).
     Attack and release are the engine's (S.attack, S.release; .5 release = each voice's own ending). Fine tune moves Sa in cents.
     ` toggles hold, Backspace silences every note. */
  const HOLD = { on: false, list: [] };
  const off0 = BO.noteOff;
  BO.noteOff = function (h) { if (HOLD.on && h && !h.clone && !h.off) { HOLD.list.push(h); return; } off0(h); };
  function setHold(on) { HOLD.on = on; holdBtn.classList.toggle('on', on); if (!on) { const l = HOLD.list; HOLD.list = []; l.forEach(off0); } U.show(on ? 'HOLD' : 'HOLD LIFTED', on ? 'NOTES RING UNTIL YOU LIFT IT' : ''); }
  function panic() { HOLD.list = []; if (HOLD.on) { HOLD.on = false; holdBtn.classList.remove('on'); } U.releaseAll(); if (BO.panic) BO.panic(); U.show('SILENCE', 'EVERY NOTE STOPPED'); }
  let baseRoot = S.root, cents = 0;
  const tuned = () => +(baseRoot * Math.pow(2, cents / 1200)).toFixed(3);
  const rootSel = $('#root');
  rootSel.addEventListener('change', () => { baseRoot = +rootSel.value; if (cents) BO.set('root', tuned()); }); // after ui.js's own onchange
  const setRoot0 = U.setRoot; U.setRoot = (r) => { baseRoot = r; setRoot0(cents ? tuned() : r); rootSel.value = r; };
  const hand = mk('div', 'row', `<div class="cell grow"><span class="k">The keys' hand</span><div class="hand">
    <div class="sl"><label for="attack">Attack</label><output>0</output><input id="attack" type="range" min="0" max="100" value="0"></div>
    <div class="sl"><label for="release">Release</label><output>50</output><input id="release" type="range" min="0" max="100" value="50"></div>
    <div class="sl"><label for="tone">Tone</label><output>100</output><input id="tone" type="range" min="0" max="100" value="100"></div>
    <div class="sl"><label for="fine">Fine tune</label><output>0</output><input id="fine" type="range" min="-50" max="50" value="0"></div>
    <div class="hbtns"><button class="tog" id="holdB" type="button">Hold <kbd>\`</kbd></button><button class="tog" id="panicB" type="button">Silence <kbd>⌫</kbd></button><button class="tog" id="midiB" type="button">MIDI</button></div>
  </div></div>`);
  inner.insertBefore(hand, $('.sliders', inner).closest('.row'));
  const holdBtn = $('#holdB', hand);
  holdBtn.onclick = () => setHold(!HOLD.on); $('#panicB', hand).onclick = panic;
  const HAND = { attack: (v) => BO.set('attack', v / 100), release: (v) => BO.set('release', v / 100), tone: (v) => BO.set('tone', v / 100),
    fine: (v) => { cents = v; BO.set('root', tuned()); U.setRoot.call(null, baseRoot); } };
  hand.querySelectorAll('.sl input').forEach((inp) => inp.addEventListener('input', () => {
    inp.previousElementSibling.textContent = inp.id === 'fine' ? (inp.value > 0 ? '+' : '') + inp.value + '¢' : inp.value; HAND[inp.id](+inp.value);
    U.show(inp.id.toUpperCase(), inp.id === 'fine' ? inp.previousElementSibling.textContent : inp.value + (inp.id === 'release' && +inp.value === 50 ? ' · AS MADE' : ''));
  }));
  addEventListener('keydown', (e) => {
    const t = e.target; if (t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !/^(range|button|checkbox)$/i.test(t.type)))) return;
    if (e.metaKey || e.ctrlKey || e.altKey || !U.entered) return;
    if (e.code === 'Backquote') { e.preventDefault(); if (!e.repeat) setHold(!HOLD.on); }
    if (e.code === 'Backspace') { e.preventDefault(); if (!e.repeat) panic(); }
  });

  /* ---- MIDI in: asks only when MIDI is pressed. Notes land on the photo's keys (MIDI 60 = Sa, middle),
     velocity is the touch, CC64 is hold, CC120/123 silence. ---- */
  const midiB = $('#midiB', hand);
  if (!navigator.requestMIDIAccess) midiB.style.display = 'none';
  let midi = null;
  midiB.onclick = async () => {
    if (midi) { U.show('MIDI', [...midi.inputs.values()].map((i) => i.name).join(' · ') || 'NO KEYBOARD FOUND'); return; }
    try { midi = await navigator.requestMIDIAccess(); } catch (e) { U.show('MIDI', 'NOT ALLOWED'); return; }
    const hook = () => { midi.inputs.forEach((inp) => { inp.onmidimessage = onMidi; }); const n = [...midi.inputs.values()].map((i) => i.name); midiB.classList.toggle('on', n.length > 0); U.show('MIDI', n.join(' · ') || 'NO KEYBOARD FOUND'); };
    midi.onstatechange = hook; hook();
  };
  function onMidi(ev) {
    const [st, a, b] = ev.data, c = st & 0xf0;
    if (c === 0x90 && b > 0) { const ki = Math.max(0, Math.min(48, a - 60 + 24)); U.pressKey('midi' + a, ki, 0.2 + (b / 127) * 0.8); }
    else if (c === 0x80 || (c === 0x90 && b === 0)) U.releaseId('midi' + a);
    else if (c === 0xb0 && a === 64) { const on = b >= 64; if (on !== HOLD.on) setHold(on); }
    else if (c === 0xb0 && (a === 120 || a === 123)) panic();
  }

  /* ==== THE NIGHT TIMER (2026-12-13, after Black Dragon's) ====
     10, 20, 30 or 60 minutes. The sound rises over 40 s and sinks away over the last 90 s, then the altar falls silent.
     Its own gain (BO._A.out) sits after the limiter, so volume and recordings are untouched. */
  const TOPT = [0, 10, 20, 30, 60], FIN = 40, FOUT = 90;
  let tI = 0, tEnd = 0, tTick = null;
  const sess = mk('div', 'row', `<div class="cell grow"><span class="k">Keep the night</span><div class="sess">
    <button class="tog" id="timerB" type="button">timer · off</button>
    <button class="tog" id="recB" type="button">record wav</button>
    <span class="slots"><button class="tog slot" data-s="0" type="button">I</button><button class="tog slot" data-s="1" type="button">II</button><button class="tog slot" data-s="2" type="button">III</button></span>
    <button class="tog" id="saveB" type="button">save file</button><button class="tog" id="openB" type="button">open file</button><button class="tog" id="linkB" type="button">copy link</button>
    <input type="file" id="fileIn" accept=".bone,application/json" hidden>
  </div><div class="ntell" id="sessNote">Slots: tap to keep the altar as it is, tap again to bring it back, hold to keep it over.</div></div>`);
  inner.insertBefore(sess, $('.sliders', inner).closest('.row'));
  const timerB = $('#timerB', sess), mm = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  timerB.onclick = () => {
    const A = BO._A; tI = (tI + 1) % TOPT.length; clearInterval(tTick);
    if (!A.out) { tI = 0; return; }
    const g = A.out.gain, t0 = A.ctx.currentTime; g.cancelScheduledValues(t0); g.setValueAtTime(g.value, t0);
    if (!TOPT[tI]) { g.linearRampToValueAtTime(1, t0 + 1.5); timerB.textContent = 'timer · off'; timerB.classList.remove('on'); U.show('TIMER', 'OFF'); return; }
    const len = TOPT[tI] * 60; tEnd = t0 + len;
    g.linearRampToValueAtTime(0, t0 + 1.2); g.linearRampToValueAtTime(1, t0 + 1.2 + FIN); g.setValueAtTime(1, tEnd - FOUT); g.linearRampToValueAtTime(0, tEnd);
    timerB.classList.add('on'); U.show('TIMER · ' + TOPT[tI] + ' MINUTES', 'THE SOUND RISES SLOWLY AND SINKS AWAY AT THE END');
    tTick = setInterval(() => { const left = tEnd - A.ctx.currentTime; timerB.innerHTML = `timer · <b>${mm(Math.max(0, left))}</b>`;
      if (left <= 0) { clearInterval(tTick); tI = 0; panic(); setTimeout(() => { g.cancelScheduledValues(A.ctx.currentTime); g.setValueAtTime(1, A.ctx.currentTime + 0.5); }, 1500);
        timerB.textContent = 'timer · off'; timerB.classList.remove('on'); U.show('THE NIGHT IS OVER', 'PLAY A KEY TO BEGIN AGAIN'); } }, 500);
  };

  /* ==== RECORDING (2026-12-13) ====
     A 24-bit stereo WAV taken after the limiter, before the timer. No length limit. Named for the night or chamber,
     the mode and Sa: bone-orchestra-ossuary-anchihoye-108Hz-2026-12-13-2140.wav */
  const recB = $('#recB', sess);
  let rec = null;
  const slug = (x) => String(x).toLowerCase().normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
  function stamp() { const d = new Date(), p2 = (n) => String(n).padStart(2, '0');
    const where = litNight != null ? NIGHTS[litNight].name : BO.CHAMBERS[S.chamber].name;
    return `${slug(where)}-${slug(BO.SCALES[S.scale].name)}-${+S.root.toFixed(2)}Hz-${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}`; }
  async function recStart() {
    const A = BO._A; if (!A.ctx) return;
    if (!A.recMod) { const src = `class R extends AudioWorkletProcessor{constructor(){super();this.on=true;this.port.onmessage=e=>{if(e.data==='stop')this.on=false}}process(i){const c=i[0];if(c&&c.length){this.port.postMessage([c[0].slice(0),(c[1]||c[0]).slice(0)])}return this.on}}registerProcessor('bo-rec',R);`;
      await A.ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'application/javascript' }))); A.recMod = true; }
    const node = new AudioWorkletNode(A.ctx, 'bo-rec', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit' });
    const L = [], R = []; let n = 0; node.port.onmessage = (e) => { L.push(e.data[0]); R.push(e.data[1]); n += e.data[0].length; };
    A.lim.connect(node); rec = { node, L, R, get n() { return n; }, t0: performance.now() };
    recB.classList.add('on'); recB.textContent = 'stop and save'; U.show('RECORDING', 'THE NIGHT IS BEING KEPT');
  }
  function recStop() {
    const A = BO._A, r = rec; rec = null; if (!r) return;
    try { A.lim.disconnect(r.node); } catch (e) {} r.node.port.postMessage('stop');
    recB.classList.remove('on'); recB.textContent = 'record wav';
    const blob = wav24(r.L, r.R, A.ctx.sampleRate); download(blob, `bone-orchestra-${stamp()}.wav`);
    U.show('SAVED', mm((performance.now() - r.t0) / 1000) + ' OF THE NIGHT');
  }
  recB.onclick = () => (rec ? recStop() : recStart());
  setInterval(() => { if (rec) recB.innerHTML = `stop and save · <b>${mm((performance.now() - rec.t0) / 1000)}</b>`; }, 500);
  function wav24(L, R, sr) {
    const n = L.reduce((a, b) => a + b.length, 0), buf = new ArrayBuffer(44 + n * 6), v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 6, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 6, true); v.setUint16(32, 6, true); v.setUint16(34, 24, true); w(36, 'data'); v.setUint32(40, n * 6, true);
    let o = 44; for (let b = 0; b < L.length; b++) { const l = L[b], r = R[b]; for (let i = 0; i < l.length; i++) for (const x of [l[i], r[i]]) {
      let s = Math.max(-1, Math.min(1, x)) * 8388607 | 0; v.setUint8(o, s & 255); v.setUint8(o + 1, (s >> 8) & 255); v.setUint8(o + 2, (s >> 16) & 255); o += 3; } }
    return new Blob([buf], { type: 'audio/wav' });
  }
  function download(blob, name) { const a = mk('a', null, null, document.body); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }

  /* ==== KEEPING THE ALTAR (2026-12-13) ====
     One shape for slots, files and links. Loading checks every value and clamps it; unknown voices, modes or
     chambers fall back to what this build has. Nothing is sent anywhere: the link carries it all. */
  const SLIDERS = () => [...document.querySelectorAll('#strip .sl input')];
  function snapshot() {
    const sl = {}; SLIDERS().forEach((i) => (sl[i.id] = +i.value));
    return { bone: 1, night: litNight, inst: S.inst, scale: S.scale, root: baseRoot, drone: !!S.drone, rakta: !!BO.rakta.on, chamber: S.chamber,
      furnace: +BO.furnace.base.toFixed(3), oct: U.typOct, touch: U.touch, sl, tint: U.NX.tint, mist: U.NX.mist, ash: U.NX.ash };
  }
  function applySnap(d) {
    if (!d || d.bone !== 1) throw new Error('not a Bone Orchestra altar');
    const num = (x, a, b, def) => (typeof x === 'number' && isFinite(x) ? Math.max(a, Math.min(b, x)) : def);
    U.releaseAll();
    U.setInst(instIds.includes(d.inst) ? d.inst : instIds[0]);
    U.setScale(U.SCALE_IDX.includes(d.scale) ? d.scale : U.SCALE_IDX[0]);
    U.setRoot(BO.ROOTS.includes(d.root) ? d.root : BO.ROOTS[4]);
    BO.setChamber(U.CH_IDX.includes(d.chamber) ? d.chamber : U.CH_IDX[0]);
    U.setDrone(!!d.drone); U.setRakta(!!d.rakta);
    BO.furnace.setBase(num(d.furnace, 0, 1, 0));
    if (d.sl) SLIDERS().forEach((i) => { if (d.sl[i.id] != null) { i.value = num(d.sl[i.id], +i.min, +i.max, +i.value); i.dispatchEvent(new Event('input')); } });
    U.setOct(num(d.oct, -1, 2, 0));
    if (Array.isArray(d.tint) && d.tint.length === 3) U.NX.tint = d.tint.map((x) => num(x, 0, 0.3, 0));
    U.NX.mist = num(d.mist, 0, 1, 0.25); U.NX.ash = num(d.ash, 0, 1, 0.2);
    litNight = Number.isInteger(d.night) && NIGHTS[d.night] ? d.night : null; paintNights();
    if (BO.setLevel) BO.setLevel(NTRIM[litNight != null ? NIGHTS[litNight].id : 'plain'] || 0);
  }
  const slots = store.get('bone-slots', [null, null, null]);
  const paintSlots = () => sess.querySelectorAll('.slot').forEach((b) => b.classList.toggle('full', !!slots[+b.dataset.s]));
  sess.querySelectorAll('.slot').forEach((b) => {
    const i = +b.dataset.s, nm = ['I', 'II', 'III'][i]; let hold = null, long = false;
    const keep = () => { slots[i] = snapshot(); store.set('bone-slots', slots); paintSlots(); U.show('KEPT IN ' + nm, 'TAP IT TO BRING THIS BACK'); };
    b.addEventListener('pointerdown', () => { long = false; hold = setTimeout(() => { long = true; keep(); }, 650); });
    b.addEventListener('pointerup', () => clearTimeout(hold)); b.addEventListener('pointerleave', () => clearTimeout(hold));
    b.addEventListener('click', () => { if (long) return; if (!slots[i]) keep(); else { try { applySnap(slots[i]); U.show('SLOT ' + nm, 'THE ALTAR RETURNS'); } catch (e) { U.show('SLOT ' + nm, 'COULD NOT OPEN'); } } });
  });
  paintSlots();
  $('#saveB', sess).onclick = () => { download(new Blob([JSON.stringify(snapshot(), null, 1)], { type: 'application/json' }), `bone-orchestra-${stamp()}.bone`); U.show('SAVED', 'A .BONE FILE'); };
  const fileIn = $('#fileIn', sess); $('#openB', sess).onclick = () => fileIn.click();
  fileIn.onchange = async () => { const f = fileIn.files[0]; fileIn.value = ''; if (!f) return;
    try { applySnap(JSON.parse(await f.text())); U.show('OPENED', f.name.toUpperCase()); } catch (e) { $('#sessNote').textContent = 'That file is not a Bone Orchestra altar. Choose a .bone file saved from this instrument.'; } };
  const b64u = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function linkOf(d) { const j = new TextEncoder().encode(JSON.stringify(d));
    if (window.CompressionStream) { const z = new Uint8Array(await new Response(new Blob([j]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); return 'z' + b64u(z); }
    return 'j' + b64u(j); }
  async function fromLink(s) { const k = s[0], b = unb64u(s.slice(1));
    if (k === 'z') return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
    return JSON.parse(new TextDecoder().decode(b)); }
  $('#linkB', sess).onclick = async () => { const url = location.href.split('#')[0] + '#b=' + (await linkOf(snapshot()));
    try { await navigator.clipboard.writeText(url); U.show('LINK COPIED', 'IT OPENS THIS ALTAR AS IT IS NOW'); } catch (e) { history.replaceState(null, '', url); U.show('LINK IN THE ADDRESS BAR', 'COPY IT FROM THERE'); } };
  if (location.hash.startsWith('#b=')) {
    const h = location.hash.slice(3);
    fromLink(h).then((d) => { const go = () => { try { applySnap(d); U.show('THE ALTAR', 'OPENED FROM A LINK'); } catch (e) { U.show('THE LINK', 'COULD NOT OPEN'); } };
      if (BO.ready) go(); else document.addEventListener('bo:entered', go, { once: true }); }).catch(() => {});
  }
  window.BONIGHT.snapshot = snapshot; window.BONIGHT.applySnap = applySnap; window.BONIGHT.linkOf = linkOf; window.BONIGHT.fromLink = fromLink; window.BONIGHT.wav24 = wav24;

  /* ==== THE ALTAR SLEEPS (2026-12-13) ====
     After four minutes untouched, the drawer handle and the key letters fade and the photo sinks a little deeper,
     like Black Dragon's sleep. Any touch or key wakes it. */
  let lastTouch = performance.now();
  const wake = () => { lastTouch = performance.now(); if (document.body.classList.contains('asleep')) document.body.classList.remove('asleep'); };
  ['pointerdown', 'pointermove', 'keydown', 'wheel'].forEach((ev) => addEventListener(ev, wake, { passive: true, capture: true }));
  setInterval(() => { const idle = performance.now() - lastTouch > 240000 && U.entered && !$('#strip').classList.contains('open') && !qOn && !codex.classList.contains('show');
    document.body.classList.toggle('asleep', idle); U.NX.idle = idle ? 1 : 0; }, 2000);
  mk('style', null, `
  .hand{display:grid;grid-template-columns:repeat(4,minmax(120px,1fr)) auto;gap:0;align-items:center}
  .hand .sl{border-right:1px solid var(--line)}
  .hbtns{display:flex;gap:8px;padding:0 0 0 16px;flex-wrap:wrap}
  .hbtns kbd,.sess kbd{font-family:var(--vfd);font-size:14px;color:var(--red);margin-left:4px}
  .sess{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .sess b{font-family:var(--vfd);font-weight:400;font-size:18px;color:#fff}
  .slots{display:inline-flex;gap:4px}.slot{min-width:42px;font-family:var(--goth)!important}
  .slot.full{border-color:#6e5426;color:var(--gold)}
  @media (max-width:760px){.hand{grid-template-columns:repeat(2,minmax(0,1fr))}.hbtns{grid-column:1/-1;padding:8px 16px}}
  body.asleep .handle,body.asleep #keys .lbl,body.asleep #keys .dot{opacity:0;transition:opacity 3s ease}
  .handle,#keys .lbl,#keys .dot{transition:opacity .6s ease}
  `, document.head);

  /* Names that must be confirmed with ROKTOBIJASUR before they are final (never shown):
     the Night names and tellings above; Kilatakuli, Tatki Tonbo, Savarni, Morongyala Khanghili, the "Medhasu…" chant,
     worship vs mourning of Hudur Durga, Dhemna/Dhemni, the furnace stage order, the twelve brothers as smelters,
     the black horse of Narak. */
  window.BONIGHT.CONFIRM = ['NIGHTS', 'Kilatakuli', 'Tatki Tonbo', 'Savarni', 'Morongyala Khanghili', 'Medhasu chant', 'Hudur Durga worship or mourning', 'Dhemna/Dhemni', 'furnace stage order', 'twelve brothers', 'black horse of Narak'];
})();
