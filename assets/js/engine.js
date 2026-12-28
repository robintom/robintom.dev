// A small WebGL2 renderer for the characters: skinned meshes with shell fur, instanced feathers, tubes, eyes and rigid parts.
// World units are CSS pixels, y up. One directional key light casts a soft shadow map.
const MODELS = {};
const V3 = {
  add: (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
};
const M4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], s: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  chain: (...m) => m.reduce(M4.mul),
  // Apply m about a pivot
  at: (p, m) => M4.chain(M4.t(...p), m, M4.t(-p[0], -p[1], -p[2])),
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
  // Rotation taking unit vector a to unit vector b
  arc(a, b) { const c = V3.cross(a, b), d = V3.dot(a, b), k = 1 / (1 + Math.max(-.9999, d)), [x, y, z] = c; return [d + x * x * k, x * y * k + z, x * z * k - y, 0, x * y * k - z, d + y * y * k, y * z * k + x, 0, x * z * k + y, y * z * k - x, d + z * z * k, 0, 0, 0, 0, 1]; },
  axes: (x, y, z, o) => [...x, 0, ...y, 0, ...z, 0, ...o, 1],
};
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

const GL_COMMON = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uniform mat4 uVP, uLP; uniform float uDepth;`;
const GL_LIGHT = `
in vec3 vW; out vec4 o;
uniform sampler2DShadow uShadow; uniform vec3 uKey, uKeyC, uSky, uGround, uRimC, uEye; uniform float uTexel, uMaskOn; uniform sampler2D uMask; uniform vec4 uMaskR; uniform float uExpo,uDust,uSnow; uniform vec3 uSnowC;
float hash(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float shadow(vec3 n){vec4 q=uLP*vec4(vW+n*uTexel*2.2,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1))))return 1.;float s=0.;float a=hash(vW)*6.28;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
 vec2 k[5]=vec2[5](vec2(0),vec2(.9,.3),vec2(-.4,.85),vec2(-.8,-.5),vec2(.35,-.9));for(int i=0;i<5;i++)s+=texture(uShadow,vec3(c.xy+R*k[i]*2.6/1024.,c.z-.0035));return s/5.;}
// Letters can hide a character part that is behind them
void occlude(){if(uMaskOn>.5&&vW.z<0.){vec2 m=(vW.xy/(1.-vW.z/uEye.z)-uMaskR.xy)/uMaskR.zw;if(texture(uMask,vec2(m.x,1.-m.y)).a>.5)discard;}}
vec3 light(vec3 n,vec3 v,vec3 c,float ao,float sh,float wrap,float gloss,float spec){
 float d=dot(n,uKey),dif=max(0.,(d+wrap)/(1.+wrap));dif*=mix(sh,1.,.12);
 vec3 amb=mix(uGround,uSky,n.y*.5+.5)*ao; float rim=pow(1.-max(dot(n,v),0.),3.)*max(0.,.55+.6*n.x+.35*n.y);
 vec3 h=normalize(uKey+v); float s=pow(max(dot(n,h),0.),gloss)*spec*sh;
 return c*(uKeyC*dif+amb)+uRimC*rim*(.25+.75*c)*ao+uKeyC*s;}
