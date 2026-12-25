/* Satin sheet in WebGL. The wind curls it off the screen (exit) or lays it back over (enter). */
(function () {
  'use strict';

  var VS = [
    'precision highp float;',
    'attribute vec2 aUv;',
    'uniform float uTime, uWind, uEnter, uExit, uAspect, uShadow;',
    'uniform vec3 uPtr;',
    'uniform vec2 uShift;',
    'varying vec2 vUv; varying vec3 vN; varying vec3 vT; varying float vZ;',
    'const float PI = 3.14159265;',
    'const float S = 1.14;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123); }',
    'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);',
    '  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x), mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x), u.y); }',
    'float gLift = 0.0;',
    'vec3 curl(vec3 P, vec2 n, float ex){',
    '  if (ex <= 0.0) return P;',
    '  float aMax = uAspect*S*abs(n.x) + S*abs(n.y);',
    '  float R = 0.21;',
    '  float f = mix(-aMax - 0.08, aMax + PI*R + 0.35, ex);',
    '  float a = dot(P.xy, n);',
    '  float d = f - a;',
    '  if (d <= 0.0) return P;',
    '  float th = d / R;',
    '  gLift = clamp(th / PI, 0.0, 1.0);',
    '  float along, lift;',
    '  if (th < PI) { along = f - R*sin(th); lift = R*(1.0 - cos(th)); }',
    '  else { along = f + (d - PI*R); lift = 2.0*R; }',
    '  vec2 side = vec2(-n.y, n.x);',
    '  float s = dot(P.xy, side);',
    '  float k = clamp(th*0.4, 0.0, 1.0);',
    '  P.xy += n * (along - a);',
    '  P.xy += side * 0.1*sin(th*1.1 + uTime*2.4 + s*1.3)*k;',
    '  P.z += lift + 0.07*sin(s*6.0 + uTime*4.2 + th*2.0)*k + 0.035*sin(s*13.0 - uTime*5.5)*k;',
    '  return P;',
    '}',
    'vec3 surf(vec2 uv){',
    '  float t = uTime;',
    '  vec2 p = (uv*2.0 - 1.0) * vec2(uAspect, 1.0) * S;',
    '  float z = 0.072*sin(p.x*7.0 + 1.7*sin(p.y*1.5 + t*0.55) + t*0.7)',
    '          + 0.026*sin(p.x*15.0 - p.y*3.0 + t*1.4 + 2.6*noise(p*1.4 + t*0.2))',
    '          + 0.046*sin(p.y*2.6 + p.x*2.3 - t*1.05)',
    '          + 0.060*(noise(p*2.2 + vec2(t*0.26, -t*0.19)) - 0.5);',
    '  z *= 0.72 + 1.3*uWind;',
    '  vec3 P = vec3(p, z);',
    '  P.x += 0.018*sin(p.y*6.0 + t*1.15)*(0.35 + uWind);',
    '  float dp = dot(p - uPtr.xy, p - uPtr.xy);',
    '  P.z += uPtr.z * 0.12 * exp(-dp*16.0) * (1.0 + 0.35*sin(sqrt(dp)*36.0 - t*9.0));',
    '  vec2 n = normalize(vec2(0.78, 0.62));',
    '  if (uEnter < 1.0) P = curl(P, -n, 1.0 - uEnter);',
    '  else P = curl(P, n, uExit);',
    '  return P;',
    '}',
    'void main(){',
    '  vec3 P = surf(aUv);',
    '  float lifted = gLift;',
    '  float persp = 1.0 / (1.0 - clamp(P.z, -0.5, 0.75)*0.2);',
    '  gl_Position = vec4(P.xy / vec2(uAspect, 1.0) * persp + uShift, -(P.z*0.45 + lifted*0.5), 1.0);',
    '  if (uShadow > 0.0) return;',
    '  float e = 0.0035;',
    '  vec3 du = surf(aUv + vec2(e, 0.0)) - P;',
    '  vec3 dv = surf(aUv + vec2(0.0, e)) - P;',
    '  vN = normalize(cross(du, dv));',
    '  vT = normalize(du);',
    '  vUv = aUv; vZ = P.z;',
    '}'
  ].join('\n');

  var FS = [
    'precision highp float;',
    'varying vec2 vUv; varying vec3 vN; varying vec3 vT; varying float vZ;',
    'uniform vec3 uBase, uDeep, uHi, uInk, uBack, uBackDeep;',
    'uniform sampler2D uLogo; uniform float uLogoAmt, uShadow;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }',
    'void main(){',
    '  if (uShadow > 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, uShadow); return; }',
    '  bool front = gl_FrontFacing;',
    '  vec3 N = normalize(vN);',
    '  if (N.z < 0.0) N = -N;',
    '  vec3 V = vec3(0.0, 0.0, 1.0);',
    '  vec3 L = normalize(vec3(-0.62, 0.42, 0.6));',
    '  vec3 L2 = normalize(vec3(0.72, -0.3, 0.45));',
    '  float ndl = dot(N, L);',
    '  float diff = pow(clamp((ndl + 0.22)/1.22, 0.0, 1.0), 1.5);',
    '  vec3 T = normalize(vT - N*dot(vT, N));',
    '  float TH = dot(T, normalize(L + V));',
    '  float sp = pow(max(0.0, 1.0 - TH*TH), 36.0) * smoothstep(0.05, 0.85, ndl);',
    '  float TH2 = dot(T, normalize(L2 + V));',
    '  float sp2 = pow(max(0.0, 1.0 - TH2*TH2), 8.0) * smoothstep(-0.2, 0.6, dot(N, L2));',
    '  float nh = pow(max(0.0, dot(N, normalize(L + V))), 26.0);',
    '  float fr = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.0);',
    '  vec3 base = front ? uBase : uBack;',
    '  vec3 col = mix(front ? uDeep : uBackDeep, base, diff);',
    '  col += uHi * (sp*0.26 + nh*0.5);',
    '  col += base * sp2 * (front ? 0.5 : 0.25);',
    '  col += uHi * fr * 0.12;',
    '  col *= 0.84 + 0.16*smoothstep(-0.13, 0.13, vZ);',
    '  if (uLogoAmt > 0.0 && front) {',
    '    float m = texture2D(uLogo, vUv).a * uLogoAmt;',
    '    vec3 ink = uInk*(0.66 + 0.46*diff) + uHi*nh*0.3;',
    '    col = mix(col, ink, m);',
    '  }',
    '  if (!front) col *= 0.9;',
    '  col += (hash(floor(vUv*vec2(900.0, 1700.0))) - 0.5)*0.028;',
    '  col = col / (1.0 + max(col - 0.86, 0.0));',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('silk shader', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  window.createSilk = function (canvas) {
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, stencil: true });
    if (!gl) return null;
    var vs = compile(gl, gl.VERTEX_SHADER, VS), fs = compile(gl, gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('silk link', gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);

    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var NX = small ? 96 : 140, NY = small ? 176 : 180;
    var uv = new Float32Array((NX + 1) * (NY + 1) * 2), k = 0, i, j;
    for (j = 0; j <= NY; j++) for (i = 0; i <= NX; i++) { uv[k++] = i / NX; uv[k++] = j / NY; }
    var idx = new Uint16Array(NX * NY * 6); k = 0;
    for (j = 0; j < NY; j++) for (i = 0; i < NX; i++) {
      var a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1;
      idx[k++] = a; idx[k++] = b; idx[k++] = c; idx[k++] = b; idx[k++] = d; idx[k++] = c;
    }
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'aUv');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    ['uTime', 'uWind', 'uEnter', 'uExit', 'uAspect', 'uPtr', 'uShift', 'uBase', 'uDeep', 'uHi', 'uInk', 'uLogo', 'uLogoAmt', 'uShadow', 'uBack', 'uBackDeep']
      .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U.uLogo, 0);

    var aspect = 1;
    return {
      resize: function () {
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        aspect = w / Math.max(h, 1);
        return aspect;
      },
      setLogo: function (src) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      },
      draw: function (st) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        gl.uniform1f(U.uAspect, aspect);
        gl.uniform1f(U.uTime, st.time);
        gl.uniform1f(U.uWind, st.wind);
        gl.uniform1f(U.uEnter, st.enter);
        gl.uniform1f(U.uExit, st.exit);
        gl.uniform3f(U.uPtr, st.ptr[0] * aspect, st.ptr[1], st.ptr[2]);
        gl.uniform3fv(U.uBase, st.color.base);
        gl.uniform3fv(U.uDeep, st.color.deep);
        gl.uniform3fv(U.uHi, st.color.hi);
        gl.uniform3fv(U.uInk, st.color.ink);
        gl.uniform3fv(U.uBack, st.color.back);
        gl.uniform3fv(U.uBackDeep, st.color.backDeep);
        gl.uniform1f(U.uLogoAmt, st.logo);

        /* soft cast shadow on the photograph underneath, each pixel once */
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.enable(gl.STENCIL_TEST);
        gl.stencilFunc(gl.NOTEQUAL, 1, 0xff);
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
        gl.uniform1f(U.uShadow, 0.3);
        gl.uniform2f(U.uShift, 0.05 / Math.max(aspect, 0.6), -0.045);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);

        gl.disable(gl.STENCIL_TEST);
        gl.disable(gl.BLEND);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.uniform1f(U.uShadow, 0.0);
        gl.uniform2f(U.uShift, 0, 0);
        gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
      }
    };
  };
})();
