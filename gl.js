/* BONE ORCHESTRA — living photo. Renders the altar photograph through one WebGL shader:
   depth parallax, skull push, eyes that look, heat haze, red bloom, chromatic glitch, Iron flood, grain.
   AltarGL.init(canvas, img) -> renderer or null (no WebGL); renderer.draw(u) each frame. */
(function () {
  'use strict';
  const VS = `attribute vec2 a; varying vec2 vUv; void main(){ vUv = vec2(a.x*.5+.5, .5-a.y*.5); gl_Position = vec4(a,0.,1.); }`;
  const FS = `precision highp float;
  uniform sampler2D T; uniform vec2 res; uniform float t, R, lvl, push, glitch, iron, breath, beat;
  uniform vec2 par, look; varying vec2 vUv;
  uniform float dark, mist, idle; uniform vec3 tint;
  const vec2 IMG = vec2(2000.,1114.);
  float ell(vec2 p, vec2 c, vec2 r){ return 1. - smoothstep(.55, 1., length((p-c)/r)); }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x), mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.3); a *= .5; } return s; }
  float depth(vec2 p){
    float d = smoothstep(560., 680., p.y) * .6;                       // control panel + keyboard
    d = max(d, ell(p, vec2(950.,430.), vec2(320.,330.)));              // skull and crown
    d = max(d, ell(p, vec2(570.,700.), vec2(270.,200.)) * .85);        // left hand
    d = max(d, ell(p, vec2(1400.,620.), vec2(270.,210.)) * .85);       // right hand
    return d;
  }
  void main(){
    vec2 C = IMG*.5, p = vUv*IMG;
    p = C + (p - C) / (1. + breath);
    p -= par * depth(p);
    vec2 S = vec2(950.,470.); float sk = ell(p, S, vec2(340.,370.));
    p = S + (p - S) / (1. + push*.09*sk);
    vec2 e0 = vec2(868.,358.), e1 = vec2(1040.,353.);
    p -= look * 7. * (1. - smoothstep(9., 26., length(p-e0)));
    p -= look * 7. * (1. - smoothstep(9., 26., length(p-e1)));
    float hz = R * smoothstep(950., 250., p.y) * ell(p, vec2(950.,360.), vec2(560.,640.));
    p.x += (sin(p.y*.06 - t*7.)*3. + sin(p.y*.13 + t*4.)*1.6) * hz;
    p.y += sin(p.x*.05 + t*5.) * 1.6 * hz;
    if (glitch > .01) { float row = floor(p.y/16.); float n = hash(vec2(row, floor(t*24.))); if (n < glitch*.55) p.x += (n - .25) * 160. * glitch; }
    vec2 uv = p / IMG;
    float ca = 1.2 + glitch*16. + R*1.8;
    vec3 col = vec3(texture2D(T, uv + vec2(ca,0.)/IMG).r, texture2D(T, uv).g, texture2D(T, uv - vec2(ca,0.)/IMG).b);
    vec3 b = vec3(0.);
    for (int i = 0; i < 12; i++) {
      float a = float(i) * .5236 + .26; float rr = i < 6 ? 11. : 26.;
      vec3 s = texture2D(T, uv + vec2(cos(a), sin(a)) * rr / IMG).rgb;
      float red = max(0., s.r - max(s.g, s.b)*.85 - .22); float br = max(0., dot(s, vec3(.333)) - .7);
      b += vec3(red*1.3 + br, red*.12 + br*.9, red*.16 + br*.8);
    }
    col += b / 12. * (.8 + lvl*1.8 + R*1.4);
    col += vec3(.38,.06,.02) * R * sk * .55;
    col = mix(col, vec3(col.r*1.25 + .12, col.g*.3, col.b*.28), iron*.75);
    float v = length((vUv - .5) * vec2(1., .82));
    // THE NIGHT LAYER (2026-12-13): the furnace light flickers, the edges go moon-cold, each Night tints the dark,
    // and smoke rolls low over the altar, warmed from below when the furnace burns.
    float lum = dot(col, vec3(.299,.587,.114));
    float fl = 1. + (vnoise(vec2(t*7.3, 1.7)) - .5) * .07 + (vnoise(vec2(t*1.9, 5.1)) - .5) * .05;
    col *= mix(1., fl, .6 + R*.4);
    col = mix(col, vec3(lum) * vec3(.72,.84,1.12), smoothstep(.32, .78, v) * .55);
    col += tint * (1. - smoothstep(0., .42, lum)) * .3;
    vec2 q = p / IMG;
    vec2 wq = vec2(q.x*2.6 + t*.03, q.y*4.2 - t*.01);
    wq += vec2(fbm(wq + vec2(t*.05, 0.)), fbm(wq + vec2(5.2, 1.3 - t*.04))) * 1.3;
    float sm = fbm(wq);
    float band = smoothstep(.5, 1.05, q.y) + smoothstep(.3, 0., q.x) * .45 + smoothstep(.7, 1., q.x) * .45;
    float sAmt = clamp(mist * band * smoothstep(.36, .78, sm) * 1.7, 0., .6);
    vec3 sCol = mix(vec3(.2,.22,.27), vec3(.6,.24,.1), R*.8) + tint * .6;
    col += (sCol - col * .35) * sAmt;
    col *= 1. - smoothstep(.42, .86, v) * (.5 + .12*beat);
    col *= 1. - idle * .16;
    // the door: everything sinks into black but the eyes
    float eyes = max(1. - smoothstep(8., 60., length(p - e0)), 1. - smoothstep(8., 60., length(p - e1)));
    col *= mix(1., .045 + eyes * .9, dark);
    col += (hash(vUv*res + fract(t*7.)*91.) - .5) * .055;
    gl_FragColor = vec4(col, 1.);
  }`;
  function compile(gl, type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; } return s; }
  window.AltarGL = {
    init(canvas, img) {
      let gl = null;
      try { gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
      if (!gl) return null;
      const vs = compile(gl, gl.VERTEX_SHADER, VS), fs = compile(gl, gl.FRAGMENT_SHADER, FS); if (!vs || !fs) return null;
      const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return null; }
      gl.useProgram(pr);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); } catch (e) { console.error(e); return null; }
      const U = {}; ['T', 'res', 't', 'R', 'lvl', 'push', 'glitch', 'iron', 'breath', 'beat', 'par', 'look', 'dark', 'mist', 'idle', 'tint'].forEach((n) => (U[n] = gl.getUniformLocation(pr, n)));
      gl.uniform1i(U.T, 0);
      return {
        draw(u) {
          const d = Math.min(1.5, devicePixelRatio || 1), r = canvas.getBoundingClientRect(), W = Math.max(2, Math.round(r.width * d)), H = Math.max(2, Math.round(r.height * d));
          if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
          gl.viewport(0, 0, W, H);
          gl.uniform2f(U.res, W, H); gl.uniform1f(U.t, u.t); gl.uniform1f(U.R, u.R); gl.uniform1f(U.lvl, u.lvl); gl.uniform1f(U.push, u.push);
          gl.uniform1f(U.glitch, u.glitch); gl.uniform1f(U.iron, u.iron); gl.uniform1f(U.breath, u.breath); gl.uniform1f(U.beat, u.beat);
          gl.uniform2f(U.par, u.par[0], u.par[1]); gl.uniform2f(U.look, u.look[0], u.look[1]);
          gl.uniform1f(U.dark, u.dark || 0); gl.uniform1f(U.mist, u.mist || 0); gl.uniform1f(U.idle, u.idle || 0);
          const ti = u.tint || [0, 0, 0]; gl.uniform3f(U.tint, ti[0], ti[1], ti[2]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        },
      };
    },
  };
})();