vec4 tone(vec3 c){c*=uExpo;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}`;

class Renderer {
  constructor(cv, { shadow = 1024 } = {}) {
    const gl = this.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 is not available');
    this.cv = cv; this.scale = Math.min(2, devicePixelRatio || 1); this.slow = 0; this.progs = {}; this.set = {}; this.layers = 18;
    const d = this.dtex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, d); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, shadow, shadow);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.ss = shadow;
    // Colour-only stand-in so a sampler never reads the depth texture while it is being written
    this.dummy = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.dummy); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    this.mask = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.maskOn = 0; this.maskR = [0, 0, 1, 1]; this.eye = [0, 0, 900];
  }
  prog(name, vs, fs) {
    const gl = this.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, GL_COMMON + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(name + ': ' + gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, GL_LIGHT + fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), n = a.name.replace('[0]', ''); u[n] = [gl.getUniformLocation(p, a.name), a.type, a.size]; }
    return this.progs[name] = { p, u };
  }
  use(name, vals = {}) { const gl = this.gl, q = this.progs[name]; if (this.cur !== q) { gl.useProgram(q.p); this.cur = q; this.uni(this.frameU); } this.uni(vals); return q; }
  uni(vals) { const gl = this.gl, u = this.cur.u; for (const k in vals) { const s = u[k]; if (!s) continue; const v = vals[k], [l, t] = s;
    t === gl.FLOAT ? gl.uniform1f(l, v) : t === gl.FLOAT_VEC2 ? gl.uniform2fv(l, v) : t === gl.FLOAT_VEC3 ? gl.uniform3fv(l, v) : t === gl.FLOAT_VEC4 ? gl.uniform4fv(l, v) : t === gl.FLOAT_MAT4 ? gl.uniformMatrix4fv(l, false, v) : gl.uniform1i(l, v); } }
  buf(data, target = this.gl.ARRAY_BUFFER, usage = this.gl.STATIC_DRAW) { const b = this.gl.createBuffer(); this.gl.bindBuffer(target, b); this.gl.bufferData(target, data, usage); return b; }
  // attrs: [location, size, type, normalized, stride, offset, divisor, integer]
  vao(list, index) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [b, attrs] of list) { gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [l, n, t, norm, st, off, div, int] of attrs) { gl.enableVertexAttribArray(l); int ? gl.vertexAttribIPointer(l, n, t, st, off) : gl.vertexAttribPointer(l, n, t, norm, st, off); if (div) gl.vertexAttribDivisor(l, div); } } if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return v; }

  /* ---- skinned mesh with fur shells ---- */
  model(m) {
    const gl = this.gl, raw = Uint8Array.from(atob(m.data), c => c.charCodeAt(0)), vb = this.buf(raw.subarray(0, m.n * 28)), ib = this.buf(raw.subarray(m.n * 28), gl.ELEMENT_ARRAY_BUFFER);
    const S = gl.SHORT, B = gl.BYTE, U = gl.UNSIGNED_BYTE, vao = this.vao([[vb, [[0, 3, S, false, 28, 0], [1, 4, B, true, 28, 8], [2, 4, B, true, 28, 12], [3, 4, U, true, 28, 16], [4, 4, U, false, 28, 20, 0, 1], [5, 4, U, true, 28, 24]]]], ib);
    if (!this.progs.fur) this.prog('fur', `
layout(location=0) in vec3 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aF; layout(location=3) in vec4 aC; layout(location=4) in uvec4 aB; layout(location=5) in vec4 aW;
uniform mat4 uB[20]; uniform float uMS,uLen,uLayers,uPuff,uComb,uSkin; out vec3 vW,vR,vN,vF,vC; out float vH,vA,vL,vX;
void main(){vec3 p=aP*uMS;mat4 M=uB[aB.x]*aW.x+uB[aB.y]*aW.y+uB[aB.z]*aW.z+uB[aB.w]*aW.w;mat3 R=mat3(M);float h=uDepth>.5?.35:(uLayers<1.5?0.:float(gl_InstanceID)/(uLayers-1.));
 float L=aC.a*uLen*(1.+uPuff*1.35*max(aF.w,0.));vec3 off=(aN.xyz*(.62-.40*h)+aF.xyz*uComb*(.35+.65*h))*L*h+aN.xyz*uPuff*max(aF.w,0.)*.62; vec4 w=M*vec4(p+off,1.);
 vW=w.xyz;vR=p;vN=R*aN.xyz;vF=R*aF.xyz;vC=pow(aC.rgb,vec3(2.2));vH=h;vA=aN.w;vL=L;vX=aF.w;gl_Position=(uDepth>.5?uLP:uVP)*w;}`, `
