// A particle scene drawn into a tiny framebuffer (one pixel per character),
// then a second pass swaps every pixel for a glyph.
const T = { FOLIAGE:0, TRUNK:1, BALL:2, HALO:3, GARLAND:4, STAR:5, GIFT:6, DEER:7, SNOW:8, SKY:9, DROP:10, SPARK:11 };
const TOP = 3.2, FOOT = 0.56, ROWS = 118;
const TAU = Math.PI * 2;
let seed = 7;
const R = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---- tree profile: seven overlapping skirts ----
const TIERS = 7;
const tiers = Array.from({ length: TIERS }, (_, i) => {
  const k = i / (TIERS - 1);                     // 0 = bottom
  const y0 = FOOT + (TOP - FOOT) * (1 - Math.pow(1 - k * 0.86, 1.12));
  const h = 0.56 - 0.12 * k;
  return { y0, y1: Math.min(TOP, y0 + h), r: 1.16 * Math.pow(1 - k * 0.85, 0.95) };
});
tiers[TIERS - 1].y1 = TOP;
const lobes = (a, i) => 1 + 0.07 * Math.sin(5 * a + i * 2.1) + 0.05 * Math.sin(9 * a - i * 1.3);
const tierR = (t, v) => t.r * (0.3 + 0.7 * Math.pow(v, 1.5));   // v: 0 top, 1 hem
function outer(y) {
  let r = 0.02;
  for (const t of tiers) if (y >= t.y0 && y <= t.y1) r = Math.max(r, tierR(t, (t.y1 - y) / (t.y1 - t.y0)));
  return r;
}

