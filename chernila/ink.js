/* Чернила: один лист, один шейдер. Лист складывается, пятно растёт по карте растекания и расступается. */
(function () {
  'use strict';
  var VERT = '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  var FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes, uOrg, uPar, uSeed;
uniform float uS, uFold, uSide, uGo, uGc, uWave, uPool, uTime, uWet, uHw, uMode, uMir, uFigOn;
uniform vec3 uA1, uA2, uTable;
uniform vec4 uFig;            /* axis x in the picture, top, width, height (in screen heights) */
uniform sampler2D tMap, tFig, tNoise, tUser, tUserCol;
const vec3 PAPER = vec3(.905, .915, .932);

float tile(vec2 m, float i) {
  float u = clamp(m.x / uHw, .002, .998);
  return texture(tMap, vec2((u + i) / 3., clamp(m.y, .001, .999))).r;
}
void main() {
  vec2 px = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y, hs = asp * .5, v = 1. - px.y, X = (px.x - .5) * asp, shade = 1.;
  /* the sheet closes like wings around its centre fold */
  if (uFold > .0005) {
    float D = 1.7, c = cos(uFold), s = sin(uFold), ax = abs(X);
    float q = ax * D / (c * D + ax * s);
    float k = (D - q * s) / D;
    v = .5 + (v - .5) * k;
    if (q > hs || v < 0. || v > 1.) {
      float near = exp(-max(q - hs, 0.) * 5.);
      o = vec4(pow(uTable * (.92 - .35 * near * s), vec3(1. / 2.2)), 1.);
      return;
    }
    shade = X < 0. ? 1. - .55 * s : 1. - .22 * s;
    X = sign(X) * q;
  }
  vec2 p = vec2(X, v) / uS;
  vec2 m = vec2(abs(p.x), p.y);

  vec3 n0 = texture(tNoise, m * .55 + uSeed).rgb;
  vec3 n1 = texture(tNoise, m * 1.7 + uSeed.yx + .31).rgb;
  vec3 n2 = texture(tNoise, m * 6.3 + uSeed).rgb;
  float grit = (n2.b - .5) * .030 + (n1.b - .5) * .022;

  /* wings */
  float br = sin(uTime * .8) * .5 + sin(uTime * .47 + 1.7) * .5;
  vec2 w = m + (n1.rg - .5) * .010;
  w.x *= 1. + .012 * br * smoothstep(0., .3, m.x);
  w.x += uPar.x * .4 * sign(X); w.y += uPar.y * .5;
  float off = max(m.x - uHw * .97, 0.) * 9.;
  float T = tile(w, 0.) * 1.25 + off;
  float C = tile(m + (n1.rg - .5) * .008, 1.) * 1.25 + off;
  float tone = tile(w, 2.);
  float fB = uGo - T + grit;
  if (uGo < .001) fB = -1.;

  vec2 fp = p - uPar;
  vec2 uv = vec2(fp.x / uFig.z + uFig.x, (fp.y - uFig.y) / uFig.w);
  vec2 cu = clamp(uv, .001, .999);
  float inF = step(.0, uv.x) * step(uv.x, 1.) * step(.0, uv.y) * step(uv.y, 1.) * uFigOn;
  vec4 t = texture(tFig, cu), soft = textureLod(tFig, cu, 5.5) * inF;

  /* the opening wave: ink steps back from the place that was touched */
  float r = distance(m, vec2(abs(uOrg.x), uOrg.y)) + (n0.r - .5) * .42 + (n1.g - .5) * .10 + (n2.b - .5) * .03;
  float past = uWave - r;
  float fC = uGc - C + grit;
  if (uGc < .001 || (uSide > .5 && X > -.012 + (n1.r - .5) * .03)) fC = -1.;
  float fF = min(fC, -past);
  /* and carries her out in a running rim */
  float rimW = .045 * smoothstep(.15, .6, soft.a) * step(.0, uWave);
  fF = max(fF, rimW - abs(past + rimW * .4) - .002);

  /* pool at the foot of the sheet, it climbs up the clothes */
  float prof = (texture(tNoise, vec2(m.x * .42, .37) + uSeed).r - .5) * .17 + (n1.g - .5) * .075 + (n2.g - .5) * .02;
  float fP = p.y - uPool + prof - m.x * m.x * .10 * step(.45, hs);

  float fPb = fP + .20 * smoothstep(1.25, .95, uPool);   /* the pool stands higher behind her than in front */
  float f = max(max(fB, fF), fPb), fo = max(fF, fP - (n1.g - .5) * .045 - (n2.g - .5) * .02);   /* calmer edge in front: no crumbs on skin */
  vec3 a1 = uA1, a2 = uA2;

  if (uMode > .5) {
    vec2 q0 = vec2(p.x, p.y) + (n1.rg - .5) * vec2(sign(p.x), 1.) * .012;
    vec2 st = vec2(X / asp + .5, v) + (n1.rg - .5) * vec2(sign(X), 1.) * vec2(.02 / asp, .02);
    vec2 sm = vec2(1. - st.x, st.y);
    float a = texture(tUser, st).r, b = texture(tUser, sm).r * uMir;
    float u = max(a, b);
    vec4 cc = texture(tUserCol, a >= b ? st : sm);
    vec3 col = cc.rgb / max(cc.a, .02);
    a1 = -log(clamp(pow(col, vec3(2.2)), .003, 1.)); a2 = a1 * vec3(.75, .9, 1.15);
    f = (u - .30) * .32 + grit * .9 + (n1.r - .5) * .05 * smoothstep(.0, .3, u);
    f = mix(-1., f, smoothstep(.0, .10, u));
    fo = -1.;
  }

  float aa = .0035 + fwidth(f) * .75;
  float ink = smoothstep(-aa, aa, f), inkO = smoothstep(-aa, aa, fo);
  float d0 = max(f, 0.);

  /* pigment: Beer-Lambert, dense rim, second colour pushed to the edge like on wet paper */
  float rim = exp(-d0 / .016), out2 = exp(-d0 / .11);
  float body = smoothstep(.0, .12, fP) * (1. - uMode);
  float mm = clamp((n0.g - .46) * 2.3 + out2 * 1.05 - .42 - smoothstep(-.02, .05, fP) * (1. - uMode) * 1.6, 0., 1.);
  float dens = .50 + .85 * tone + .55 * rim + (n2.b - .5) * .16 + (n1.b - .5) * .25;
  if (uMode > .5) dens = .55 + .8 * n0.r + .5 * rim + (n2.b - .5) * .2;
  dens = mix(dens, max(dens, 1.02 + .22 * n0.r), body);
  vec3 A = mix(a1, a2, mm) * dens;

  /* paper with a centre crease */
  float fib = (texture(tNoise, m * 11. + .5).b - .5) * .030 + (n2.r - .5) * .012;
  float cr = X * uRes.y;
  float crease = exp(-cr * cr / 5.) * -.055 + exp(-(cr - 3.) * (cr - 3.) / 6.) * .03;
  vec3 paper = PAPER * (1. + fib + crease * (1. - ink * .5));
  paper *= mix(1., .985, smoothstep(.0, .6, abs(X)));
  /* water ring around the stain */
  paper *= exp(-a2 * .055 * exp(min(f, 0.) / .020) * step(-.9, f));

  vec3 inkc = paper * exp(-A);

  /* a thin wet lip while the ink is still moving */
  vec2 lip = normalize(vec2(dFdx(f), dFdy(f)) + 1e-6);
  inkc += max(dot(lip, vec2(.6, -.8)), 0.) * exp(-pow((d0 - .007) / .004, 2.)) * uWet * .16;

  vec3 col = mix(paper, inkc, ink);

  /* her */
  float fa = t.a * inF * smoothstep(0., .02, past);
  col = mix(col, pow(t.rgb / max(t.a, .003), vec3(2.2)), fa * (1. - inkO));
  col *= shade;
  o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

  function hex(h) { return [1, 3, 5].map(function (i) { return Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2); }); }
  function absorb(h) { return hex(h).map(function (c) { return -Math.log(Math.max(c, 0.003)); }); }

  window.Ink = function (canvas) {
    var gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    var U = {}; for (var i = 0, n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i < n; i++) { var q = gl.getActiveUniform(pr, i).name; U[q] = gl.getUniformLocation(pr, q); }
    ['tMap', 'tFig', 'tNoise', 'tUser', 'tUserCol'].forEach(function (k, i) { gl.uniform1i(U[k], i); });

    function tex(src, opt) {
      opt = opt || {};
      var t = opt.into || gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!opt.premul);
      if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      var w = opt.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, opt.mip && src ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (opt.mip && src) gl.generateMipmap(gl.TEXTURE_2D);
      return t;
    }
    function bind(unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }
    var none = tex(null);
    [0, 1, 2, 3, 4].forEach(function (i) { bind(i, none); });
    var bound = {};
    function use(name, unit, t) { if (bound[name] !== t) { bind(unit, t); bound[name] = t; } }
    var last = {};
    function set1(k, v) { if (last[k] !== v) { gl.uniform1f(U[k], v); last[k] = v; } }

    return {
      gl: gl, tex: tex,
      size: function (w, h) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); } gl.uniform2f(U.uRes, w, h); },
      noise: function (img) { bind(2, tex(img, { repeat: true, mip: true })); },
      user: function (f, c) { bound.tUser = f; bound.tUserCol = c; bind(3, f); bind(4, c); },
      plate: function (p) {
        use('tMap', 0, p.map || none); use('tFig', 1, p.fig || none);
        gl.uniform3fv(U.uA1, absorb(p.c1)); gl.uniform3fv(U.uA2, absorb(p.c2)); gl.uniform3fv(U.uTable, hex(p.table || p.c1));
        gl.uniform4fv(U.uFig, p.rect || [0.5, 0, 1, 1]); gl.uniform2f(U.uSeed, p.seed * 0.137 % 1, p.seed * 0.291 % 1);
      },
      draw: function (s) {
        ['uS', 'uFold', 'uSide', 'uGo', 'uGc', 'uWave', 'uPool', 'uTime', 'uWet', 'uHw', 'uMode', 'uMir', 'uFigOn'].forEach(function (k) { set1(k, s[k]); });
        gl.uniform2f(U.uOrg, s.org[0], s.org[1]); gl.uniform2f(U.uPar, s.par[0], s.par[1]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  };
})();