in vec3 vR,vN,vF,vC; in float vH,vA,vL,vX; uniform float uDens,uLayers,uDepth2,uGloss; uniform float uMS,uSkin; uniform vec3 uTint; uniform float uRoot;
void main(){ if(uDepth>.5){o=vec4(1);return;} occlude(); float rnd=.5,k=0.,al=1.;
 if(vH>0.){ if(vL<.012)discard; vec3 q=vR*uDens,i=floor(q),f=fract(q)-.5; float a=hash(i),b=hash(i+9.1),c=hash(i+4.7); vec3 e=f-(vec3(a,b,c)-.5)*.5; float tip=.45+.55*hash(i+2.3); if(vH>tip)discard; float r=mix(.60,.16,vH/tip),dd=length(e),fw=max(fwidth(dd),.02); al=clamp((r-dd)/fw+.5,0.,1.); if(al<.06)discard; rnd=a; k=vH; }
 vec3 n=normalize(vN),v=normalize(uEye-vW),t=normalize(vF+n*.35); vec3 nn=normalize(n+t*(rnd-.5)*.35);
 float sh=shadow(n); vec3 c=vC*uTint*(1.+(rnd-.5)*.28*smoothstep(.0,.08,vL)); float root=mix(1.,mix(uRoot,1.04,smoothstep(0.,.7,k)),smoothstep(.012,.11,vL));
 // Hair-like sheen along the strand
 vec3 h=normalize(uKey+v); float td=dot(t,h),sp=pow(max(0.,1.-td*td),22.)*.10*k;
 c=mix(c,vec3(.80,.87,.97),uDust*smoothstep(.66,.94,n.y)*smoothstep(.40-.25*uDust,.62,noise(vR*7.)*.6+noise(vR*17.)*.4)); vec3 l=light(nn,v,c*root,vA,sh,.35,40.,vL<.012?uGloss:0.)+uKeyC*sp*sh*(c+.05); o=tone(l)*al;}`);
    return { m, vao };
  }
  drawModel(q, vals) { const gl = this.gl, n = this.depth || q.m.len < .001 ? 1 : Math.round(this.layers * (1 + Math.min(.5, (vals.uPuff || 0) * .9))); this.use('fur', { uMS: q.m.scale, uLen: q.m.len, uLayers: n, uPuff: 0, uComb: 1.7, uDens: 26, uGloss: .3, uTint: [1, 1, 1], uRoot: .6, ...vals }); gl.bindVertexArray(q.vao); if (n > 1) { gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } gl.drawElementsInstanced(gl.TRIANGLES, q.m.tris * 3, gl.UNSIGNED_SHORT, 0, n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.disable(gl.BLEND); }

  grid(nu, nv) { const a = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) a.push(i / nu, j / nv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; idx.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } return [new Float32Array(a), new Uint16Array(idx)]; }
  instanced(name, nu, nv, floats, max, vs, fs) {
    const gl = this.gl; if (!this.progs[name]) this.prog(name, vs, fs); const [g, ix] = this.grid(nu, nv), gb = this.buf(g), ib = this.buf(ix, gl.ELEMENT_ARRAY_BUFFER), data = new Float32Array(max * floats), db = this.buf(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW), at = [];
    for (let i = 0; i < floats / 4; i++) at.push([1 + i, 4, gl.FLOAT, false, floats * 4, i * 16, 1]);
    return { name, vao: this.vao([[gb, [[0, 2, gl.FLOAT, false, 0, 0]]], [db, at]], ib), n: ix.length, data, db, floats, count: 0, max };
  }
  push(q, ...v) { if (q.count < q.max) { let k = q.count++ * q.floats; for (const a of v) { if (typeof a === 'number') q.data[k++] = a; else for (const b of a) q.data[k++] = b; } } }
  drawInst(q, vals) { const gl = this.gl; if (!q.count) return; this.use(q.name, vals); gl.bindVertexArray(q.vao); if (!this.depthDone || this.depth) { gl.bindBuffer(gl.ARRAY_BUFFER, q.db); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.data, 0, q.count * q.floats); } gl.drawElementsInstanced(gl.TRIANGLES, q.n, gl.UNSIGNED_SHORT, 0, q.count); }

  /* ---- feathers: [root,len][dir,width][normal,bend][colour,kind][edge,seed] ---- */
  feathers(max) {
    return this.instanced('feather', 6, 12, 20, max, `
layout(location=0) in vec2 g; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c; layout(location=4) in vec4 d; layout(location=5) in vec4 e;
out vec3 vW,vN,vC,vE; out vec2 vU; out float vS,vK;
void main(){float s=1.-pow(1.-g.y,1.7),u=g.x*2.-1.;vec3 D=normalize(b.xyz),N=normalize(c.xyz-D*dot(c.xyz,D)),S=cross(N,D);
 float t0=mix(.62,.40,d.w),w=smoothstep(-.03,.16,s)*sqrt(max(0.,1.-pow(max(0.,(s-t0)/(1.-t0)),mix(2.4,1.7,d.w))));float hw=b.w*w*(u<0.?.82:1.18);
 vec3 p=a.xyz+D*a.w*s+N*(c.w*a.w*4.*s*(1.-s)-abs(u)*abs(u)*b.w*.22)+S*u*hw; vec3 T=normalize(D+N*c.w*4.*(1.-2.*s));
 vN=normalize(cross(S,T))*-1.; if(dot(vN,N)<0.)vN=-vN; vN=normalize(vN+S*u*.45); vW=p;vC=d.rgb;vE=e.rgb;vU=vec2(u,s);vS=e.w;vK=d.w;gl_Position=(uDepth>.5?uLP:uVP)*vec4(p,1.);}`, `