function build() {
  const v = [];
  const add = (type, x, y, z, nx, ny, nz, c, rnd = R(), u = 0, w = 0) => v.push(x, y, z, nx, ny, nz, c[0], c[1], c[2], type, rnd, u, w);
  // foliage
  tiers.forEach((t, i) => {
    const n = Math.round(4000 + 15000 * t.r);
    for (let j = 0; j < n; j++) {
      const a = R() * TAU, q = Math.sqrt(R()), l = lobes(a, i);
      const r = tierR(t, q) * l * (0.95 + 0.07 * R());
      const y = t.y1 - q * (t.y1 - t.y0) - (l - 1) * 0.5 * q + (R() - .5) * .03;
      const b = a + 0.35 * Math.cos(5 * a + i * 2.1);
      add(T.FOLIAGE, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b), 0.45, Math.sin(b), [q, 0, 0]);
    }
    for (let j = 0; j < 7; j++) {                       // ornaments near each hem
      const a = (j + R() * .5) / 7 * TAU + i, r = tierR(t, .93) * lobes(a, i) + .03;
      const y = t.y0 + .05 + R() * .08;
      for (let k = 0; k < 9; k++) {
        const b = R() * TAU, e = R() * 2 - 1, s = Math.sqrt(1 - e * e), m = .02;
        add(T.BALL, Math.cos(a) * r + Math.cos(b) * s * m, y + e * m, Math.sin(a) * r + Math.sin(b) * s * m, Math.cos(b) * s, e, Math.sin(b) * s, [.72, .08, .12]);
      }
    }
  });
  for (let i = 0; i < 2600; i++) { const a = R() * TAU, y = R() * .85, r = .12 - y * .04; add(T.TRUNK, Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(a), .1, Math.sin(a), [.36, .22, .17]); }
  // halo: unit ring, scaled in the shader
  for (let i = 0; i < 9000; i++) { const a = R() * TAU, b = R() * TAU; add(T.HALO, Math.cos(a), 0, Math.sin(a), Math.cos(b), Math.sin(b), 0, [1, 1, 1], R(), a / TAU, i < 7600 ? 0 : 1); }
  for (let i = 0; i < 260; i++) add(T.SPARK, R() - .5, R(), R() - .5, 0, 1, 0, [.9, .95, .9]);
  // garland: spiral wound round the outside, top to bottom
  for (let i = 0; i < 9000; i++) {
    const u = Math.pow(R(), .62), y = TOP - .12 - u * (TOP - FOOT - .16), a = u * 7.2 * TAU;
    let r = 0; for (let k = -2; k <= 2; k++) r = Math.max(r, outer(y + k * .045) * (1 - Math.abs(k) * .03));
    const b = R() * TAU, m = .018 + .045 * u;
    add(T.GARLAND, Math.cos(a) * (r + .05 + Math.cos(b) * m), y + Math.sin(b) * m + .03 * Math.sin(a * 5), Math.sin(a) * (r + .05 + Math.cos(b) * m), Math.cos(a), .2, Math.sin(a), [1, 1, 1], R(), u);
  }
  // star: ball, four long rays, loose sparkle (screen-facing offsets)
  for (let i = 0; i < 260; i++) { const a = R() * TAU, r = Math.sqrt(R()) * .05; add(T.STAR, Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, 1, [1, .9, .62], R(), 0); }
  for (let i = 0; i < 420; i++) { const k = i % 4, r = Math.pow(R(), 1.4) * (k % 2 ? .4 : .32), f = 1 - r * 1.9; add(T.STAR, [r, 0, -r, 0][k], [0, r, 0, -r][k], 0, 0, 0, 1, [f, f * .86, f * .56], R(), 1); }
  for (let i = 0; i < 46; i++) { const a = R() * TAU, r = .12 + R() * .32; add(T.STAR, Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, 1, [.9, .85, .7], R(), 2); }
  // gifts
  const gifts = [[.2, 1.5, .34, .4, [.86, .14, .18]], [2.45, 1.42, .2, .52, [.2, .38, .95]], [1.3, 1.55, .28, .32, [.85, .2, .55]], [3.3, 1.5, .34, .26, [.25, .82, .55]], [4.3, 1.4, .22, .26, [.95, .62, .2]], [5.3, 1.45, .32, .36, [.8, .12, .14]]];
  gifts.forEach(([a, r, w, h, c], g) => {
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r, ry = a * 1.7;
    for (let i = 0; i < 3600; i++) {
      const f = Math.floor(R() * 5), s = R() * 2 - 1, q = R() * 2 - 1; let p, n;
      if (f === 4) { p = [s, 1, q]; n = [0, 1, 0]; } else { const m = f < 2 ? 1 : -1; p = f % 2 ? [m, (q + 1) / 2, s] : [s, (q + 1) / 2, m]; n = f % 2 ? [m, 0, 0] : [0, 0, m]; }
      const rib = f === 4 ? Math.min(Math.abs(s), Math.abs(q)) < .2 : Math.abs(s) < .2, lid = f < 4 && p[1] > .82;
      const col = rib ? [1, .84, .42] : lid ? c.map(k => Math.min(1, k * 1.35)) : c;
      const x = p[0] * w / 2, z = p[2] * w / 2, C = Math.cos(ry), S = Math.sin(ry);
      add(T.GIFT, cx + x * C - z * S, p[1] * h + .01, cz + x * S + z * C, n[0] * C - n[2] * S, n[1], n[0] * S + n[2] * C, col, R(), g);
    }
  });
  deer(add);
  for (let i = 0; i < 1700; i++) add(T.SNOW, R() * 2 - 1, R(), R() * 2 - 1, R(), R(), R(), [1, 1, 1], i / 1700);
  for (let i = 0; i < 260; i++) { const b = .18 + .6 * Math.pow(R(), 2.5); add(T.SKY, R() * 2 - 1, R() * 2 - 1, 0, 0, 0, 0, [b, b, b * .95]); }
  for (let i = 0; i < 260; i++) add(T.DROP, (R() - .5) * .05, Math.pow(R(), 2), 0, 0, 0, 0, [1, 1, 1]);
  return new Float32Array(v);
}

