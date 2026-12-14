/* =====================================================================
   BONE ORCHESTRA — sound engine
   Everything audible lives here. The UI only talks to window.BO, so new
   interfaces can be dropped on top without touching the sound.

   API
     await BO.init()                      start audio (needs a user gesture)
     BO.noteOn(deg, oct, vel, {inst})     -> handle      BO.noteOff(handle)
     BO.glide(handle, deg, oct)           meend / slide a string voice
     BO.set(key, value)                   possession | space | echo | vol |
                                          voiceVol | droneVol | ambVol |
                                          deltaVol | root | scale | inst |
                                          ornament | ensemble | drone (bool)
     BO.setChamber(i)                     0..99
     BO.furnace.setBase(0..1) / setHold(bool) / tick(dt) -> {R, stage}
     BO.rakta.on = true|false             Raktabija blood-clone mode
     BO.hammer()                          Lohasur's Hammer clears the clones
     BO.on(event, fn)                     'note' 'hammer' 'stage' 'chamber'
     BO.level()                           0..1 output level
   ===================================================================== */
(function () {
  'use strict';
  const BO = (window.BO = {});
  const PHI = (1 + Math.sqrt(5)) / 2;
  const c2r = (c) => Math.pow(2, c / 1200);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  /* ---------------- scales (true ratios, not piano tuning) ---------------- */
  BO.SCALES = [
    { name: 'Bhairav', region: 'India · dawn', r: [1, 16 / 15, 5 / 4, 4 / 3, 3 / 2, 8 / 5, 15 / 8] },
    { name: 'Malkauns', region: 'India · midnight', r: [1, 6 / 5, 4 / 3, 8 / 5, 9 / 5] },
    { name: 'Todi', region: 'India · morning', r: [1, 16 / 15, 6 / 5, 45 / 32, 3 / 2, 8 / 5, 15 / 8] },
    { name: 'Marwa', region: 'India · sunset', r: [1, 16 / 15, 5 / 4, 45 / 32, 27 / 16, 15 / 8] },
    { name: 'Bhairavi', region: 'India · any hour', r: [1, 16 / 15, 6 / 5, 4 / 3, 3 / 2, 8 / 5, 9 / 5] },
    { name: 'Yaman', region: 'India · evening', r: [1, 9 / 8, 5 / 4, 45 / 32, 3 / 2, 27 / 16, 15 / 8] },
    { name: 'Pelog', region: 'Java · Bali', r: [0, 120, 270, 540, 670, 785, 950].map(c2r), names: ['ji', 'ro', 'lu', 'pat', 'mo', 'nem', 'pi'] },
    { name: 'Slendro', region: 'Java', r: [0, 231, 474, 717, 955].map(c2r), names: ['ji', 'ro', 'lu', 'mo', 'nem'] },
    { name: 'Hirajoshi', region: 'Japan', r: [1, 9 / 8, 6 / 5, 3 / 2, 8 / 5] },
    { name: 'Hijaz', region: 'Arabia · Persia', r: [1, 16 / 15, 5 / 4, 4 / 3, 3 / 2, 8 / 5, 16 / 9] },
    { name: 'Anchihoye', region: 'Ethiopia', r: [1, 16 / 15, 4 / 3, 45 / 32, 8 / 5] },
    { name: 'Nyamaropa', region: 'Zimbabwe · mbira', r: [0, 170, 340, 520, 690, 860, 1040].map(c2r) },
    { name: 'Jiahu Bone', region: 'China · 7000 BC', r: [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3] },
  ];
  BO.ROOTS = [108, 111, 120, 128, 136.1, 144, 152, 160, 172.06, 194.18];
  const SARGAM = ['Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni'];
  BO.degName = (deg) => {
    const s = BO.SCALES[S.scale], L = s.r.length, d = ((deg % L) + L) % L;
    if (s.names) return s.names[d];
    if (L === 7) return SARGAM[d];
    return ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][d];
  };

  /* ---------------- instruments ---------------- */
  BO.INSTRUMENTS = [
    { id: 'banam', name: 'Banam', origin: 'Santal · bowed one-string', kind: 'string', color: '#ff1f3d' },
    { id: 'sitar', name: 'Sitar', origin: 'India', kind: 'string', color: '#ffb21f' },
    { id: 'ektara', name: 'Ektara', origin: 'Bengal · Baul', kind: 'string', color: '#ff7a1f' },
    { id: 'kora', name: 'Kora', origin: 'West Africa', kind: 'string', color: '#ffd84a' },
    { id: 'tiriyo', name: 'Tiriyo', origin: 'Santal · bamboo flute', kind: 'wind', color: '#39ff6a' },
    { id: 'bansuri', name: 'Bansuri', origin: 'India', kind: 'wind', color: '#7dff9a' },
    { id: 'bone', name: 'Bone Flute', origin: '40,000 BC', kind: 'wind', color: '#f4ecd0' },
    { id: 'suling', name: 'Suling', origin: 'Indonesia', kind: 'wind', color: '#7dffc8' },
    { id: 'gamelan', name: 'Gamelan', origin: 'Java · Bali', kind: 'metal', color: '#29f0ff' },
    { id: 'mbira', name: 'Mbira', origin: 'Zimbabwe', kind: 'metal', color: '#4aa8ff' },
    { id: 'morsing', name: 'Morsing', origin: 'South India', kind: 'metal', color: '#c9ff29' },
    { id: 'tamak', name: 'Tamak', origin: 'Santal · kettle drum', kind: 'drum', color: '#ff4f4f' },
    { id: 'tumdak', name: 'Tumdak', origin: 'Santal · hand drum', kind: 'drum', color: '#ff8a4f' },
    { id: 'tabla', name: 'Tabla', origin: 'India', kind: 'drum', color: '#ff4fd8' },
    { id: 'didge', name: 'Didgeridoo', origin: 'Earth throat', kind: 'drone', color: '#b06cff' },
    { id: 'choir', name: 'Ancestor Choir', origin: 'Purkha · the old ones', kind: 'voice', color: '#ff2f6a' },
    { id: 'horn', name: 'Buffalo Horn', origin: "Mahisha's call", kind: 'horn', color: '#ffe9c2' },
  ];

  const S = (BO.state = {
    root: 136.1, scale: 0, inst: 'banam', possession: 0, space: 0.55, echo: 0.22, ornament: 0.5, ensemble: 0.35,
    vol: 0.8, voiceVol: 0.85, droneVol: 0.5, ambVol: 0.65, deltaVol: 0.25, drone: false, chamber: 0,
    attack: 0, release: 0.5, tone: 1, // the keys' hand: attack 0..1 (up to 1.5 s), release .5 = as made, tone 1 = open
  });
  const A = {};
  BO._A = A;

  /* ---------------- events ---------------- */
  const listeners = {};
  BO.on = (ev, fn) => (listeners[ev] = listeners[ev] || []).push(fn);
  const emit = (ev, d) => (listeners[ev] || []).forEach((f) => { try { f(d); } catch (e) { console.error(e); } });

  /* ---------------- AudioWorklets ----------------
     ks:  plucked string. Two polarizations (slow beating), a stiffness allpass
          (sharp upper partials, the metal-string shimmer), one-sided jawari buzz,
          input injection for sympathetic strings and breath resonators.
     bow: bowed string. McIntyre-Woodhouse stick-slip friction, after STK's Bowed. */
  const WORKLET = `
  class KS extends AudioWorkletProcessor{
    static get parameterDescriptors(){return[{name:'freq',defaultValue:220,minValue:8,maxValue:6000,automationRate:'k-rate'},{name:'cents',defaultValue:0,minValue:-4800,maxValue:4800,automationRate:'k-rate'}]}
    constructor(o){super();const p=(o&&o.processorOptions)||{};
      this.N=8192;this.b1=new Float32Array(this.N);this.b2=new Float32Array(this.N);this.w=0;
      this.decay=p.decay||.996;this.bright=p.bright||.5;this.buzz=p.buzz||0;this.th=p.th||.05;
      this.det=Math.pow(2,(p.det||0)/1200);this.pm=p.pm||0;this.ap=p.ap||0;
      this.keep=!!p.keep;this.inGain=p.inGain||0;
      this.l1=0;this.l2=0;this.x1=0;this.y1=0;this.x2=0;this.y2=0;this.D=0;
      this.exc=null;this.ei=0;this.env=0;this.n=0;this.dead=false;this.dcx=0;this.dcy=0;
      this.port.onmessage=e=>{const d=e.data;if(d.pluck)this.pluck(d.pluck);if(d.decay!==undefined)this.decay=d.decay;if(d.buzz!==undefined)this.buzz=d.buzz;if(d.kill)this.dead=true;};
    }
    pluck(o){const len=Math.max(2,Math.round(sampleRate/o.freq));const amp=o.amp==null?.8:o.amp;const pos=o.pos||.13;const tone=o.tone==null?.6:o.tone;
      const tmp=new Float32Array(len);let lp=0;for(let i=0;i<len;i++){lp+=((Math.random()*2-1)-lp)*(.08+tone*.92);tmp[i]=lp}
      const d=Math.max(1,Math.round(len*pos));const ex=new Float32Array(len);
      for(let i=0;i<len;i++)ex[i]=(tmp[i]-(i>=d?tmp[i-d]:0))*amp;
      if(this.exc&&this.ei<this.exc.length){for(let i=0;i<len&&this.ei+i<this.exc.length;i++)ex[i]+=this.exc[this.ei+i]}
      this.exc=ex;this.ei=0;this.n=0;}
    process(inputs,outputs,params){
      if(this.dead)return false;
      const out=outputs[0][0],inp=inputs[0]&&inputs[0][0],len=out.length;
      const f=params.freq[0]*Math.pow(2,params.cents[0]/1200),b=this.bright,a=this.ap;
      let Dt=sampleRate/f-(1-b)/b-(a>0?(1+a)/(1-a):0);if(Dt<2)Dt=2;if(Dt>this.N-4)Dt=this.N-4;
      if(this.D===0)this.D=Dt;
      const N=this.N,dec=this.decay,bz=this.buzz,th=this.th,ig=this.inGain,B1=this.b1,B2=this.b2,pm=this.pm,det=this.det,dD=(Dt-this.D)/len;
      let l1=this.l1,l2=this.l2,x1=this.x1,y1=this.y1,x2=this.x2,y2=this.y2,w=this.w,env=this.env,dcx=this.dcx,dcy=this.dcy,D=this.D;
      for(let i=0;i<len;i++){
        D+=dD;
        let di=Math.floor(D),fr=D-di,i1=(w-di+N)%N,i2=(i1-1+N)%N;
        const ya=B1[i1]+(B1[i2]-B1[i1])*fr;
        l1+=(ya-l1)*b;let s=l1*dec;
        if(a>0){const q=-a*s+x1+a*y1;x1=s;y1=q;s=q}
        if(bz>0&&s>th)s=th+(s-th)*(1-bz);
        let e=0;if(this.exc&&this.ei<this.exc.length)e=this.exc[this.ei++];
        const ii=inp?inp[i]*ig:0;
        B1[w]=s+e*(1-pm)+ii;
        let y=ya;
        if(pm>0){
          const D2=D/det;di=Math.floor(D2);fr=D2-di;i1=(w-di+N)%N;i2=(i1-1+N)%N;
          const yb=B2[i1]+(B2[i2]-B2[i1])*fr;
          l2+=(yb-l2)*b;let s2=l2*dec;
          if(a>0){const q=-a*s2+x2+a*y2;x2=s2;y2=q;s2=q}
          if(bz>0&&s2>th)s2=th+(s2-th)*(1-bz);
          B2[w]=s2+e*pm+ii*.5;y+=yb;
        }
        w=(w+1)%N;
        const yy=y-dcx+.995*dcy;dcx=y;dcy=yy;out[i]=yy;
        env+=(Math.abs(y)-env)*.001;
      }
      this.l1=l1;this.l2=l2;this.x1=x1;this.y1=y1;this.x2=x2;this.y2=y2;this.w=w;this.env=env;this.dcx=dcx;this.dcy=dcy;this.D=D;this.n+=len;
      if(!this.keep&&this.n>sampleRate*.3&&env<.00004)return false;
      return true;
    }
  }
  registerProcessor('ks',KS);
  class BOW extends AudioWorkletProcessor{
    static get parameterDescriptors(){return[
      {name:'freq',defaultValue:220,minValue:16,maxValue:4000,automationRate:'k-rate'},
      {name:'cents',defaultValue:0,minValue:-4800,maxValue:4800,automationRate:'k-rate'},
      {name:'vel',defaultValue:0,minValue:0,maxValue:1,automationRate:'k-rate'},
      {name:'press',defaultValue:.5,minValue:0,maxValue:1,automationRate:'k-rate'}]}
    constructor(o){super();const p=(o&&o.processorOptions)||{};
      this.N=4096;this.nk=new Float32Array(this.N);this.br=new Float32Array(this.N);this.w=0;
      this.beta=p.beta||.127;this.pole=.75-.2*22050/sampleRate;this.comp=this.pole/(1-this.pole)+(p.comp||0);
      this.sf=0;this.v=0;this.pr=.5;this.D=0;this.dead=false;this.dcx=0;this.dcy=0;
      this.port.onmessage=e=>{if(e.data.kill)this.dead=true};}
    process(inputs,outputs,params){
      if(this.dead)return false;
      const out=outputs[0][0],N=this.N,NK=this.nk,BR=this.br,len=out.length;
      const f=params.freq[0]*Math.pow(2,params.cents[0]/1200);
      let Dt=sampleRate/f-this.comp;if(Dt<4)Dt=4;if(Dt>N-4)Dt=N-4;if(this.D===0)this.D=Dt;
      const vt=params.vel[0],pt=params.press[0],dD=(Dt-this.D)/len,beta=this.beta,pole=this.pole,g0=.95*(1-pole);
      let D=this.D,w=this.w,sf=this.sf,v=this.v,pr=this.pr,dcx=this.dcx,dcy=this.dcy;
      for(let i=0;i<len;i++){
        D+=dD;v+=(vt-v)*.004;pr+=(pt-pr)*.004;
        const db=D*beta,dn=D-db;
        let k=w-db,j=Math.floor(k),fr=k-j,a0=((j%N)+N)%N,a1=(a0+1)%N;
        const brOut=BR[a0]+(BR[a1]-BR[a0])*fr;
        k=w-dn;j=Math.floor(k);fr=k-j;a0=((j%N)+N)%N;a1=(a0+1)%N;
        const nkOut=NK[a0]+(NK[a1]-NK[a0])*fr;
        sf=g0*brOut+pole*sf;
        const bR=-sf,nR=-nkOut,dV=v-(bR+nR);
        let x=Math.abs(dV*(5-4*pr))+.75;x*=x;let r=1/(x*x);if(r>1)r=1;
        const nv=v>1e-5?dV*r:0;
        NK[w]=bR+nv;BR[w]=nR+nv;w=(w+1)%N;
        const yy=brOut-dcx+.995*dcy;dcx=brOut;dcy=yy;out[i]=yy;
      }
      this.D=D;this.w=w;this.sf=sf;this.v=v;this.pr=pr;this.dcx=dcx;this.dcy=dcy;
      return true;
    }
  }
  registerProcessor('bow',BOW);`;

  /* ---------------- node helpers ---------------- */
  const now = () => A.ctx.currentTime;
  const gn = (v = 1) => { const g = A.ctx.createGain(); g.gain.value = v; return g; };
  const osc = (type, f) => { const o = A.ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const filt = (type, f, Q = 1) => { const b = A.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b; };
  const panr = (p) => { const s = A.ctx.createStereoPanner(); s.pan.value = clamp(p, -1, 1); return s; };
  const noiseSrc = (kind) => { const s = A.ctx.createBufferSource(); s.buffer = A.nb[kind]; s.loop = true; s.start(now(), Math.random() * 7); return s; };
  const at = (p, v, tc = 0.05) => p.setTargetAtTime(v, now(), tc);
  const later = (ms, fn) => setTimeout(fn, ms);
  const safeStop = (nodes, t) => nodes.forEach((n) => { try { n.stop(t); } catch (e) {} });

  function mkNoise(kind) {
    const sr = A.ctx.sampleRate, len = sr * 8, b = A.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w * 0.5;
      else if (kind === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    }
    return b;
  }
  // smoothed sample-and-hold random, used to make water babble
  function mkSH(rate) {
    const sr = A.ctx.sampleRate, len = sr * 10, b = A.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    const step = Math.floor(sr / rate); let cur = 0, tgt = 0;
    for (let i = 0; i < len; i++) { if (i % step === 0) tgt = Math.random() * 2 - 1; cur += (tgt - cur) * 0.004; d[i] = cur; }
    return b;
  }
  // Room impulse: pre-delay, early reflections off the walls, then a diffuse tail
  // whose lows ring longest and highs die first (stone eats the top end).
  // Caves, Narak and the blood fields get flutter echoes between close walls.
  function makeIR(sec, bright, key) {
    const sr = A.ctx.sampleRate, pre = Math.floor(sr * (0.008 + Math.min(0.045, sec * 0.004))), len = pre + Math.floor(sr * sec), b = A.ctx.createBuffer(2, len, sr);
    const tLo = sec * 1.25, tMid = sec, tHi = sec * (0.16 + 0.55 * bright);
    const dLo = Math.exp(-6.9 / (tLo * sr)), dMid = Math.exp(-6.9 / (tMid * sr)), dHi = Math.exp(-6.9 / (tHi * sr));
    const kLo = 1 - Math.exp((-6.283 * 300) / sr), kHi = 1 - Math.exp((-6.283 * 3400) / sr);
    const big = key === 'cave' || key === 'narak' || key === 'rakta';
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lo = 0, hi = 0, eL = 1, eM = 1, eH = 1;
      for (let i = pre; i < len; i++) {
        const w = Math.random() * 2 - 1; lo += (w - lo) * kLo; hi += (w - hi) * kHi;
        const tt = (i - pre) / sr, on = tt < 0.025 ? 0.15 + (tt / 0.025) * 0.85 : 1;
        d[i] = on * (lo * 3.2 * eL + (hi - lo) * eM + (w - hi) * 0.6 * eH);
        eL *= dLo; eM *= dMid; eH *= dHi;
      }
      const nER = big ? 22 : 12, span = big ? 0.12 : 0.06;
      for (let k = 0; k < nER; k++) { const p = pre + Math.floor((0.002 + Math.pow(Math.random(), 1.6) * span) * sr); if (p < len) d[p] += (Math.random() < 0.5 ? -1 : 1) * (0.55 - (k * 0.35) / nER); }
      if (big) { const gap = Math.floor(sr * rnd(0.07, 0.11)); for (let k = 1; k < 9; k++) { const p = pre + k * gap + c * 37; if (p < len) d[p] += 0.32 * Math.pow(0.72, k) * (k % 2 ? 1 : -1); } }
    }
    return b;
  }
  // gourd / wooden body: a handful of damped resonant modes
  function makeBody(modes) {
    const sr = A.ctx.sampleRate, len = Math.floor(sr * 0.3), b = A.ctx.createBuffer(2, len, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      modes.forEach(([f, tau], k) => { const ff = f * (1 + (c ? 0.015 : -0.015)), ph = Math.random() * 6.283, a = 1 / (1 + k * 0.35), dk = Math.exp(-1 / (tau * sr)); let e = 1;
        for (let i = 0; i < len; i++) { d[i] += a * e * Math.sin((6.283 * ff * i) / sr + ph); e *= dk; } });
      const nn = Math.floor(sr * 0.004); for (let i = 0; i < nn; i++) d[i] += (Math.random() * 2 - 1) * 0.3 * (1 - i / nn);
    }
    return b;
  }
  // tape: soft symmetric saturation, unity gain for quiet signals
  function tapeCurve(k) { const n = 4096, c = new Float32Array(n), tk = Math.tanh(k); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / tk; } return c; }

  /* ---------------- audio graph ---------------- */
  const OUT_TRIM = 0.27; // second pass: with keys playing, Nights measured -14 to -15.5 LUFS at .4
  const toneHz = (v) => 260 * Math.pow(2, clamp(v, 0, 1) * 6.3); // 0 -> 260 Hz, 1 -> 20 kHz (open)
  // VOICE TRIMS (2026-12-13): measured LUFS of an 8-note phrase per voice, levelled toward one another.
  // Plucked and struck voices are judged by their attack, so they sit a little under the sustained ones.
  // after OUT_TRIM, before: banam -15.4, sitar -20.4, ektara -23.3, kora -18.5, tiriyo -19.8, bansuri -19.9, bone -15.4,
  // suling -16, gamelan -25.8, mbira -25, morsing -28.8, tamak -19.9, tumdak -26.1, tabla -25.8, didge -20.4, choir -20.9, horn -21.
  // Aim: sustained voices near -20 LUFS, struck and plucked near -22.
  const VTRIM = { banam: 0.59, sitar: 0.88, ektara: 1.23, kora: 0.71, tiriyo: 0.98, bansuri: 1, bone: 0.59, suling: 0.63, gamelan: 1.55,
    mbira: 1.41, morsing: 2.19, tamak: 0.88, tumdak: 1.6, tabla: 1.55, didge: 0.95, choir: 1.11, horn: 1.12 };
  BO.VTRIM = VTRIM;
  BO.init = async function () {
    if (A.ctx) { if (A.ctx.state !== 'running') await A.ctx.resume(); return; }
    const ctx = (A.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }));
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })));
    A.nb = { white: mkNoise('white'), pink: mkNoise('pink'), brown: mkNoise('brown') };
    A.sh = mkSH(9);

    // master: sub cleanup, warmth, tape saturation, air, glue compressor, limiter
    A.master = gn(S.vol);
    const hp = filt('highpass', 24, 0.7), warm = filt('lowshelf', 140); warm.gain.value = 1.5;
    A.tapeIn = gn(0.5); A.tape = ctx.createWaveShaper(); A.tape.oversample = '4x'; A.tape.curve = tapeCurve(1.6); A.tapeOut = gn(1.12);
    const air = filt('highshelf', 9000); air.gain.value = 2.2; const top = filt('lowpass', 18000, 0.5);
    A.comp = ctx.createDynamicsCompressor(); A.comp.threshold.value = -14; A.comp.knee.value = 8; A.comp.ratio.value = 2.5; A.comp.attack.value = 0.02; A.comp.release.value = 0.25;
    A.lim = ctx.createDynamicsCompressor(); A.lim.threshold.value = -1.5; A.lim.knee.value = 0; A.lim.ratio.value = 20; A.lim.attack.value = 0.001; A.lim.release.value = 0.08;
    // OUTPUT TRIM (2026-12-13): Bone Synth measured about 10 LU hotter than Black Dragon (full scene -8.1 LUFS,
    // limiter always working). This trim brings a scene near Black Dragon's -18.5 LUFS and lets the glue breathe.
    A.trim = gn(OUT_TRIM); A.master.connect(A.trim);
    A.trim.connect(hp).connect(warm).connect(A.tapeIn).connect(A.tape).connect(A.tapeOut).connect(air).connect(top).connect(A.comp).connect(A.lim);
    A.out = gn(1); A.lim.connect(A.out).connect(ctx.destination); // A.out: the night timer's gain, after everything
    A.an = ctx.createAnalyser(); A.an.fftSize = 2048; A.lim.connect(A.an); A.tbuf = new Float32Array(2048);
    A.fbuf = new Uint8Array(A.an.frequencyBinCount);

    // reverb: two convolvers so chambers can crossfade; low end kept out of the tail
    A.revIn = gn(1); A.revOut = gn(0.9); A.revOut.connect(filt('highpass', 110, 0.6)).connect(A.master);
    A.cv = [ctx.createConvolver(), ctx.createConvolver()]; A.cvg = [gn(1), gn(0)]; A.cvCur = 0;
    A.cv.forEach((c, i) => { A.revIn.connect(c); c.connect(A.cvg[i]); A.cvg[i].connect(A.revOut); });

    // ping-pong echo with a slow tape wobble
    A.dlIn = gn(1); A.dL = ctx.createDelay(3); A.dR = ctx.createDelay(3); A.dL.delayTime.value = 0.375; A.dR.delayTime.value = 0.5;
    A.fbL = gn(0.42); A.fbR = gn(0.42); const lpL = filt('lowpass', 2600), lpR = filt('lowpass', 2200);
    A.dlIn.connect(A.dL); A.dL.connect(lpL).connect(A.fbL).connect(A.dR); A.dR.connect(lpR).connect(A.fbR).connect(A.dL);
    const mer = ctx.createChannelMerger(2); A.dL.connect(mer, 0, 0); A.dR.connect(mer, 0, 1);
    A.dlOut = gn(0.8); mer.connect(A.dlOut); A.dlOut.connect(A.master); A.dlOut.connect(gn(0.3)).connect(A.revIn);
    const wob = osc('sine', 0.21), wob2 = osc('sine', 0.17); wob.connect(gn(0.003)).connect(A.dL.delayTime); wob2.connect(gn(0.0035)).connect(A.dR.delayTime); wob.start(); wob2.start();

    // voice bus -> possession -> out
    A.vIn = gn(1); A.vOut = gn(S.voiceVol); A.vTone = filt('lowpass', toneHz(S.tone), 0.6); A.vOut.connect(A.vTone).connect(A.master);
    A.vRev = gn(S.space); A.vTone.connect(A.vRev).connect(A.revIn);
    A.vDl = gn(S.echo); A.vTone.connect(A.vDl).connect(A.dlIn);
    A.pDry = gn(1); A.pShape = ctx.createWaveShaper(); A.pShape.oversample = '2x'; A.pShapeG = gn(0);
    A.pRing = gn(0); A.pRingOsc = osc('sine', S.root * 0.5 * PHI); A.pRingOsc.connect(A.pRing.gain); A.pRingOsc.start(); A.pRingG = gn(0);
    A.vIn.connect(A.pDry).connect(A.vOut);
    A.vIn.connect(A.pShape).connect(A.pShapeG).connect(A.vOut);
    A.vIn.connect(A.pRing).connect(A.pRingG).connect(A.vOut);
    setPossession(S.possession);

    // gourds and bodies shared by the plucked strings
    A.bodies = {};
    [['sitar', [[185, 0.05], [410, 0.035], [1080, 0.022], [2850, 0.014], [4700, 0.008]]],
     ['ektara', [[145, 0.06], [620, 0.03], [1500, 0.016]]],
     ['kora', [[118, 0.08], [290, 0.05], [940, 0.025], [2200, 0.012]]]].forEach(([k, modes]) => {
      const c = ctx.createConvolver(); c.buffer = makeBody(modes); const inG = gn(1); inG.connect(c); c.connect(gn(0.8)).connect(A.vIn); A.bodies[k] = inG; });
    // sitar sympathetic strings (taraf), tanpura + earth-bow drone, furnace, ambience
    A.tarafIn = gn(1); buildTaraf();
    A.droneBus = gn(0); A.droneBus.connect(A.master); A.droneBus.connect(gn(0.5)).connect(A.revIn); buildDrone(); buildEarth();
    A.mBus = gn(0.85); A.mBus.connect(A.master); A.mBus.connect(gn(0.35)).connect(A.revIn); buildMonad();
    A.ambBus = gn(S.ambVol); A.ambBus.connect(A.master); A.ambBus.connect(gn(0.9)).connect(A.revIn); buildAmbience();
    A.binG = gn(0); A.binG.connect(A.master); buildBinaural();

    setInterval(tick, 50);
    // the altar wakes slowly: the whole board rises over 2.5 s instead of starting at full
    A.master.gain.setValueAtTime(0, ctx.currentTime); A.master.gain.linearRampToValueAtTime(S.vol, ctx.currentTime + 2.5);
    BO.setChamber(S.chamber, true);
    BO.set('deltaVol', S.deltaVol);
    BO.ready = true;
  };

  function setPossession(P) {
    const k = 1 + P * 40, n = 1024, c = new Float32Array(n), tk = Math.tanh(k);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / tk; }
    A.pShape.curve = c;
    at(A.pDry.gain, 1 - P * 0.55, 0.05); at(A.pShapeG.gain, P * 0.55, 0.05); at(A.pRingG.gain, P * 0.5, 0.05);
  }

  /* ---------------- scale helpers ---------------- */
  const sc = () => BO.SCALES[S.scale].r;
  BO.freqOf = (deg, oct = 0) => { const r = sc(), L = r.length, d = ((deg % L) + L) % L; return S.root * Math.pow(2, oct + Math.floor(deg / L)) * r[d]; };

  /* ---------------- ornaments: kan, meend, murki ----------------
     A pitch path is [[time, freq, 'ramp'?], ...]. Voices write it onto their
     frequency params, so the grace notes are sample-accurate. */
  function ornPath(inst, deg, oct, f) {
    const O = S.ornament; if (O < 0.02) return null;
    const up = BO.freqOf(deg + 1, oct), dn = BO.freqOf(deg - 1, oct), r = Math.random();
    switch (inst) {
      case 'sitar': case 'ektara':
        if (r < O * 0.35) return [[0, up], [0.045, f]];                                    // kan: flick off the note above
        if (r < O * 0.75) return [[0, dn], [0.03, dn], [rnd(0.12, 0.22), f, 'ramp']];       // meend: pull up from below
        return null;
      case 'banam': case 'choir':
        if (r < O * 0.6) return [[0, dn], [0.04, dn], [rnd(0.14, 0.28), f, 'ramp']];
        return [[0, f * 0.97], [0.07, f, 'ramp']];
      case 'tiriyo': case 'bansuri': case 'suling': case 'bone':
        if (r < O * 0.45) { const s = rnd(0.04, 0.06); return [[0, up], [s, f], [s * 2, dn], [s * 3, f]]; } // murki: a quick turn
        if (r < O * 0.8) return [[0, up], [0.06, f]];
        return null;
    }
    return null;
  }
  function applyPath(p, f, path, t, m = 1) {
    p.cancelScheduledValues(t);
    if (!path) { p.setValueAtTime(f * m, t); return; }
    path.forEach(([dt, fr, mode]) => (mode === 'ramp' ? p.exponentialRampToValueAtTime(fr * m, t + dt) : p.setValueAtTime(fr * m, t + dt)));
  }

  /* ---------------- string voices ---------------- */
  function ksNode(f, o) {
    const n = new AudioWorkletNode(A.ctx, 'ks', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: o });
    n.parameters.get('freq').value = f; return n;
  }
  function bowNode(f, o = {}) {
    const n = new AudioWorkletNode(A.ctx, 'bow', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: o });
    n.parameters.get('freq').value = f; return n;
  }
  const STRING = {
    sitar: { decay: 0.9993, bright: 0.62, buzz: 0.55, th: 0.035, pos: 0.11, tone: 0.85, gain: 1.0, det: 0.9, pm: 0.35, ap: 0.22, gourd: 'sitar', gourdAmt: 0.7, body: [[220, 1.2, 3], [3200, 2, 2]], taraf: true, life: 12 },
    ektara: { decay: 0.998, bright: 0.55, buzz: 0.42, th: 0.05, pos: 0.15, tone: 0.7, gain: 0.85, det: 0.6, pm: 0.3, ap: 0.12, gourd: 'ektara', gourdAmt: 0.5, squeeze: 1.7, body: [[150, 1, 5], [700, 2, 2]], life: 8 },
    kora: { decay: 0.9986, bright: 0.78, buzz: 0, pos: 0.28, tone: 0.45, gain: 0.75, det: 0.5, pm: 0.3, ap: 0.05, gourd: 'kora', gourdAmt: 0.6, body: [[180, 1, 4], [900, 1.4, 2]], life: 8 },
    swarm: { decay: 0.998, bright: 0.6, buzz: 0.6, th: 0.03, pos: 0.12, tone: 0.9, gain: 0.5, det: 1.2, pm: 0.3, ap: 0.2, body: [[1150, 1.5, 3]], life: 5 },
  };
  function pluckString(f, vel, dest, p, path) {
    const t = now(), f0 = path ? path[0][1] : f;
    const n = ksNode(f0, { decay: p.decay, bright: p.bright, buzz: p.buzz, th: p.th, det: p.det, pm: p.pm, ap: p.ap });
    const fp = n.parameters.get('freq');
    if (path) applyPath(fp, f, path, t);
    n.port.postMessage({ pluck: { freq: f0, amp: vel, pos: p.pos, tone: p.tone } });
    let chain = n;
    (p.body || []).forEach(([fr, q, g]) => { const b = filt('peaking', fr, q); b.gain.value = g; chain.connect(b); chain = b; });
    const g = gn(p.gain); chain.connect(g); g.connect(dest); if (p.taraf) g.connect(A.tarafIn);
    let gs = null; if (p.gourd && A.bodies && A.bodies[p.gourd]) { gs = gn(p.gourdAmt); g.connect(gs).connect(A.bodies[p.gourd]); }
    if (p.squeeze && !path) { // the baul squeezes the ektara's bamboo neck
      fp.setValueAtTime(f, t); fp.linearRampToValueAtTime(f * Math.pow(2, p.squeeze / 12), t + 0.14); fp.linearRampToValueAtTime(f * Math.pow(2, -0.3 / 12), t + 0.38); fp.linearRampToValueAtTime(f, t + 0.6);
    }
    later(p.life * 1000, () => { try { n.port.postMessage({ kill: true }); n.disconnect(); g.disconnect(); if (gs) gs.disconnect(); } catch (e) {} });
    return {
      tail: p.life, string: true,
      stop() {},
      kill() { n.port.postMessage({ decay: 0.9 }); if (gs) gs.gain.setTargetAtTime(0, now(), 0.03); },
      glide(nf) { const tt = now(); fp.cancelScheduledValues(tt); fp.setValueAtTime(fp.value, tt); fp.exponentialRampToValueAtTime(nf, tt + 0.22); },
    };
  }

  function buildTaraf() {
    A.taraf = [];
    for (let i = 0; i < 7; i++) {
      const n = ksNode(200, { decay: 0.9995, bright: 0.45, buzz: 0.35, th: 0.02, keep: true, inGain: 0.012, det: 0.4, pm: 0.3 });
      A.tarafIn.connect(n); n.connect(gn(0.5)).connect(panr((i / 6) * 0.9 - 0.45)).connect(A.vOut); A.taraf.push(n);
    }
    retuneTaraf();
  }
  function retuneTaraf() { if (!A.taraf) return; const r = sc(), L = r.length; A.taraf.forEach((n, i) => at(n.parameters.get('freq'), S.root * 2 * r[i % L] * Math.pow(2, Math.floor(i / L)), 0.05)); }

  /* ---------------- drone: tanpura plucks + two bowed earth strings that breathe ---------------- */
  function buildDrone() {
    A.drone = [0, 1, 2, 3].map((i) => {
      const n = ksNode(100, { decay: 0.99993, bright: 0.5, buzz: 0.75, th: 0.025, keep: true, det: 0.7, pm: 0.4, ap: 0.08 });
      n.connect(gn(0.55)).connect(panr([-0.35, 0.15, 0.35, -0.1][i])).connect(A.droneBus); return n;
    });
    A.droneStep = 0; A.droneNext = 0; A.droneTempo = 1; retuneDrone();
  }
  const EARTH_G = 1.2;
  function buildEarth() {
    A.earth = [0, 1].map((k) => {
      const n = bowNode(100, { beta: 0.09 + k * 0.035 }); let ch = n;
      [[240, 1.2, 6], [700, 2, 3], [1900, 3, 2]].forEach(([fc, q, gd]) => { const b = filt('peaking', fc, q); b.gain.value = gd; ch.connect(b); ch = b; });
      ch.connect(filt('lowpass', 2400)).connect(gn(EARTH_G)).connect(panr(k ? 0.45 : -0.45)).connect(A.droneBus);
      const P = n.parameters; return { n, vel: P.get('vel'), press: P.get('press'), freq: P.get('freq') };
    });
    A.earthNext = 0; retuneEarth();
  }
  function retuneEarth() { if (!A.earth) return; at(A.earth[0].freq, S.root / 2, 0.3); at(A.earth[1].freq, droneFreqs()[0], 0.3); }
  function droneFreqs() {
    const r = sc(), R = S.root, has = (x) => r.some((v) => Math.abs(v - x) < 0.01);
    const first = has(1.5) ? R * 0.75 : has(4 / 3) ? R * (2 / 3) : (R * r[r.length - 1]) / 2;
    return [first, R, R, R / 2];
  }
  function retuneDrone() { if (!A.drone) return; const fs = droneFreqs(); A.drone.forEach((n, i) => at(n.parameters.get('freq'), fs[i], 0.05)); retuneEarth(); }

  /* ---------------- winds: additive tone + breath ringing through a tuned bore ---------------- */
  const WIND = {
    tiriyo: { partials: [[1, 1], [2, 0.3], [3, 0.12], [4, 0.04]], noise: 0.3, q: 9, vib: 22, vibRate: 5.8, vibDelay: 0.3, scoop: 1.5, chiff: 0.4, att: 0.05, rel: 0.2, gain: 0.3, grace: true, bore: 0.5 },
    bansuri: { partials: [[1, 1], [2, 0.22], [3, 0.07]], noise: 0.16, q: 14, vib: 16, vibRate: 5.1, vibDelay: 0.7, scoop: 1, chiff: 0.25, att: 0.09, rel: 0.28, gain: 0.32, bore: 0.4 },
    bone: { partials: [[1, 1], [2, 0.14], [3, 0.12], [0.5, 0.13]], noise: 0.5, q: 5, vib: 34, vibRate: 3.3, vibDelay: 0.25, scoop: 2, flaw: 25, chiff: 0.45, att: 0.13, rel: 0.4, gain: 0.3, bore: 0.75 },
    suling: { partials: [[1, 1], [2, 0.38], [3, 0.14], [4, 0.05]], noise: 0.11, q: 18, vib: 12, vibRate: 6.4, vibDelay: 0.35, scoop: 0.4, grace: true, chiff: 0.2, att: 0.06, rel: 0.22, gain: 0.3, bore: 0.45 },
  };
  const BORE_G = 0.6;
  function flute(f, vel, dest, p, o) {
    const t = now(), g = gn(0); g.connect(dest); const path = o.path;
    const vib = osc('sine', p.vibRate * rnd(0.92, 1.08)), vg = gn(0); vib.connect(vg);
    vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + p.vibDelay * 0.5); vg.gain.linearRampToValueAtTime(p.vib * (0.7 + 0.6 * S.ornament), t + p.vibDelay + 0.6);
    let startF = f * Math.pow(2, -p.scoop / 12);
    if (p.grace) startF = BO.freqOf((o.deg || 0) + 1, o.oct || 0);
    const setF = (param, r) => {
      if (path) { applyPath(param, f, path, t, r); return; }
      param.setValueAtTime(startF * r, t);
      if (p.grace) param.setValueAtTime(f * r, t + 0.07); else param.setTargetAtTime(f * r, t, 0.05 + 0.04 * p.scoop);
    };
    const oscs = p.partials.map(([r, a]) => {
      const x = osc('sine', f * r); setF(x.frequency, r);
      vg.connect(x.detune); if (p.flaw) x.detune.value = rnd(-p.flaw, p.flaw);
      x.connect(gn(a)).connect(g); x.start(t); return x;
    });
    const ns = noiseSrc('pink'), ng = gn(p.noise);
    const turb = osc('sine', rnd(7, 13)), tg = gn(p.noise * 0.4); turb.connect(tg).connect(ng.gain); // the air flutters
    ns.connect(filt('bandpass', f, p.q)).connect(ng); ns.connect(filt('bandpass', f * 2, p.q)).connect(ng); ng.connect(g);
    ns.connect(filt('highpass', 3000)).connect(gn(p.noise * 0.12)).connect(g);
    // the bore: breath rings through a tuned tube, so the air itself has pitch
    const bore = ksNode(f, { decay: 0.985, bright: 0.4, keep: true, inGain: 0.03 }), bf = bore.parameters.get('freq'); setF(bf, 1);
    vg.connect(bore.parameters.get('cents'));
    ns.connect(filt('bandpass', f * 1.5, 0.8)).connect(bore); bore.connect(filt('lowpass', Math.min(f * 6, 12000))).connect(gn(p.bore * BORE_G)).connect(g);
    const ch = gn(0); ns.connect(filt('bandpass', Math.min(f * 4, 9000), 2)).connect(ch).connect(g);
    ch.gain.setValueAtTime(0, t); ch.gain.linearRampToValueAtTime(p.chiff * vel, t + 0.01); ch.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    const fl = osc('sine', rnd(0.6, 1.3)), flg = gn(0.06 * vel * p.gain); fl.connect(flg).connect(g.gain); fl.start(t); vib.start(t); turb.start(t);
    const peak = vel * p.gain; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + p.att);
    g.gain.setTargetAtTime(peak * 1.12, t + p.att + 0.1, 0.8); // the player leans into a long note
    const all = [...oscs, vib, fl, ns, turb];
    const killBore = (ms) => later(ms, () => { try { bore.port.postMessage({ kill: true }); bore.disconnect(); } catch (e) {} });
    return {
      tail: p.rel + 0.2,
      stop() { const tt = now(); g.gain.cancelScheduledValues(tt); g.gain.setValueAtTime(g.gain.value, tt); g.gain.setTargetAtTime(0, tt, p.rel / 3); flg.gain.setTargetAtTime(0, tt, 0.05); safeStop(all, tt + p.rel + 0.15); killBore((p.rel + 0.3) * 1000); },
      kill() { this.stop(); },
      glide(nf) { const tt = now(); oscs.forEach((x, i) => x.frequency.setTargetAtTime(nf * p.partials[i][0], tt, 0.06)); bf.setTargetAtTime(nf, tt, 0.06); },
    };
  }

  /* ---------------- metals ---------------- */
  const METAL = {
    gamelan: { partials: [[1, 1, 6], [2.76, 0.35, 2.2], [5.4, 0.15, 1], [8.93, 0.07, 0.5]], ombak: 6, gain: 0.32, click: 0.3 },
    mbira: { partials: [[1, 1, 2.6], [2, 0.05, 0.9], [5.1, 0.17, 0.35], [11.2, 0.05, 0.12]], ombak: 0, gain: 0.32, click: 0.15, rattle: true },
    bell: { partials: [[0.5, 0.5, 8], [1, 1, 6], [1.19, 0.5, 4], [1.56, 0.4, 3], [2, 0.3, 2.5], [2.51, 0.2, 1.5], [3.01, 0.1, 1]], ombak: 0.7, gain: 0.25, click: 0.1 },
    gong: { partials: [[1, 1, 9], [1.52, 0.5, 5], [2.03, 0.4, 4], [2.71, 0.25, 3], [3.5, 0.15, 2], [0.5, 0.4, 7]], ombak: 0.4, gain: 0.45, click: 0.05, bend: true },
    chime: { partials: [[1, 1, 3], [2.76, 0.3, 1.2], [5.4, 0.1, 0.5]], ombak: 0, gain: 0.12, click: 0 },
    anvil: { partials: [[1, 1, 1.8], [1.48, 0.6, 1.3], [2.32, 0.5, 0.9], [3.1, 0.3, 0.6], [4.4, 0.2, 0.4], [0.27, 0.3, 0.3]], ombak: 0, gain: 0.3, click: 0.9 },
  };
  function metal(f, vel, dest, p) {
    const t = now(), g = gn(vel * p.gain); g.connect(dest); const all = []; let maxD = 0;
    (p.ombak ? [0, 1] : [0]).forEach((side) => {
      const pn = panr(p.ombak ? (side ? 0.35 : -0.35) : 0); pn.connect(g); const ff = f + (side ? p.ombak : 0);
      p.partials.forEach(([r, a, d]) => {
        const dd = d * (0.6 + vel * 0.5); maxD = Math.max(maxD, dd);
        const o = osc('sine', ff * r); if (p.bend) { o.frequency.setValueAtTime(ff * r * 1.015, t); o.frequency.exponentialRampToValueAtTime(ff * r, t + 1.2); }
        const og = gn(0); og.gain.setValueAtTime(0, t); og.gain.linearRampToValueAtTime(a * (p.ombak ? 0.5 : 1), t + (p.bend ? 0.04 : 0.003));
        og.gain.exponentialRampToValueAtTime(0.0001, t + dd); o.connect(og).connect(pn); o.start(t); o.stop(t + dd + 0.05); all.push(o);
      });
    });
    if (p.click) { const ns = noiseSrc('white'), cg = gn(0); ns.connect(filt('bandpass', Math.min(f * 6, 8000), 1.5)).connect(cg).connect(g); cg.gain.setValueAtTime(p.click, t); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); ns.stop(t + 0.05); }
    if (p.rattle) { // bottle-cap buzzers on the mbira resonator
      const sh = A.ctx.createWaveShaper(); const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 127.5 - 1; c[i] = Math.sign(x) * Math.min(1, Math.abs(x) * 12); } sh.curve = c;
      const rg = gn(0.05); g.connect(sh).connect(filt('highpass', 2500)).connect(rg).connect(dest);
      rg.gain.setValueAtTime(0.06 * vel, t); rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    }
    return { tail: maxD + 0.2, stop() {}, kill() { g.gain.setTargetAtTime(0, now(), 0.03); } };
  }

  /* ---------------- morsing (jaw harp) ---------------- */
  let pulseWave = null;
  function morsing(f, vel, dest) {
    const t = now();
    if (!pulseWave) { const N = 48, re = new Float32Array(N), im = new Float32Array(N); for (let k = 1; k < N; k++) im[k] = 1 / Math.sqrt(k); pulseWave = A.ctx.createPeriodicWave(re, im); }
    const n = Math.max(4, Math.round(f / (S.root / 2))), base = f / n;
    const o = A.ctx.createOscillator(); o.setPeriodicWave(pulseWave); o.frequency.value = base;
    const bp = filt('bandpass', f * 0.6, 24); bp.frequency.setValueAtTime(f * 0.6, t); bp.frequency.exponentialRampToValueAtTime(f, t + 0.07);
    const wob = osc('sine', 6), wg = gn(f * 0.025); wob.connect(wg).connect(bp.frequency);
    const g = gn(0); o.connect(bp).connect(gn(3)).connect(g); o.connect(filt('lowpass', 300)).connect(gn(0.25)).connect(g); g.connect(dest);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 1.0, t + 0.005); g.gain.setTargetAtTime(vel * 0.42, t + 0.02, 0.18);
    o.start(t); wob.start(t);
    return { tail: 0.4, stop() { const tt = now(); g.gain.cancelScheduledValues(tt); g.gain.setTargetAtTime(0, tt, 0.06); safeStop([o, wob], tt + 0.35); }, kill() { this.stop(); },
      glide(nf) { bp.frequency.setTargetAtTime(nf, now(), 0.04); } };
  }

  /* ---------------- tabla ---------------- */
  function tabla(f, vel, dest, o) {
    const t = now(), g = gn(vel * 0.9); g.connect(dest); const all = [];
    let d = f; while (d > 520) d /= 2; while (d < 220) d *= 2;
    const ring = (amps, dec, base = d) => amps.forEach((a, k) => { const x = osc('sine', base * (k + 1)), xg = gn(0); xg.gain.setValueAtTime(a * 0.35, t); xg.gain.exponentialRampToValueAtTime(0.0001, t + dec / (1 + k * 0.5)); x.connect(xg).connect(g); x.start(t); x.stop(t + dec + 0.1); all.push(x); });
    const ge = (amt = 1) => { const x = osc('sine', 72), xg = gn(0); x.frequency.setValueAtTime(70, t); x.frequency.linearRampToValueAtTime(112, t + 0.28); x.frequency.linearRampToValueAtTime(96, t + 0.9); xg.gain.setValueAtTime(0.9 * amt, t); xg.gain.exponentialRampToValueAtTime(0.0001, t + 1.1); x.connect(xg).connect(g); x.start(t); x.stop(t + 1.2); all.push(x); };
    const slap = (fc, dur, amt) => { const ns = noiseSrc('white'), ng = gn(0); ns.connect(filt('lowpass', fc, 0.8)).connect(ng).connect(g); ng.gain.setValueAtTime(amt, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur); ns.stop(t + dur + 0.02); };
    const L = sc().length, stroke = ['dha', 'na', 'tin', 'ge', 'tun', 'ka', 'tete'][((o.deg % L) + L) % L % 7];
    if (stroke === 'dha') { ring([1, 0.6, 0.4, 0.25, 0.12], 0.7); ge(0.8); slap(4000, 0.02, 0.4); }
    if (stroke === 'na') { ring([1, 0.6, 0.4, 0.25, 0.12], 0.55); slap(6000, 0.015, 0.6); }
    if (stroke === 'tin') { ring([1, 0.5, 0.3], 1.4); slap(5000, 0.012, 0.25); }
    if (stroke === 'ge') { ge(1); }
    if (stroke === 'tun') { ring([1], 1.8); }
    if (stroke === 'ka') { slap(500, 0.06, 1.1); }
    if (stroke === 'tete') { slap(3500, 0.02, 0.6); later(70, () => { const s = noiseSrc('white'), sg = gn(0); s.connect(filt('lowpass', 3000)).connect(sg).connect(g); const tt = now(); sg.gain.setValueAtTime(0.5, tt); sg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.02); s.stop(tt + 0.04); }); }
    return { tail: 2, stop() {}, kill() { g.gain.setTargetAtTime(0, now(), 0.02); } };
  }

  /* ---------------- didgeridoo ---------------- */
  function didge(f, vel, dest) {
    const t = now(); let ff = f; while (ff > 95) ff /= 2; while (ff < 45) ff *= 2;
    const g = gn(0); g.connect(dest);
    const s1 = osc('sawtooth', ff), s2 = osc('sawtooth', ff * 2.003), lp = filt('lowpass', 1100, 0.7);
    s1.connect(lp); s2.connect(gn(0.12)).connect(lp);
    const lfo = osc('sine', rnd(0.25, 0.8)), lfoG = gn(1);
    lfo.connect(lfoG);
    [[480, 280], [1150, 380], [1900, 300]].forEach(([fc, dep], i) => { const bp = filt('bandpass', fc, 7); lfoG.connect(gn(dep)).connect(bp.frequency); lp.connect(bp).connect(gn([1.2, 0.8, 0.5][i])).connect(g); });
    lp.connect(gn(0.25)).connect(g);
    const br = osc('sine', rnd(1.8, 2.6)), brg = gn(0.12 * vel); br.connect(brg).connect(g.gain);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.85, t + 0.12);
    [s1, s2, lfo, br].forEach((x) => x.start(t));
    const all = [s1, s2, lfo, br];
    return { tail: 0.6, stop() { const tt = now(); g.gain.cancelScheduledValues(tt); g.gain.setTargetAtTime(0, tt, 0.12); brg.gain.setTargetAtTime(0, tt, 0.05); safeStop(all, tt + 0.6); }, kill() { this.stop(); },
      glide(nf) { let x = nf; while (x > 95) x /= 2; while (x < 45) x *= 2; s1.frequency.setTargetAtTime(x, now(), 0.08); s2.frequency.setTargetAtTime(x * 2.003, now(), 0.08); } };
  }

  /* ---------------- ancestor choir: three bass singers, real vowel formants ---------------- */
  const VOWELS = {
    a: [[600, 60, 1], [1040, 70, 0.45], [2250, 110, 0.35], [2450, 120, 0.3], [2750, 130, 0.2]],
    o: [[400, 40, 1], [750, 80, 0.3], [2400, 100, 0.12], [2600, 120, 0.1], [2900, 120, 0.06]],
    u: [[350, 40, 1], [600, 80, 0.1], [2400, 100, 0.05], [2675, 120, 0.04], [2950, 120, 0.02]],
    e: [[400, 40, 1], [1620, 80, 0.25], [2400, 100, 0.35], [2800, 120, 0.25], [3100, 120, 0.2]],
  };
  const CHOIR_G = 2.4;
  function choir(f, vel, dest, o = {}) {
    const t = now(), g = gn(0); g.connect(dest); const all = [], voices = [];
    const vA = VOWELS[pick(['a', 'o'])], vB = VOWELS[pick(['o', 'u', 'e'])];
    [[1, -0.5, 0, 1], [1, 0.5, 7, 1], [0.5, 0, -5, 0.75]].forEach(([r, pn, dc, lvl]) => {
      const sg = gn(lvl * CHOIR_G); sg.connect(panr(pn)).connect(g);
      const src = gn(1);
      const vib = osc('sine', rnd(4.7, 5.9)), vg = gn(0); vib.connect(vg);
      vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(rnd(14, 24), t + rnd(0.4, 0.9));
      const drift = osc('sine', rnd(0.1, 0.3)), dg = gn(rnd(3, 7)); drift.connect(dg);
      [-4.5, 4.5].forEach((d2) => { const x = osc('sawtooth', f * r); x.detune.value = dc + d2; vg.connect(x.detune); dg.connect(x.detune); applyPath(x.frequency, f, o.path, t, r); x.connect(gn(0.5)).connect(src); x.start(t); all.push(x); voices.push([x, r]); });
      const morph = osc('sine', rnd(0.05, 0.15));
      vA.forEach(([fa, bw, ga], k) => { const [fb, , gb] = vB[k], mid = (fa + fb) / 2, bp = filt('bandpass', mid, mid / bw); morph.connect(gn((fb - fa) / 2)).connect(bp.frequency); src.connect(bp).connect(gn((ga + gb) / 2)).connect(sg); });
      [vib, drift, morph].forEach((x) => { x.start(t); all.push(x); });
    });
    const ns = noiseSrc('pink'), ng = gn(0.04 * vel); ns.connect(filt('bandpass', 1800, 1)).connect(ng).connect(g); all.push(ns); // breath
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.9, t + 0.45);
    return { tail: 1.6, stop() { const tt = now(); g.gain.cancelScheduledValues(tt); g.gain.setValueAtTime(g.gain.value, tt); g.gain.setTargetAtTime(0, tt, 0.4); safeStop(all, tt + 1.6); }, kill() { g.gain.setTargetAtTime(0, now(), 0.05); safeStop(all, now() + 0.3); },
      glide(nf) { voices.forEach(([x, r]) => x.frequency.setTargetAtTime(nf * r, now(), 0.1)); } };
  }

  /* ---------------- banam: Santal bowed one-string fiddle (bowed waveguide) ---------------- */
  const BANAM_G = 0.7;
  function banam(f, vel, dest, o = {}) {
    const t = now(), n = bowNode(f, { beta: rnd(0.1, 0.13) }), P = n.parameters;
    const fp = P.get('freq'), vp = P.get('vel'), pp = P.get('press'), cp = P.get('cents');
    applyPath(fp, f, o.path || [[0, f * 0.97], [0.07, f, 'ramp']], t);
    vp.setValueAtTime(0, t); vp.setTargetAtTime(0.05 + 0.13 * vel, t, 0.025);
    pp.setValueAtTime(0.8, t); pp.setTargetAtTime(0.45 + 0.15 * S.possession, t + 0.06, 0.2); // the bite of the horsehair, then it settles
    const jit = osc('sine', rnd(5, 8)), jg = gn(0.05); jit.connect(jg).connect(pp);             // a living bow arm
    const vib = osc('sine', rnd(4.6, 5.4)), vg = gn(0); vib.connect(vg).connect(cp);
    vg.gain.setValueAtTime(0, t + 0.3); vg.gain.linearRampToValueAtTime(14 + 26 * S.ornament, t + 1.3);
    let chain = n; // skin-covered hollow body: nasal, woody, growly
    [[280, 1.4, 7], [820, 2.2, 4], [2300, 3, 3.5], [4300, 3, -5]].forEach(([fc, q, gd]) => { const b = filt('peaking', fc, q); b.gain.value = gd; chain.connect(b); chain = b; });
    const g = gn(BANAM_G); chain.connect(filt('highpass', 95)).connect(g); g.connect(dest);
    const ns = noiseSrc('pink'), ng = gn(0); ns.connect(filt('bandpass', Math.min(f * 5, 9000), 1.5)).connect(ng).connect(dest); // rosin hiss
    ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(0.03 * vel, t + 0.03); ng.gain.setTargetAtTime(0.012 * vel, t + 0.05, 0.2);
    [jit, vib].forEach((x) => x.start(t)); const all = [jit, vib, ns];
    const end = (ms) => later(ms, () => { try { n.port.postMessage({ kill: true }); n.disconnect(); } catch (e) {} safeStop(all, now()); });
    return { tail: 0.7,
      stop() { const tt = now(); vp.cancelScheduledValues(tt); vp.setTargetAtTime(0, tt, 0.05); ng.gain.cancelScheduledValues(tt); ng.gain.setTargetAtTime(0, tt, 0.04); end(800); },
      kill() { const tt = now(); vp.cancelScheduledValues(tt); vp.setValueAtTime(0, tt); g.gain.setTargetAtTime(0, tt, 0.03); end(300); },
      glide(nf) { const tt = now(); fp.cancelScheduledValues(tt); fp.setValueAtTime(fp.value, tt); fp.exponentialRampToValueAtTime(nf, tt + 0.14); } };
  }

  /* ---------------- tamak & tumdak: the Santal drums ---------------- */
  function drumHit(g, f0, f1, amp, dec, type = 'sine') { const t = now(), o = osc(type, f0), og = gn(0); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(0.15, dec * 0.3)); og.gain.setValueAtTime(amp, t); og.gain.exponentialRampToValueAtTime(0.0001, t + dec); o.connect(og).connect(g); o.start(t); o.stop(t + dec + 0.05); }
  function skin(g, fc, dur, amp, type = 'lowpass') { const t = now(), ns = noiseSrc('white'), ng = gn(0); ns.connect(filt(type, fc, 0.9)).connect(ng).connect(g); ng.gain.setValueAtTime(amp, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur); ns.stop(t + dur + 0.02); }
  // circular membrane modes (Bessel ratios): the skin rings, not just a sine
  const MEMB = [1, 1.59, 2.14, 2.3, 2.65, 2.92, 3.16];
  function membrane(g, f0, amp, dec, bright) {
    const t = now();
    MEMB.forEach((r, k) => { const o = osc('sine', f0 * r), og = gn(0); o.frequency.setValueAtTime(f0 * r * 1.06, t); o.frequency.exponentialRampToValueAtTime(f0 * r, t + 0.08);
      og.gain.setValueAtTime(amp * Math.pow(bright, k), t); og.gain.exponentialRampToValueAtTime(0.0001, t + dec / (1 + k * 0.8)); o.connect(og).connect(g); o.start(t); o.stop(t + dec + 0.05); });
  }
  function tamak(f, vel, dest) {
    const g = gn(vel * 0.6); g.connect(dest); let ff = f; while (ff > 90) ff /= 2; while (ff < 40) ff *= 2;
    drumHit(g, ff * 1.7, ff, 1.1, 1.8); membrane(g, ff * 1.5, 0.3, 1.1, 0.62); skin(g, 380, 0.1, 0.7); skin(g, 2600, 0.012, 0.35, 'bandpass');
    return { tail: 2, stop() {}, kill() { g.gain.setTargetAtTime(0, now(), 0.03); } };
  }
  function tumdak(f, vel, dest, o) {
    const g = gn(vel * 0.65); g.connect(dest); const L = sc().length, d = ((o.deg % L) + L) % L;
    let hi = f; while (hi > 380) hi /= 2; while (hi < 190) hi *= 2;
    if (d % 2 === 0) { drumHit(g, 150, 88, 0.95, 0.7); membrane(g, 120, 0.22, 0.5, 0.55); skin(g, 600, 0.05, 0.4); } // bass head, palm
    else { drumHit(g, hi * 1.05, hi, 0.5, 0.28, 'triangle'); membrane(g, hi, 0.18, 0.3, 0.7); skin(g, 3500, 0.02, 0.5, 'bandpass'); } // treble slap
    return { tail: 1, stop() {}, kill() { g.gain.setTargetAtTime(0, now(), 0.03); } };
  }

  /* ---------------- buffalo horn: Mahisha's call ---------------- */
  function conch(f, vel, dest) {
    const t = now(); let ff = f / 2; while (ff > 220) ff /= 2; while (ff < 70) ff *= 2;
    const g = gn(0); g.connect(dest);
    const o1 = osc('sawtooth', ff), o2 = osc('square', ff * 1.002), lp = filt('lowpass', 250, 2.5);
    [o1, o2].forEach((x) => { x.frequency.setValueAtTime(ff * 0.84, t); x.frequency.setTargetAtTime(x === o1 ? ff : ff * 1.002, t, 0.12); });
    o1.connect(gn(0.5)).connect(lp); o2.connect(gn(0.25)).connect(lp); lp.connect(g);
    const growl = osc('square', ff / 2); growl.frequency.setValueAtTime(ff * 0.42, t); growl.frequency.setTargetAtTime(ff / 2, t, 0.12); growl.connect(gn(0.14)).connect(lp); growl.start(t); later(8000, () => { try { growl.stop(); } catch (e) {} });
    lp.frequency.setTargetAtTime(500 + 1400 * vel, t, 0.18);
    const ns = noiseSrc('pink'); ns.connect(filt('bandpass', ff * 3, 4)).connect(gn(0.08)).connect(g);
    const vib = osc('sine', 4.6), vg = gn(0); vib.connect(vg); vg.connect(o1.detune); vg.connect(o2.detune); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(14, t + 0.8);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.46, t + 0.2);
    [o1, o2, vib].forEach((x) => x.start(t)); const all = [o1, o2, vib, ns, growl];
    return { tail: 0.7, stop() { const tt = now(); [o1, o2].forEach((x) => x.frequency.setTargetAtTime(ff * 0.88, tt, 0.18)); g.gain.cancelScheduledValues(tt); g.gain.setTargetAtTime(0, tt, 0.15); safeStop(all, tt + 0.7); }, kill() { this.stop(); },
      glide(nf) { let x = nf / 2; while (x > 220) x /= 2; while (x < 70) x *= 2; o1.frequency.setTargetAtTime(x, now(), 0.1); o2.frequency.setTargetAtTime(x * 1.002, now(), 0.1); } };
  }

  const PLAY = {
    banam: (f, v, d, o) => banam(f, v, d, o),
    tiriyo: (f, v, d, o) => flute(f, v, d, WIND.tiriyo, o),
    tamak: (f, v, d) => tamak(f, v, d),
    tumdak: (f, v, d, o) => tumdak(f, v, d, o),
    horn: (f, v, d) => conch(f, v, d),
    sitar: (f, v, d, o) => pluckString(f, v, d, STRING.sitar, o && o.path),
    ektara: (f, v, d, o) => pluckString(f, v, d, STRING.ektara, o && o.path),
    kora: (f, v, d) => pluckString(f, v, d, STRING.kora),
    bansuri: (f, v, d, o) => flute(f, v, d, WIND.bansuri, o),
    bone: (f, v, d, o) => flute(f, v, d, WIND.bone, o),
    suling: (f, v, d, o) => flute(f, v, d, WIND.suling, o),
    gamelan: (f, v, d) => metal(f, v, d, METAL.gamelan),
    mbira: (f, v, d) => metal(f, v, d, METAL.mbira),
    morsing: (f, v, d) => morsing(f, v, d),
    tabla: (f, v, d, o) => tabla(f, v, d, o),
    didge: (f, v, d) => didge(f, v, d),
    choir: (f, v, d, o) => choir(f, v, d, o),
  };

  /* ---------------- ensemble: one key wakes a second player ----------------
     [instrument, octave offset, level]. Clones never bring company. */
  const ENSEMBLE = {
    banam: [['choir', 0, 0.38]], sitar: [['kora', 1, 0.3]], ektara: [['tumdak', 0, 0.55]], kora: [['mbira', 0, 0.4]],
    tiriyo: [['bone', 0, 0.42]], bansuri: [['suling', 0, 0.35]], bone: [['choir', -1, 0.35]], suling: [['gamelan', 0, 0.3]],
    gamelan: [['gamelan', 1, 0.38]], mbira: [['kora', 0, 0.32]], morsing: [['tabla', 0, 0.5]], tamak: [['tumdak', 0, 0.55]],
    tumdak: [['tamak', 0, 0.4]], tabla: [['morsing', 0, 0.35]], didge: [['choir', 0, 0.3]], choir: [['horn', -1, 0.3]], horn: [['tamak', 0, 0.6]],
  };
  function ensemble(main, inst, f, vel, g, deg, oct) {
    const subs = ENSEMBLE[inst].map(([id, dOct, amt]) => {
      let m = Math.pow(2, dOct); while (f * m < 65) m *= 2; while (f * m > 1700) m /= 2;
      const lg = gn(amt * S.ensemble * 1.5); lg.connect(g);
      return { m, v: PLAY[id](f * m, vel * 0.85, lg, { deg, oct: oct + Math.round(Math.log2(m)) }) };
    });
    const all = [main, ...subs.map((s) => s.v)];
    return {
      tail: Math.max(...all.map((x) => x.tail || 2)),
      stop() { all.forEach((x) => { try { x.stop(); } catch (e) {} }); },
      kill() { all.forEach((x) => { try { x.kill ? x.kill() : x.stop(); } catch (e) {} }); },
      glide: main.glide ? (nf) => { main.glide(nf); subs.forEach((s) => s.v.glide && s.v.glide(nf * s.m)); } : null,
    };
  }

  /* ---------------- notes ---------------- */
  const VOICES = new Set();
  function killVoice(h) { if (h.dead) return; h.dead = true; try { h.v.kill ? h.v.kill() : h.v.stop(); } catch (e) {} h.g.gain.setTargetAtTime(0, now(), 0.04); later(400, () => { try { h.g.disconnect(); } catch (e) {} VOICES.delete(h); }); }
  BO.noteOn = function (deg, oct = 0, vel = 0.8, o = {}) {
    if (!A.ctx) return null;
    const inst = o.inst || S.inst, L = sc().length;
    let f = BO.freqOf(deg, oct);
    if (S.possession > 0.02) f *= Math.pow(2, (rnd(-1, 1) * S.possession * 0.6) / 12);
    const pan = o.pan != null ? o.pan : (((((deg % L) + L) % L) / L) * 0.9 - 0.45) * (1 - 0.3 * Math.abs(oct));
    const tr = VTRIM[inst] || 1, g = gn(tr), p = panr(pan); g.connect(p).connect(A.vIn);
    if (S.attack > 0.01 && !o.clone) { const t0 = now(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(tr, t0 + S.attack * 1.5); }
    const main = PLAY[inst](f, vel, g, { deg, oct, path: ornPath(inst, deg, oct, f) });
    const v = S.ensemble > 0.03 && !o.clone && ENSEMBLE[inst] ? ensemble(main, inst, f, vel, g, deg, oct) : main;
    const h = { v, g, inst, deg, oct, f, clone: !!o.clone, t: now() };
    VOICES.add(h);
    if (VOICES.size > 64) { const oldest = [...VOICES].find((x) => !x.dead); if (oldest) killVoice(oldest); }
    emit('note', { deg, oct, f, inst, vel, clone: h.clone, name: BO.degName(deg) });
    if (RK.on && !o.clone) spawnClones(inst, deg, oct, vel, 0, RK.gen);
    return h;
  };
  // RELEASE (2026-12-13): .5 plays each voice's own ending. Below, the note is faded faster on top of it;
  // above, the sound is held and faded slowly over up to 5 s before the voice is told to stop.
  BO.noteOff = function (h) {
    if (!h || h.off) return; h.off = true;
    const r = h.clone ? 0.5 : S.release, t0 = now(), done = (ms) => later(ms, () => { if (!h.dead) { h.dead = true; try { h.g.disconnect(); } catch (e) {} VOICES.delete(h); } });
    if (r > 0.52) {
      const long = (r - 0.5) * 2 * 5; h.g.gain.cancelScheduledValues(t0); h.g.gain.setValueAtTime(h.g.gain.value, t0); h.g.gain.setTargetAtTime(0, t0, long / 3);
      later(long * 1000, () => { try { h.v.stop(); } catch (e) {} }); done((long + (h.v.tail || 2)) * 1000); return;
    }
    try { h.v.stop(); } catch (e) {}
    if (r < 0.48) { const rel = 0.04 + (r / 0.5) * Math.min(1.5, h.v.tail || 2); h.g.gain.cancelScheduledValues(t0); h.g.gain.setValueAtTime(h.g.gain.value, t0); h.g.gain.setTargetAtTime(0, t0, rel / 3); done(rel * 1000 + 200); return; }
    done((h.v.tail || 2) * 1000);
  };
  BO.glide = function (h, deg, oct = 0) {
    if (!h || h.dead || !h.v.glide) return false;
    h.v.glide(BO.freqOf(deg, oct)); h.deg = deg; h.oct = oct;
    emit('note', { deg, oct, f: BO.freqOf(deg, oct), inst: h.inst, vel: 0.5, glide: true, name: BO.degName(deg) });
    return true;
  };
  BO.panic = () => [...VOICES].forEach(killVoice);
  // a scene's own level in dB on top of the output trim (the Nights' NTRIM, measured), gliding over a second
  BO.setLevel = (db) => { S.levelDb = clamp(db || 0, -12, 12); if (A.trim) at(A.trim.gain, OUT_TRIM * Math.pow(10, S.levelDb / 20), 0.4); };

  /* ---------------- Raktabija: every drop of blood spawns a clone --------- */
  const RK = (BO.rakta = { on: false, fert: 0.55, cap: 40, gen: 0, live: 0 });
  function spawnClones(inst, deg, oct, vel, depth, gen) {
    if (depth > 3) return;
    const n = 1 + (Math.random() < RK.fert ? 1 : 0);
    for (let k = 0; k < n; k++) {
      later((0.12 + rnd(0.45) + depth * 0.08) * 1000, () => {
        if (!RK.on || gen !== RK.gen || RK.live >= RK.cap) return;
        const nd = deg + pick([-3, -2, -1, 1, 2, 3, 4, 5, -5]);
        const no = clamp(oct + (Math.random() < 0.15 ? 1 : Math.random() < 0.1 ? -1 : 0), -2, 2);
        const h = BO.noteOn(nd, no, vel * 0.62, { inst, clone: true, pan: rnd(-0.9, 0.9) });
        if (!h) return; RK.live++;
        later(rnd(250, 900), () => { BO.noteOff(h); RK.live = Math.max(0, RK.live - 1); });
        if (Math.random() < RK.fert) spawnClones(inst, nd, no, vel * 0.62, depth + 1, gen);
      });
    }
  }
  // Lohasur's Hammer: Dhemni the hammer meets the iron held by Dhemna the tongs.
  // Every blood-clone is struck into sparks and forged back into one.
  function anvil(dest, vel = 1) { metal(rnd(1150, 1350), vel, dest, METAL.anvil); }
  function sparks(dest, n, spread) { const t = now(); for (let k = 0; k < n; k++) { const tt = t + rnd(spread), d = rnd(0.002, 0.01), s = noiseSrc('white'), g = gn(0); s.connect(filt('highpass', rnd(2500, 7000))).connect(g).connect(panr(rnd(-1, 1))).connect(dest); g.gain.setValueAtTime(rnd(0.05, 0.3), tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + d); s.stop(tt + d + 0.01); } }
  function bellows(dest, dur, amp) { const t = now(), n = noiseSrc('brown'), p = noiseSrc('pink'), lp = filt('lowpass', 200, 0.8), g = gn(0); n.connect(lp); p.connect(gn(0.3)).connect(lp); lp.connect(g).connect(dest); lp.frequency.setValueAtTime(200, t); lp.frequency.exponentialRampToValueAtTime(2200, t + dur * 0.4); lp.frequency.exponentialRampToValueAtTime(300, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.001, t + dur); n.stop(t + dur + 0.05); p.stop(t + dur + 0.05); }
  BO.hammer = function () {
    if (!A.ctx) return;
    RK.gen++; RK.live = 0; [...VOICES].filter((h) => h.clone).forEach(killVoice);
    const out = gn(1); out.connect(A.master); out.connect(gn(0.6)).connect(A.revIn);
    bellows(out, 1.6, 1.1);
    [0, 380, 620, 760].forEach((ms, i) => later(ms, () => { anvil(out, i === 3 ? 1 : 0.7); sparks(out, i === 3 ? 40 : 14, 0.35); }));
    later(760, () => { const t = now(), sub = osc('sine', 110), sg = gn(0); sub.frequency.exponentialRampToValueAtTime(32, t + 1.2); sg.gain.setValueAtTime(0.9, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 1.5); sub.connect(sg).connect(out); sub.start(t); sub.stop(t + 1.6); metal(S.root / 2, 0.8, out, METAL.gong); });
    emit('hammer', {});
  };

  /* ---------------- AGYASUR'S FURNACE: drag to stoke, hold to pump the bellows ----
     (same mechanics as the Wormcult Monad dial, re-voiced as an Asur iron smelt) */
  const M = (BO.furnace = BO.monad = { base: 0, hold: false, holdV: 0, R: 0, stage: 0, last: 0 });
  BO.STAGES = ['Ore', 'Charcoal', 'Bellows', 'Fire', 'Iron'];
  BO.STAGE_GODS = ['the red earth', 'Koelasur', 'the twelve brothers', 'Agyasur', 'Lohasur'];
  function buildMonad() {
    A.monLP = filt('lowpass', 150, 1.4); A.monLP.connect(A.mBus);
    A.mon = [1, 2, 3, 4].map((r, k) => {
      const g = gn(0); g.connect(A.monLP);
      const o1 = osc('sawtooth', (S.root / 2) * r), o2 = osc('sine', (S.root / 2) * r); o2.detune.value = k % 2 ? 7 : -7;
      o1.connect(gn(0.6)).connect(panr((k - 1.5) * 0.4)).connect(g); o2.connect(gn(0.8)).connect(g); o1.start(); o2.start();
      return { g, o1, o2, r };
    });
    // bellows: brown-noise roar pumped by a hand-bellows rhythm that quickens as you hold
    const rn = noiseSrc('pink'); A.riserF = filt('bandpass', 300, 3); A.riserG = gn(0);
    A.pump = gn(1); A.pumpO = osc('sine', 0.8); A.pumpD = gn(0); A.pumpO.connect(A.pumpD).connect(A.pump.gain); A.pumpO.start();
    rn.connect(A.riserF).connect(A.pump).connect(A.riserG).connect(A.mBus);
    const roar = noiseSrc('brown'); A.roarF = filt('lowpass', 120, 0.7); A.roarG = gn(0); roar.connect(A.roarF).connect(A.pump); A.roarF.connect(A.roarG).connect(A.mBus);
    A.riserO = osc('sawtooth', S.root); A.riserOG = gn(0); A.riserO.connect(filt('lowpass', 3000)).connect(A.riserOG).connect(A.mBus); A.riserO.start();
  }
  function retuneMonad() { if (A.mon) A.mon.forEach((m) => { at(m.o1.frequency, (S.root / 2) * m.r, 0.3); at(m.o2.frequency, (S.root / 2) * m.r, 0.3); }); }
  M.setBase = (v) => { M.base = clamp(v, 0, 1); };
  M.setHold = (b) => { M.hold = !!b; };
  M.tick = function (dt) {
    M.holdV += ((M.hold ? 1 : 0) - M.holdV) * Math.min(1, dt * (M.hold ? 1.25 : 1.1));
    M.R = Math.max(M.base, M.holdV);
    const st = M.R >= 0.97 ? 4 : Math.min(3, Math.floor(M.R * 4));
    if (st !== M.last) { if (st > M.last) stageUp(st); M.last = st; M.stage = st; emit('stage', { stage: st, name: BO.STAGES[st] }); }
    if (A.ctx && A.mon && BO.ready) {
      const t = now(), R = M.R, hv = M.holdV;
      A.mon.forEach((m, k) => m.g.gain.setTargetAtTime(0.05 * ss(0.02 + k * 0.22, 0.22 + k * 0.22, R), t, 0.15));
      A.monLP.frequency.setTargetAtTime(140 + R * R * 5200, t, 0.12);
      A.riserF.frequency.setTargetAtTime(200 * Math.pow(30, R), t, 0.1);
      A.riserG.gain.setTargetAtTime(hv * 0.11 + R * 0.012, t, 0.1);
      A.riserO.frequency.setTargetAtTime(S.root * Math.pow(2, R * 3), t, 0.1);
      A.riserOG.gain.setTargetAtTime(hv * 0.025, t, 0.1);
      A.pumpO.frequency.setTargetAtTime(0.6 + R * 3.4, t, 0.2); A.pumpD.gain.setTargetAtTime(0.7 * Math.min(1, R * 2), t, 0.2);
      A.roarF.frequency.setTargetAtTime(90 + R * R * 900, t, 0.15); A.roarG.gain.setTargetAtTime(R * 0.35 + hv * 0.25, t, 0.15);
      if (R > 0.55 && Math.random() < dt * R * 6) sparks(A.mBus, 1 + ((R * 4) | 0), 0.1);
      // the furnace fills with ghost strings as it wakes
      if (R > 0.35 && Math.random() < dt * R * R * 14) {
        const L = sc().length, g = gn(1); g.connect(panr(rnd(-0.9, 0.9))).connect(A.mBus);
        pluckString(BO.freqOf((Math.random() * L * 2) | 0, pick([0, 1, 1, 2])), 0.18 + R * 0.25, g, STRING.swarm);
        later(5200, () => { try { g.disconnect(); } catch (e) {} });
      }
    }
    return { R: M.R, stage: M.stage, hold: M.holdV };
  };
  function stageUp(st) {
    if (!BO.ready) return;
    const ratios = [1, 2, 3, 4, 8];
    anvil(A.mBus, 0.4 + st * 0.12); metal(S.root * ratios[st], 0.4, A.mBus, METAL.bell); sparks(A.mBus, 6 + st * 6, 0.3);
    if (st === 4) { // the bloom of iron: tamak thunder, buffalo horn, hammer
      tamak(S.root, 1, A.mBus); later(180, () => tamak(S.root, 0.8, A.mBus));
      metal(S.root / 2, 1, A.mBus, METAL.gong);
      const c = conch(S.root * 2, 0.9, A.mBus); later(2200, () => c.stop());
      [0, 160, 320].forEach((ms) => later(ms, () => anvil(A.mBus, 0.8)));
    }
  }

  /* THE OMEN (2026-12-13): what you hear as the door opens. The bellows breathe once, a low tamak stroke,
     then the buffalo horn swells from far off and the kiln answers with one dark gong. */
  BO.omen = function () {
    if (!A.ctx) return; const out = gn(0.9); out.connect(A.master); out.connect(gn(0.6)).connect(A.revIn);
    bellows(out, 1.6, 0.4);
    later(650, () => tamak(S.root, 0.7, out));
    later(900, () => { const c = conch(S.root, 0.55, out); later(2600, () => c.stop()); });
    later(1500, () => metal(S.root / 2, 0.4, out, METAL.gong));
    later(9000, () => { try { out.disconnect(); } catch (e) {} });
  };

  /* ---------------- 100 chambers ---------------- */
  const FAMILIES = [
    { key: 'furnace', name: 'Asur Furnaces', note: 'The Asur were the first iron smelters of the Chotanagpur hills. Lohasur lives in the fired kiln.', color: '#ff7a1f', rev: [1.8, 4], bright: 0.5, carrier: 96,
      w: { forge: 1, fire: 0.8, crackle: 0.9, rumble: 0.4, chant: 0.2 },
      rooms: ["Lohasur's Kiln", 'Koelasur Charcoal Pit', "Agyasur's Mouth", 'Bellows of the Twelve Brothers', "Dhemna's Tongs", "Dhemni's Hammer", 'Rust-Free Bloom', 'Sal Wood Smoke', 'Netarhat Ore Ridge', 'The Last Smelter'] },
    { key: 'hudur', name: "Hudur Durga's Kingdom", note: 'Mahishasur, called Hudur Durga by the Santal-Asur: the buffalo king, remembered at Dasain.', color: '#ff1f3d', rev: [5, 9], bright: 0.35, carrier: 88,
      w: { tamak: 0.6, chant: 0.7, rumble: 0.5, wind: 0.3, fire: 0.3, gong: 0.15, heart: 0.2 },
      rooms: ["Buffalo King's Court", 'The Horned Throne', 'Dasain Night', 'The Search with Bows', 'Kherwal Gathering', 'Mahisha Soron', 'Hay-Hay Lament', 'Clay Idol River', 'Asur Ganapujo', 'Daityaraj Hall'] },
    { key: 'rakta', name: "Raktabija's Blood Fields", note: 'Every drop of his blood becomes another of him. Here the drops win.', color: '#ff2f6a', rev: [6, 12], bright: 0.28, carrier: 72,
      w: { heart: 1, rumble: 0.8, drip: 0.6, chant: 0.6, water: 0.2, gong: 0.2 },
      rooms: ['The First Drop', 'A Thousand Twins', 'Blood Mirror Lake', 'Red Rain', 'Clone Chorus', 'Seed of Blood', 'Endless Brothers', 'Vein Cavern', 'Crimson Field', 'Raktabija Rising'] },
    { key: 'grove', name: 'Jaher Than · Sacred Grove', note: 'The Sarna grove of sal trees, where Marang Buru, Jaher Era and Moreko-Turuiko are honoured.', color: '#39ff6a', rev: [1.5, 3], bright: 0.6, carrier: 108,
      w: { wind: 0.4, night: 0.5, tamak: 0.3, tumdak: 0.4, chime: 0.2, drip: 0.15 },
      rooms: ['Three Sarjom Trees', "Marang Buru's Peak", "Jaher Era's Shade", 'Moreko-Turuiko', 'Baha Blossom', 'Sohrai Night', 'Karam Branch', 'Sal Flower Rain', 'Manjhi Than', 'Village Spirit Stone'] },
    { key: 'narak', name: 'Narak · Black Horse Realm', note: 'Worshipped by fire: the malevolent horsemen and the winged black horse.', color: '#b06cff', rev: [6, 11], bright: 0.22, carrier: 66,
      w: { hooves: 0.8, fire: 0.6, crackle: 0.6, rumble: 0.9, chant: 0.4, heart: 0.4, wind: 0.3 },
      rooms: ['Black Horse Stable', 'The Malevolent Horsemen', 'Ring of Fire Worship', 'Kilatakuli Gate', 'Scales of Skull Lamps', 'Tatki Tonbo Night', 'Winged Stallion', 'Blood-Drop Moon', 'The Ash Road', "Narak's Throne"] },
    { key: 'purkha', name: 'Purkha · Ancestor Halls', note: 'Ancestors remembered: Pilchu Haram and Pilchu Budhi, Sabar Sai and the twelve Asur brothers.', color: '#f4ecd0', rev: [4, 8], bright: 0.3, carrier: 80,
      w: { chant: 0.8, om: 0.5, drip: 0.3, rumble: 0.4, heart: 0.3, chime: 0.15 },
      rooms: ['Purkha Parab', 'Pilchu Haram & Pilchu Budhi', 'Hihiri Pipiri', "Sabar Sai's Hearth", 'The Twelve Brothers', 'Skeleton Elders', 'Bone Flute Grave', 'Sasandiri Stones', "Grandfather's Snake", 'Voice of Savarni'] },
    { key: 'ulgulan', name: 'Ulgulan · The Great Tumult', note: "Birsa Munda's rising, Sido and Kanhu's Hul, and the dream of Abua Raj: our own rule.", color: '#ffd84a', rev: [1.5, 3.5], bright: 0.55, carrier: 120,
      w: { tamak: 0.9, tumdak: 0.7, wind: 0.4, fire: 0.3, hooves: 0.2, chant: 0.3 },
      rooms: ['Ulihatu', 'Dombari Buru', 'Bow & Arrow March', 'The Sarna Flag', '15 November', 'Hul of 1855', 'Tamak Thunder', 'Rebel Hills', 'Kherwal Drums', 'Abua Raj'] },
    { key: 'ocean', name: 'The Ocean Highway', note: 'For 3,000 years the Indian Ocean bound East Africa and South Asia in trade and shared ritual.', color: '#29f0ff', rev: [3, 6], bright: 0.5, carrier: 128,
      w: { water: 0.9, wind: 0.5, drum: 0.3, chime: 0.3, night: 0.2 },
      rooms: ['Swahili Coast', 'Monsoon Dhow', 'Siddi Drum Circle', 'Spice Hold', 'Mbira Shore', 'Kora Lagoon', 'Indian Ocean Night', 'Pearl Divers', 'Lamu Doorway', 'Two Shores, One Song'] },
    { key: 'hills', name: 'Chotanagpur Wilds', note: 'The plateau: sal forest, waterfalls, elephants, tigers and monsoon paddy.', color: '#c9ff29', rev: [1.5, 3.5], bright: 0.6, carrier: 112,
      w: { night: 0.8, water: 0.5, wind: 0.3, drip: 0.3, tumdak: 0.2 },
      rooms: ['Chotanagpur Plateau', 'Hundru Falls', 'Dalma Elephants', 'The Tiger Rider', 'Monsoon Paddy', 'Firefly Sal Forest', 'Netarhat Sunset', 'Damodar River', 'Rajmahal Hills', 'Peacock Night'] },
    { key: 'cave', name: 'Caves of Bone', note: 'Older than every name: ochre hands, bone flutes, the first fire.', color: '#ffb21f', rev: [5, 10], bright: 0.32, carrier: 92,
      w: { wind: 0.45, rumble: 0.6, drip: 0.9, om: 0.25, chant: 0.1, heart: 0.1 },
      rooms: ['Ossuary Mouth', 'Marrow Gallery', 'Skull Chorus Grotto', 'Dripping Femur Hall', 'Bat Cathedral', 'Lantern of Teeth', 'Hollow Vertebra', 'Ochre Hand Cave', 'Whispering Rib Cage', 'The First Fire'] },
  ];
  BO.FAMILIES = FAMILIES;
  const LAYERS = ['wind', 'rumble', 'water', 'fire', 'om', 'night', 'chant', 'drip', 'crackle', 'bell', 'heart', 'gong', 'chime', 'drum', 'forge', 'hooves', 'tamak', 'tumdak'];
  let seed = 1337; const srand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  BO.CHAMBERS = [];
  FAMILIES.forEach((F, fi) => F.rooms.forEach((name, j) => {
    const w = {}; LAYERS.forEach((k) => { w[k] = F.w[k] ? clamp(F.w[k] * (0.5 + srand()), 0, 1) : 0; });
    if (srand() < 0.35) { const extra = LAYERS[(srand() * LAYERS.length) | 0]; w[extra] = Math.max(w[extra], 0.3); }
    const beat = +(0.5 + (j * 3.5) / 9).toFixed(2); // delta band 0.5–4 Hz
    BO.CHAMBERS.push({ i: fi * 10 + j, n: fi * 10 + j + 1, name, family: F.name, fkey: F.key, color: F.color, note: F.note, w,
      rev: +(F.rev[0] + srand() * (F.rev[1] - F.rev[0])).toFixed(1), bright: clamp(F.bright * (0.7 + srand() * 0.6), 0.1, 0.9),
      beat, carrier: +(F.carrier + j * 2.5).toFixed(1) });
  }));
  // Raktabija Rising belongs to the man himself
  Object.assign(BO.CHAMBERS[29].w, { heart: 0.8, rumble: 0.7, chant: 1, gong: 0.6, fire: 0.5, crackle: 0.6, tamak: 0.4 });
  BO.CHAMBERS[29].rev = 13; BO.CHAMBERS[29].bright = 0.28;

  const LEVEL = { wind: 0.3, rumble: 0.38, water: 0.22, fire: 0.28, om: 0.16, night: 0.035, chant: 0.05 };
  function buildAmbience() {
    const L = (A.L = {}), out = A.ambBus;
    const layer = (name) => { const g = gn(0); g.connect(out); L[name] = g; return g; };
    { const n = noiseSrc('pink'), bp = filt('bandpass', 600, 1.2), lfo = osc('sine', 0.05), p = panr(0), pl = osc('sine', 0.031);
      lfo.connect(gn(450)).connect(bp.frequency); pl.connect(gn(0.7)).connect(p.pan); lfo.start(); pl.start(); n.connect(bp).connect(p).connect(layer('wind')); }
    { const n = noiseSrc('brown'); n.connect(filt('lowpass', 90, 0.9)).connect(gn(1.5)).connect(layer('rumble')); }
    { const n = noiseSrc('pink'), bp = filt('bandpass', 1400, 0.9), sh = A.ctx.createBufferSource(); sh.buffer = A.sh; sh.loop = true; sh.connect(gn(900)).connect(bp.frequency); sh.start();
      n.connect(bp).connect(filt('highpass', 250)).connect(layer('water')); }
    { const n = noiseSrc('brown'); n.connect(filt('bandpass', 700, 0.5)).connect(gn(1.2)).connect(layer('fire')); }
    { const g = layer('om'), inner = gn(0.6), lfo = osc('sine', 0.07); lfo.connect(gn(0.35)).connect(inner.gain); lfo.start(); inner.connect(g);
      A.om = [0.25, 0.5].map((r) => { const o = osc('sine', S.root * r); o.connect(gn(r === 0.25 ? 1 : 0.5)).connect(inner); o.start(); return { o, r }; }); }
    { const g = layer('night'); [[4300, 28, 1.7, -0.6], [4700, 31, 2.3, 0.6]].forEach(([f, am, gate, pn]) => {
        const o = osc('sine', f), g1 = gn(0), g2 = gn(0), sq = osc('square', am), gt = osc('square', gate);
        sq.connect(gn(0.5)).connect(g1.gain); gt.connect(gn(0.5)).connect(g2.gain); o.connect(g1).connect(g2).connect(panr(pn)).connect(g); [o, sq, gt].forEach((x) => x.start()); }); }
    { const g = layer('chant'), src = gn(1), morph = osc('sine', 0.06); morph.start();
      A.chant = [[0.5, -6], [0.5, 6], [0.75, 0], [1, 3], [0.25, 0]].map(([r, d]) => { const o = osc('sawtooth', S.root * r); o.detune.value = d; o.connect(src); o.start(); return { o, r }; });
      [[450, 120, 8], [800, 200, 10], [2800, 80, 12]].forEach(([fc, dep, q]) => { const bp = filt('bandpass', fc, q); morph.connect(gn(dep)).connect(bp.frequency); src.connect(bp).connect(g); }); }
    A.ev = {};
  }
  function retuneAmb() {
    if (A.om) A.om.forEach((x) => at(x.o.frequency, S.root * x.r, 0.5));
    if (A.chant) A.chant.forEach((x) => at(x.o.frequency, S.root * x.r, 0.5));
  }
  function buildBinaural() {
    const m = A.ctx.createChannelMerger(2); A.binL = osc('sine', 100); A.binR = osc('sine', 102);
    A.binL.connect(m, 0, 0); A.binR.connect(m, 0, 1); m.connect(A.binG); A.binL.start(); A.binR.start();
  }
  BO.setChamber = function (i, instant) {
    i = clamp(i | 0, 0, 99); S.chamber = i; const c = BO.CHAMBERS[i];
    if (!A.ctx) { emit('chamber', c); return c; }
    const t = now(), tc = instant ? 0.05 : 1.2;
    Object.keys(LEVEL).forEach((k) => A.L[k].gain.setTargetAtTime(c.w[k] * LEVEL[k], t, tc));
    A.ev = c.w; A.heartNext = 0;
    A.binL.frequency.setTargetAtTime(c.carrier, t, tc); A.binR.frequency.setTargetAtTime(c.carrier + c.beat, t, tc);
    const nx = 1 - A.cvCur; A.cv[nx].buffer = makeIR(c.rev, c.bright, c.fkey);
    A.cvg[nx].gain.setTargetAtTime(1, t, instant ? 0.01 : 0.8); A.cvg[A.cvCur].gain.setTargetAtTime(0, t, instant ? 0.01 : 0.8); A.cvCur = nx;
    emit('chamber', c); return c;
  };

  /* ---------------- scheduler: drone plucks + ambience events ---------------- */
  function tick() {
    if (!A.ctx || A.ctx.state !== 'running') return;
    const t = now();
    if (S.drone && t >= A.droneNext) { // a human tanpura player: never quite the same pluck twice
      const i = A.droneStep % 4, n = A.drone[i];
      n.port.postMessage({ buzz: rnd(0.62, 0.85) });
      n.port.postMessage({ pluck: { freq: droneFreqs()[i], amp: rnd(0.38, 0.55), pos: rnd(0.16, 0.24), tone: rnd(0.38, 0.55) } });
      if (i === 3 && Math.random() < 0.3) A.droneTempo = clamp(A.droneTempo * rnd(0.95, 1.05), 0.85, 1.15);
      A.droneNext = t + [0.95, 0.95, 0.95, 1.6][i] * rnd(0.97, 1.04) * A.droneTempo; A.droneStep++;
    }
    if (S.drone && A.earth && t >= A.earthNext) { // the earth strings breathe: bow speed and weight wander
      A.earthNext = t + rnd(1.2, 3);
      A.earth.forEach((e, k) => { at(e.vel, rnd(0.03, 0.075) * (k ? 0.8 : 1), rnd(0.6, 1.8)); at(e.press, rnd(0.3, 0.75), 1.2); });
    }
    const w = A.ev || {}, aout = A.ambBus;
    if (w.drip && Math.random() < w.drip * 0.22) {
      const f = rnd(1200, 3600), o = osc('sine', f), g = gn(0); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.03);
      g.gain.setValueAtTime(0.13 * w.drip, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); o.connect(g).connect(panr(rnd(-0.9, 0.9))).connect(aout); o.start(t); o.stop(t + 0.08);
    }
    if (w.crackle && Math.random() < w.crackle * 0.8) {
      const n = 1 + ((Math.random() * 4) | 0);
      for (let k = 0; k < n; k++) { const tt = t + rnd(0.08), d = rnd(0.002, 0.012), s = noiseSrc('white'), g = gn(0);
        s.connect(filt('highpass', rnd(1200, 4000))).connect(g).connect(panr(rnd(-0.7, 0.7))).connect(aout);
        g.gain.setValueAtTime(rnd(0.05, 0.35) * w.crackle, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + d); s.stop(tt + d + 0.01); }
    }
    if (w.bell && Math.random() < w.bell * 0.012) { const r = sc(); metal(S.root * pick(r) * pick([2, 4]), rnd(0.15, 0.35) * w.bell, panTo(aout), METAL.bell); }
    if (w.gong && Math.random() < w.gong * 0.004) metal(S.root / 2, 0.35 * w.gong, aout, METAL.gong);
    if (w.chime && Math.random() < w.chime * 0.03) { const r = sc(); metal(S.root * pick(r) * 8, rnd(0.3, 0.8) * w.chime, panTo(aout), METAL.chime); }
    if (w.drum && Math.random() < w.drum * 0.05) tabla(S.root, 0.25 * w.drum, panTo(aout), { deg: pick([0, 3, 3, 5]) });
    if (w.forge && t >= (A.forgeNext || 0)) { // smiths at work: bellows breath, then a run of hammer blows
      A.forgeNext = t + rnd(1.6, 4.5); const p = panTo(aout), lvl = 0.35 * w.forge;
      bellows(p, rnd(0.9, 1.4), 0.5 * w.forge);
      const blows = 2 + ((Math.random() * 4) | 0), gap = rnd(330, 520);
      for (let k = 0; k < blows; k++) later(500 + k * gap, () => { anvil(p, lvl * rnd(0.7, 1)); sparks(p, 5, 0.2); });
    }
    if (w.hooves && t >= (A.hoofNext || 0)) { // a horseman passes in the dark
      A.hoofNext = t + rnd(5, 12); const dir = Math.random() < 0.5 ? -1 : 1, p = panr(-dir); p.connect(aout); p.pan.setValueAtTime(-dir, t); p.pan.linearRampToValueAtTime(dir, t + 4.6);
      for (let k = 0; k < 14; k++) [0, 0.09, 0.17].forEach((o2, j) => later((k * 0.33 + o2) * 1000, () => { const g = gn(0.5 * w.hooves * (1 - Math.abs(k - 7) / 9)); g.connect(p); drumHit(g, 220 - j * 30, 120, 0.6, 0.06); skin(g, 900, 0.03, 0.35); }));
    }
    if (w.tamak && t >= (A.tamakNext || 0)) { const beat = 0.62; A.tamakNext = t + beat * (Math.random() < 0.25 ? 2 : 1); if (Math.random() < 0.85) tamak(S.root, rnd(0.18, 0.36) * w.tamak, panTo(aout)); }
    if (w.tumdak && Math.random() < w.tumdak * 0.07) tumdak(S.root, 0.35 * w.tumdak, panTo(aout), { deg: (Math.random() * 7) | 0 });
    if (w.heart && t >= (A.heartNext || 0)) {
      A.heartNext = t + 1.05; [[0, 0.32], [0.28, 0.22]].forEach(([dt, a]) => { const o = osc('sine', 58), g = gn(0), tt = t + dt;
        o.frequency.setValueAtTime(58, tt); o.frequency.exponentialRampToValueAtTime(34, tt + 0.12); g.gain.setValueAtTime(a * w.heart, tt); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.18);
        o.connect(g).connect(aout); o.start(tt); o.stop(tt + 0.2); });
    }
  }
  function panTo(dest) { const p = panr(rnd(-0.8, 0.8)); p.connect(dest); return p; }

  /* ---------------- settings ---------------- */
  BO.set = function (k, v) {
    S[k] = v; if (!A.ctx) return;
    switch (k) {
      case 'possession': setPossession(v); break;
      case 'space': at(A.vRev.gain, v); break;
      case 'echo': at(A.vDl.gain, v); A.fbL.gain.value = A.fbR.gain.value = 0.25 + v * 0.35; break;
      case 'vol': at(A.master.gain, v); break;
      case 'voiceVol': at(A.vOut.gain, v); break;
      case 'droneVol': case 'drone':
        at(A.droneBus.gain, S.drone ? S.droneVol : 0, 0.3);
        if (k === 'drone' && A.earth) { A.earthNext = 0; if (!S.drone) A.earth.forEach((e) => at(e.vel, 0, 0.15)); }
        break;
      case 'ambVol': at(A.ambBus.gain, v); break;
      case 'tone': at(A.vTone.frequency, toneHz(v), 0.05); break;
      case 'deltaVol': at(A.binG.gain, v * 0.3, 0.3); break;
      case 'root': case 'scale': retuneDrone(); retuneTaraf(); retuneMonad(); retuneAmb(); at(A.pRingOsc.frequency, S.root * 0.5 * PHI); break;
    }
  };
  BO.level = function () {
    if (!A.an) return 0; A.an.getFloatTimeDomainData(A.tbuf); let s = 0; for (let i = 0; i < 2048; i += 4) s += A.tbuf[i] * A.tbuf[i];
    return clamp(Math.sqrt(s / 512) * 4, 0, 1);
  };
  BO.spectrum = function () { if (!A.an) return null; A.an.getByteFrequencyData(A.fbuf); return A.fbuf; };
})();