in vec3 vN,vC,vE; in vec2 vU; in float vS,vK;
void main(){if(uDepth>.5){o=vec4(1);return;} occlude(); vec3 v=normalize(uEye-vW),n=normalize(vN); float under=step(dot(n,v),0.); if(under>.5)n=-n;
 float u=abs(vU.x),s=vU.y; float bq=(s*46.-u*9.+vS*7.)*3.1,barb=sin(bq)*clamp(1.6-fwidth(bq),0.,1.); float edge=smoothstep(.62,.95,u+smoothstep(.80,1.,s)*.45); float shaft=smoothstep(.075,.03,u)*(1.-s*.5);
 vec3 c=mix(vC,vE,edge*.55); c*=.90+.13*barb*(1.-edge); c=mix(c,vC*.45,shaft*.7); c*=.82+.18*smoothstep(0.,.35,s); c*=.93+.14*hash(vec3(vS*31.)); c=mix(c,c*1.7+vec3(.075,.045,.02),under);
 c=mix(c,vec3(.80,.87,.97),uDust*(1.-under)*smoothstep(.35,.75,n.y)*smoothstep(.45,.7,noise(vW*.16))); float sh=shadow(n); vec3 l=light(n,v,c,.72+.28*s,sh,.25,26.,.03); l+=c*vec3(1.5,1.15,.8)*max(0.,.25-dot(n,uKey))*.75; o=tone(l);}`);
  }
  /* ---- tubes: [a,ra][b,rb][colour,gloss] ---- */
  tubes(max) {
    return this.instanced('tube', 10, 9, 12, max, `
layout(location=0) in vec2 g; layout(location=1) in vec4 a; layout(location=2) in vec4 b; layout(location=3) in vec4 c; out vec3 vW,vN,vC; out float vG;
void main(){vec3 D=b.xyz-a.xyz;float L=length(D);D/=max(L,1e-5);vec3 X=normalize(cross(D,abs(D.y)<.9?vec3(0,1,0):vec3(1,0,0))),Y=cross(D,X);float t=g.x*6.2831853,s=g.y;
 vec3 r=X*cos(t)+Y*sin(t);float q,z;vec3 o;float ra=a.w,rb=b.w;vec3 n;if(s<.34){float k=s/.3333*1.5707963;n=r*sin(k)-D*cos(k);o=a.xyz+n*ra;}else if(s>.65){float k=(1.-s)/.3333*1.5707963;n=r*sin(k)+D*cos(k);o=b.xyz+n*rb;}else{float k=(s-.3333)/.3333;n=r;o=mix(a.xyz,b.xyz,k)+r*mix(ra,rb,k);}
 vN=n;vW=o;vC=c.rgb;vG=c.w;gl_Position=(uDepth>.5?uLP:uVP)*vec4(o,1.);}`, `
in vec3 vN,vC; in float vG;
void main(){if(uDepth>.5){o=vec4(1);return;} occlude(); vec3 n=normalize(vN),v=normalize(uEye-vW);o=tone(light(n,v,vC,.8,shadow(n),.2,30.,vG));}`);
  }
  /* ---- eyes: one glossy ball with an iris, a pupil and two lids, drawn in its own frame (z looks out, y up) ---- */
  eyes() {
    const gl = this.gl, [g, ix] = this.grid(28, 18); if (!this.progs.eye) this.prog('eye', `