// Reindeer: drawn as a small bitmap, each lit pixel becomes one particle.
function deer(add) {
  const W = 60, H = 84, c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = c.getContext('2d', { willReadFrequently: true });
  const line = (w, ...p) => { x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); p.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
  const part = (leg, draw) => {
    x.clearRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#fff'; draw();
    const d = x.getImageData(0, 0, W, H).data;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 120)
      {
      const w = Math.max(0, (j - 56) / 26);
      add(T.DEER, (i - W / 2) / H, .5 - j / H, 0, 0, 0, 1, [.93, .95, 1], R(), leg, w);
      // dark rim so it reads against the lights
      for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) add(T.DEER, (i + a - W / 2) / H, .5 - (j + b) / H, 0, 0, 0, 1, [.012, .05, .04], R(), leg, w);
    }
  };
  part(0, () => {
    x.beginPath(); x.ellipse(22, 51, 13, 5.5, -.08, 0, TAU); x.fill();
    line(6.5, [31, 49], [38, 38]); line(5.5, [37, 40], [41, 30]);
    line(5, [41, 29], [47, 31]); line(3, [47, 31], [51, 32.5]);
    line(2, [38, 28], [33, 26]);
    line(3, [10, 49], [6, 45]);
    line(1.7, [40, 26], [35, 17], [27, 11], [25, 3]); line(1.6, [35, 17], [25, 19]); line(1.6, [34, 15], [36, 6]);
    line(1.7, [43, 26], [47, 17], [54, 12], [55, 4]); line(1.6, [47, 17], [57, 20]);
  });
  part(1, () => line(2.2, [31, 55], [35, 66], [33, 80]));
  part(2, () => line(2.2, [28, 56], [27, 67], [23, 79]));
  part(3, () => line(2.4, [11, 55], [7, 65], [10, 80]));
  part(4, () => line(2.4, [16, 56], [17, 66], [21, 79]));
}