layout(location=0) in vec2 g; uniform mat4 uM; out vec3 vW,vN,vL;
void main(){float a=g.x*6.2831853,b=g.y*3.14159265;vec3 p=vec3(sin(b)*cos(a),cos(b),sin(b)*sin(a));vL=p;vec4 w=uM*vec4(p,1.);vW=w.xyz;vN=mat3(uM)*p;gl_Position=(uDepth>.5?uLP:uVP)*w;}`, `
in vec3 vN,vL; uniform mat4 uM; uniform vec3 uIris,uIris2,uLidC,uGaze; uniform vec4 uPupil; uniform vec2 uLid; uniform float uIrisR,uAlm;
void main(){if(uDepth>.5){o=vec4(1);return;} occlude(); vec3 n=normalize(vN),v=normalize(uEye-vW),l=normalize(vL); float sh=mix(.35,1.,shadow(n));
 float up=l.y-uLid.x+uAlm*l.x*l.x, dn=uLid.y-l.y+uAlm*.7*l.x*l.x; if(max(up,dn)>0.){float e=smoothstep(.0,.13,max(up,dn));vec3 c=mix(uLidC*.22,uLidC,e);o=tone(light(n,v,c,.75,sh,.12,12.,0.));return;}
 // Look through the cornea a little, so the iris sits inside the eye
 vec3 g=normalize(uGaze),x=normalize(cross(vec3(0,1,0),g)),y=cross(g,x); vec3 vl=normalize(transpose(mat3(uM))*v); vec3 q=l-vl*.18*max(0.,dot(l,g)); vec2 d=vec2(dot(q,x),dot(q,y))/uIrisR; float r=length(d);
 float fib=.78+.34*noise(vec3(atan(d.y,d.x)*7.,r*2.5,1.)); vec3 ic=mix(uIris2,uIris,smoothstep(.25,.95,r))*fib; ic*=mix(1.,.25,smoothstep(.80,1.02,r)); vec3 c=mix(ic,vec3(.02,.016,.014),smoothstep(.98,1.06,r));
 vec2 pd=d/uPupil.xy; float pr=pow(pow(abs(pd.x),uPupil.z)+pow(abs(pd.y),uPupil.z),1./uPupil.z); c=mix(vec3(.004),c,smoothstep(.92,1.08,pr));
 c*=mix(.35,1.,smoothstep(.0,.34,-up)); vec3 R=reflect(-v,n); float s=smoothstep(.955,.975,dot(R,normalize(vec3(-.42,.72,.62)))),s2=smoothstep(.93,.99,dot(R,normalize(vec3(.62,.12,.75))))*.16; float fr=pow(1.-max(dot(n,v),0.),4.);
 vec3 amb=mix(uGround,uSky,R.y*.5+.5); o=tone(c*(uKeyC*(.35+.65*max(0.,dot(n,uKey)))*sh+uSky*.8)+vec3(1.9)*s+vec3(.8)*s2+amb*(.05+.5*fr)+uRimC*fr*.6);}`);
    return { vao: this.vao([[this.buf(g), [[0, 2, gl.FLOAT, false, 0, 0]]]], this.buf(ix, gl.ELEMENT_ARRAY_BUFFER)), n: ix.length };
  }
  drawEye(q, vals) { this.use('eye', { uLid: [1.4, -1.4], uGaze: [0, 0, 1], uIrisR: .8, uAlm: .15, ...vals }); this.gl.bindVertexArray(q.vao); this.gl.drawElements(this.gl.TRIANGLES, q.n, this.gl.UNSIGNED_SHORT, 0); }
  /* ---- rigid part from a parametric surface f(u,v) -> point ---- */
  rigid(f, nu = 16, nv = 16) {
    const gl = this.gl; if (!this.progs.rigid) this.prog('rigid', `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 uM; out vec3 vW,vN,vR; void main(){vec4 w=uM*vec4(p,1.);vW=w.xyz;vR=p;vN=mat3(uM)*n;gl_Position=(uDepth>.5?uLP:uVP)*w;}`, `
in vec3 vN,vR; uniform vec3 uCol,uCol2; uniform float uGloss,uSpec; uniform vec2 uFade; uniform float uSpeck; void main(){if(uDepth>.5){o=vec4(1);return;} occlude(); vec3 n=normalize(vN),v=normalize(uEye-vW); if(dot(n,v)<0.)n=-n; vec3 c=mix(uCol,uCol2,smoothstep(uFade.x,uFade.y,vR.x)); c*=.9+.2*noise(vR*vec3(18.,60.,60.)); if(uSpeck>0.){float s=noise(vR*5.+2.)*.62+noise(vR*12.)*.38;c=mix(c,vec3(.24,.075,.03),smoothstep(.50,.62,s+.14*smoothstep(-.6,1.,vR.y))*uSpeck);} o=tone(light(n,v,c,.85,shadow(n),.15,uGloss,uSpec));}`);
    const [g, ix] = this.grid(nu, nv), a = []; for (let i = 0; i < g.length; i += 2) { const u = g[i], v = g[i + 1], e = .004, p = f(u, v), pu = V3.sub(f(Math.min(1, u + e), v), f(Math.max(0, u - e), v)), pv = V3.sub(f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))); a.push(...p, ...V3.norm(V3.cross(pv, pu))); }
    return { vao: this.vao([[this.buf(new Float32Array(a)), [[0, 3, gl.FLOAT, false, 24, 0], [1, 3, gl.FLOAT, false, 24, 12]]]], this.buf(ix, gl.ELEMENT_ARRAY_BUFFER)), n: ix.length };
  }
  drawRigid(q, vals) { this.use('rigid', { uGloss: 40, uSpec: .4, uCol2: vals.uCol, uFade: [0, 1], ...vals }); this.gl.bindVertexArray(q.vao); this.gl.drawElements(this.gl.TRIANGLES, q.n, this.gl.UNSIGNED_SHORT, 0); }

  /* ---- frame: origin is the point on the canvas (CSS px from its top left) where world 0,0 lands ---- */
  frame({ origin, radius, center = [0, radius * .4, 0], night, env = {}, dt = 0, size, scale }, draw) {
    const gl = this.gl, cv = this.cv; if (dt > .03) this.slow++; else this.slow = Math.max(0, this.slow - .5);
    if (this.slow > 24) { this.slow = 0; if (this.layers > 11) this.layers -= 4; else if (this.scale > 1) this.scale *= .8; }
    const w = size ? size[0] : cv.clientWidth, h = size ? size[1] : cv.clientHeight, sc = scale || this.scale, W = Math.round(w * sc), H = Math.round(h * sc); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const D = this.eye[2], cx = origin[0] / w * 2 - 1, cy = 1 - origin[1] / h * 2, zr = 1 / 700;
    const VP = [2 / w, 0, 0, 0, 0, 2 / h, 0, 0, -cx / D, -cy / D, -zr, -1 / D, cx, cy, 0, 1];
    const k = V3.norm(env.key || [-.42, .74, .62]), X = V3.norm(V3.cross([0, 1, 0], k)), Y = V3.cross(k, X), r = 1 / radius, c = center;
    const LP = [X[0] * r, Y[0] * r, -k[0] * r, 0, X[1] * r, Y[1] * r, -k[1] * r, 0, X[2] * r, Y[2] * r, -k[2] * r, 0, -V3.dot(X, c) * r, -V3.dot(Y, c) * r, V3.dot(k, c) * r, 1];
    const N = night, base = { uVP: VP, uLP: LP, uKey: k, uTexel: 2 * radius / this.ss, uEye: this.eye, uShadow: 0, uMask: 1, uMaskOn: this.maskOn, uMaskR: this.maskR, uExpo: 1, uDust: 0, uSnow: 0, uSnowC: N ? [.70, .78, .90] : [.24, .34, .53],
      uKeyC: N ? [2.35, 2.2, 2.0] : [2.3, 2.22, 2.1], uSky: N ? [.34, .38, .46] : [.62, .66, .72], uGround: N ? [.10, .085, .075] : [.42, .39, .36], uRimC: N ? [1.1, 1.15, 1.3] : [.5, .5, .5], ...env.u };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mask); gl.activeTexture(gl.TEXTURE0);
    for (const depth of [true, false]) {
      this.depth = depth; this.depthDone = !depth; this.cur = null; this.frameU = { ...base, uDepth: depth ? 1 : 0 };
      gl.bindFramebuffer(gl.FRAMEBUFFER, depth ? this.fbo : null); gl.bindTexture(gl.TEXTURE_2D, depth ? this.dummy : this.dtex);
      if (depth) { gl.viewport(0, 0, this.ss, this.ss); gl.clear(gl.DEPTH_BUFFER_BIT); } else { gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
      draw(depth);
    }
    gl.bindVertexArray(null);
  }
  // Draw one still frame and copy it into an ordinary canvas, so scenery costs nothing after that
  // Stills are drawn on the live canvas first, so whoever owns it has to draw again before the next paint
  snap(out, w, h, opts, draw) { this.used = true; const k = Math.min(2, devicePixelRatio || 1), l = this.layers; out.style.width = w + 'px'; out.style.height = h + 'px'; this.frame({ ...opts, size: [w, h], scale: k }, draw); out.width = this.cv.width; out.height = this.cv.height; out.getContext('2d').drawImage(this.cv, 0, 0); this.layers = l; }
  /* ---- branches: tapering tubes swept along paths of [x,y,z,r] ---- */
  bark(paths) {
    const gl = this.gl, NR = 14, v = [], ix = []; if (!this.progs.bark) this.prog('bark', `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 r; uniform float uSnow; out vec3 vW,vN; out vec4 vR; void main(){vec3 q=p;q.y+=uSnow*smoothstep(.10,.85,n.y)*(r.w>.5?2.2:5.6)*(.66+.22*sin(p.x*.083)+.16*sin(p.x*.31+1.));vW=q;vN=n;vR=r;gl_Position=(uDepth>.5?uLP:uVP)*vec4(q,1.);}`, `