const PROJ = `
uniform float uAspect, uRot, uTime;
const float D=9., VIEW=5.3, PITCH=.33;
vec3 spin(vec3 p){float c=cos(uRot),s=sin(uRot);return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
vec4 project(vec3 p){
  float c=cos(PITCH),s=sin(PITCH),y=p.y-1.86,F=D/(VIEW*.5);
  float d=D-(p.z*c+y*s);
  return vec4(p.x*F/uAspect,(y*c-p.z*s)*F,(d-9.)/6.*d,d);
}`;
const PV = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aN; layout(location=2) in vec3 aCol; layout(location=3) in vec4 aPar;
uniform float uGrow,uHaloR,uHalo,uStar,uLights,uGifts,uDeer,uSnow,uSnowT,uDrop,uSnowX,uBall;
out vec4 vCol;
${PROJ}
vec3 hue(float h){return .5+.5*cos(6.2832*(h+vec3(0.,.33,.67)));}
const vec4 OFF=vec4(2.,2.,2.,1.);
void main(){
  int k=int(aPar.x+.5); float rnd=aPar.y,u=aPar.z,w=aPar.w; vec3 p=aPos,c=aCol; float a=1.; bool show=true; gl_PointSize=1.;
  vec3 L=normalize(vec3(-.85,.42,.5));
  float top=uGrow*${(TOP + .1).toFixed(2)};
  if(k==0){
    show=p.y<top-rnd*.12*step(uGrow,.995);
    float q=aCol.x; p=spin(p); vec3 n=normalize(spin(aN));
    float l=clamp(dot(n,L)*.62+.36,0.,1.)*mix(.12,1.,smoothstep(.25,.95,q))*(.6+.5*rnd);
    c=mix(vec3(.015,.085,.055),vec3(.06,.29,.17),smoothstep(.05,.55,l)); c=mix(c,vec3(.5,.76,.63),smoothstep(.5,1.05,l));
    c+=smoothstep(.22,0.,top-aPos.y)*vec3(.25,.4,.35)*uHalo;
  }else if(k==1){ show=p.y<top*3.; p=spin(p); c*=.45+.6*max(0.,dot(spin(aN),L)); }
  else if(k==2){ show=p.y<top-.05; p=spin(p)+0.; c*=.55+.6*max(0.,dot(spin(aN),L)); }
  else if(k==3){
    show=uHalo>.01&&rnd<uHalo;
    float r=w<.5?uHaloR+aN.x*.085:uHaloR*1.3+.1*aN.x, sp=uTime*(w<.5?1.6:.7);
    float cs=cos(sp),sn=sin(sp); vec2 q=mat2(cs,sn,-sn,cs)*aPos.xz;
    p=vec3(q.x*r,top+aN.y*.075+.03*sin(uTime*3.+u*12.566),q.y*r);
    c=mix(vec3(1.),hue(u*2.+uTime*.35),.42)*(.55+.45*sin(u*37.7+uTime*5.)*.5+.3);
    if(w>.5){c*=.45;a=.5;}
  }else if(k==11){
    float f=fract(rnd+uTime*(.35+.4*aPos.y)); show=uHalo>.01&&rnd<uHalo;
    p=vec3(aPos.x*(.15+f*.5),top+f*.75,aPos.z*(.15+f*.5)); c*=1.-f; a=.5;
  }else if(k==4){
    show=u<uLights; p=spin(p);
    float cell=floor(u*150.); float tw=.65+.35*sin(cell*2.4+uTime*4.);
    c=hue(cell*.055-uTime*.12); c=mix(c,vec3(1.),.08)*tw*(p.z<0.?.6:1.);
    float head=smoothstep(.025,0.,uLights-u)*step(uLights,.995); c=mix(c,vec3(1.),head*.8); if(head>.1) p+=(aN*.1+vec3(sin(rnd*90.),cos(rnd*70.),0.)*.09)*head*rnd;
  }else if(k==5){
    show=uStar>.01; float s=uStar*(u>.5&&u<1.5?.85+.15*sin(uTime*3.):1.);
    if(u>1.5){show=show&&sin(uTime*2.+rnd*50.)>0.;a=.5;}
    p=vec3(aPos.x*s,${(TOP + .22).toFixed(2)}+aPos.y*s,.1); c*=u<.5?1.:uStar;
  }else if(k==6){
    float t=uGifts-u*.24; show=t>0.; float f=min(1.,t/.42), h=2.1*(1.-f*f); float b=max(0.,t-.42); h+=abs(sin(b*9.))*.22*exp(-b*7.);
    p=spin(p); p.y+=h; c*=.4+.75*max(0.,dot(spin(aN),normalize(vec3(-.55,.7,.6))));
  }else if(k==7){
    show=rnd<uDeer*1.02; float g=uDeer; float sw=sin(uTime*3.+(u<1.5?0.:u<2.5?3.14:u<3.5?2.6:5.7));
    p.x+=u>.5?sw*.05*w:0.; p.y+=.012*abs(sin(uTime*3.)); p=vec3(p.x*1.5*g+.02,1.5+p.y*1.5*g,0.);
    c*=.86+.14*sin(rnd*60.+uTime*4.);
  }else if(k==8){
    float sp=.35+.4*aN.x, age=uSnowT*sp-aPos.y*4.6; show=rnd<uSnow&&age>0.;
    float cyc=mod(age,4.9), wide=min(1.,.28+uSnowT*.09);
    p=vec3(mix(uSnowX,0.,wide)+aPos.x*(uAspect*2.9+.2)*wide+.07*sin(uTime*1.3+rnd*40.),4.55-cyc,aPos.z*1.9); show=show&&p.y>0.;
    c*=.55+.45*aN.y; a=.5;
  }else if(k==10){ show=uDrop>0.&&uDrop<1.; p=vec3(p.x,mix(4.6,0.,uDrop*uDrop)+p.y*.8,0.); c*=1.-aPos.y; }
  vCol=vec4(c,a);
  if(k==9){ float tw=.7+.3*sin(uTime*(.6+rnd*2.)+rnd*40.); vCol=vec4(c*tw,.5); gl_Position=vec4(aPos.xy,.999,1.); return; }
  gl_Position=show?project(p):OFF;
  if(k==7) gl_Position.z=(aCol.x>.5?-.95:-.9)*gl_Position.w;
}`;
const PF = `#version 300 es
precision mediump float; in vec4 vCol; out vec4 o; void main(){o=vCol;}`;
const GV = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; out vec2 vP; ${PROJ}
void main(){vP=aQ*3.7; gl_Position=project(vec3(vP.x,0.,vP.y));}`;
const GF = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform float uWave,uRot,uTime;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ln(float d,float w){return 1.-smoothstep(w,w+fwidth(d)*.7,abs(d));}
void main(){
  float r=length(vP)/1.14,a=atan(vP.y,vP.x)-uRot; float edge=2.5+.07*cos(a*12.);
  float ring=smoothstep(.34,0.,abs(r-uWave))*smoothstep(3.3,2.2,uWave);
  float ripple=smoothstep(.12,0.,abs(r-uWave+.75))*smoothstep(3.3,2.2,uWave)*.7;
  if((r>min(edge,uWave)&&ring<.12)||uWave<=0.) discard;
  float g=0.;
  g=max(g,ln(r-edge+.04,.035));
  g=max(g,ln(r-2.12-.05*cos(a*24.),.02));
  g=max(g,ln(r-1.72-.17*cos(a*8.),.03));
  g=max(g,ln(r-1.42+.17*cos(a*8.),.025)*.9);
  g=max(g,ln(r-1.05-.08*abs(cos(a*4.)),.03));
  g=max(g,ln(r-.55-.05*cos(a*6.),.03)*.8);
  g=max(g,ln(sin(a*4.)*r*.25,.01)*step(1.2,r)*step(r,1.6)*.7);
  g=max(g,ln(r-1.9-.06*cos(a*16.),.015));
  g=max(g,ln(r-.82+.06*cos(a*12.),.018)*.8);
  g=max(g,ln(length(vec2(r-1.42,(fract(a*8./6.2832)-.5)*r*.785))-.13,.02));
  float band=step(1.85,r)*step(r,2.4)*step(.5,fract(r*7.+.25*cos(a*16.)));
  g=max(g,band*.62);
  g*=.3+.75*step(.25,hash(floor(vec2(a*26.,r*9.))));                       // broken, lace-like strokes
  vec3 c=vec3(.11,.11,.125)+g*vec3(.33,.31,.19);
  if(r>edge) c=vec3(0.);
  c=mix(c,vec3(.92,.92,.95),clamp(ring*(.65+.35*sin(r*40.))+ripple,0.,1.));
  o=vec4(c,1.);
}`;
const QV = `#version 300 es
layout(location=0) in vec2 aQ; void main(){gl_Position=vec4(aQ,0.,1.);}`;
const AF = `#version 300 es
precision highp float; uniform sampler2D uScene,uGlyph; uniform vec2 uCell,uGrid,uRes; uniform float uN; out vec4 o;
void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), g=floor(px/uCell); vec2 f=(px-g*uCell)/uCell;
  ivec2 t=ivec2(g.x,uGrid.y-1.-g.y); vec4 s=texelFetch(uScene,clamp(t,ivec2(0),ivec2(uGrid)-1),0);
  vec2 uv=vec2(gl_FragCoord.x,uGrid.y*uCell.y-px.y)/(uCell*uGrid);
  vec3 glow=vec3(0.); float n=0.;
  for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float w=exp(-float(i*i+j*j)*.35);glow+=texture(uScene,uv+vec2(i,j)*1.5/uGrid).rgb*w;n+=w;}
  glow/=n;
  float l=max(s.r,max(s.g,s.b));
  float k=s.a<.75?0.:1.+floor(clamp(pow(l,.7),0.,.999)*(uN-1.));
  float ink=l<.012?0.:texture(uGlyph,vec2((k+f.x)/uN,f.y)).r;
  vec3 bg=mix(vec3(.075,.078,.098),vec3(.135,.138,.158),px.y/uRes.y);
  vec3 c=bg*(1.-.35*step(.75,s.a)*step(.012,l))+s.rgb*step(.75,s.a)*.2+min(s.rgb*1.35,1.)*ink+glow*glow*.3;
  o=vec4(c,1.);
}`;

export function createScene(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error('This browser does not support WebGL 2.');
  const prog = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const loc = {}; return { p, u: n => loc[n] ??= gl.getUniformLocation(p, n) };
  };
  const P = prog(PV, PF), G = prog(GV, GF), A = prog(QV, AF);
  const data = build(), S = 13, count = data.length / S;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [[3, 0], [3, 3], [3, 6], [4, 9]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, S * 4, o * 4); });
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture(), glyphs = gl.createTexture(), depth = gl.createRenderbuffer(), fbo = gl.createFramebuffer();
  const RAMP = '.:-=+*xo#%8B@'; let cols = 1, rows = 1, cw = 1, ch = 1, key = '';
  const param = (f) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h || key === w + 'x' + h) return; key = w + 'x' + h;
    canvas.width = w; canvas.height = h;
    ch = Math.max(5, Math.round(h / ROWS)); cw = Math.max(3, Math.round(ch * .6)); cols = Math.ceil(w / cw); rows = Math.ceil(h / ch);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); param(gl.LINEAR);
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, cols, rows);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    const a = document.createElement('canvas'); a.width = cw * RAMP.length; a.height = ch; const x = a.getContext('2d');
    x.fillStyle = '#fff'; x.font = `700 ${ch * 1.04}px Menlo,Consolas,monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
    [...RAMP].forEach((g, i) => {
      x.save(); x.beginPath(); x.rect(i * cw, 0, cw, ch); x.clip();
      if (i === 0) { const s = Math.max(1.5, cw * .42); x.fillRect(cw / 2 - s / 2, ch / 2 - s / 2, s, s); } else x.fillText(g, (i + .5) * cw, ch * .54);
      x.restore();
    });
    gl.bindTexture(gl.TEXTURE_2D, glyphs); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a); param(gl.NEAREST);
  }
  return {
    count,
    render(s) {
      resize();
      const aspect = canvas.width / canvas.height, y = s.grow * (TOP + .1);
      let hr = 0; for (let k = 0; k < 6; k++) hr = Math.max(hr, outer(Math.max(FOOT + .02, y - k * .07)));
      s.haloR += ((hr * 1.08 + .1) - s.haloR) * .12;
      const common = p => { gl.useProgram(p.p); gl.uniform1f(p.u('uAspect'), aspect); gl.uniform1f(p.u('uRot'), s.rot); gl.uniform1f(p.u('uTime'), s.time); };
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cols, rows);
      gl.clearColor(0, 0, 0, 0); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      common(G); gl.uniform1f(G.u('uWave'), s.wave); gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      common(P);
      for (const [n, v] of Object.entries({ uGrow: s.grow, uHaloR: s.haloR, uHalo: s.halo, uStar: s.star, uLights: s.lights, uGifts: s.gifts, uDeer: s.deer, uSnow: s.snow, uSnowT: s.snowT, uSnowX: s.snowX, uDrop: s.drop })) gl.uniform1f(P.u(n), v);
      gl.bindVertexArray(vao); gl.drawArrays(gl.POINTS, 0, count);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(A.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyphs); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(A.u('uScene'), 0); gl.uniform1i(A.u('uGlyph'), 1); gl.uniform2f(A.u('uCell'), cw, ch); gl.uniform2f(A.u('uGrid'), cols, rows); gl.uniform2f(A.u('uRes'), canvas.width, canvas.height); gl.uniform1f(A.u('uN'), RAMP.length);
      gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  };
}