in vec3 vN; in vec4 vR; uniform vec3 uB1,uB2,uB3; void main(){if(uDepth>.5){o=vec4(1);return;} vec3 n=normalize(vN),v=normalize(uEye-vW),q=vec3(vR.x*.05,vR.y*2.2,vR.z*2.2);
 float a=noise(q*vec3(1.,3.2,3.2)+3.),b=noise(q*vec3(4.,7.,7.)),c=noise(q*vec3(14.,16.,16.)),e=.5; vec3 g=vec3(noise(q*vec3(4.,7.,7.)+vec3(0,e,0))-b,noise(q*vec3(4.,7.,7.)+vec3(0,0,e))-b,0.); n=normalize(n+vec3(g.x*.2,g.y,g.x)*.8);
 float ring=smoothstep(.80,.97,noise(vec3(vR.x*.11,1.7,vR.w)))*.6; vec3 k=mix(uB1,uB2,smoothstep(.30,.72,a*.6+b*.4)); k*=.72+.5*c; k=mix(k,uB1*.45,ring); k=mix(k,uB3,smoothstep(.60,.78,noise(q*vec3(1.6,2.6,2.6)+9.))*.55*smoothstep(-.3,.6,vN.y)); o=tone(light(n,v,k,.72+.28*b,shadow(n),.18,24.,.05)); if(uSnow>0.){float w=smoothstep(.12,.34,vN.y+.22*(b-.5))*smoothstep(0.,.35,uSnow);vec3 m=normalize(vN+vec3(g.x,0.,g.y)*.35);o=mix(o,tone(light(m,v,uSnowC,1.,mix(.55,1.,shadow(vN)),.55,20.,.0)),w);}}`);
    paths.forEach((P, k) => { let U = [0, 0, 1], len = 0; const o = v.length / 10; for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], T = V3.norm(V3.sub(b, a)); U = V3.norm(V3.add(U, T, -V3.dot(U, T))); const S = V3.cross(T, U); if (i) len += V3.len(V3.sub(P[i], P[i - 1])); for (let j = 0; j < NR; j++) { const an = j / NR * Math.PI * 2, c = Math.cos(an), s = Math.sin(an), n = V3.add(V3.mul(U, c), S, s), r = P[i][3] * (1 + .10 * Math.sin(len * .09 + an * 2 + k) + .06 * Math.sin(len * .31 + an * 3)); v.push(P[i][0] + n[0] * r, P[i][1] + n[1] * r, P[i][2] + n[2] * r, ...n, len, c, s, k); if (i) { const q = o + (i - 1) * NR, w = (j + 1) % NR; ix.push(q + j, q + w, q + NR + j, q + w, q + NR + w, q + NR + j); } } } });
    const vb = this.buf(new Float32Array(v)), ib = this.buf(new Uint32Array(ix), gl.ELEMENT_ARRAY_BUFFER); return { vao: this.vao([[vb, [[0, 3, gl.FLOAT, false, 40, 0], [1, 3, gl.FLOAT, false, 40, 12], [2, 4, gl.FLOAT, false, 40, 24]]]], ib), n: ix.length, free: () => { gl.deleteBuffer(vb); gl.deleteBuffer(ib); } };
  }
  drawBark(q, vals) { this.use('bark', vals); this.gl.bindVertexArray(q.vao); this.gl.drawElements(this.gl.TRIANGLES, q.n, this.gl.UNSIGNED_INT, 0); }
  setMask(canvas, rect) { const gl = this.gl; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.mask); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); this.maskOn = 1; this.maskR = rect; gl.activeTexture(gl.TEXTURE0); }
  free() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
