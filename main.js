import { createScene } from './scene.js';
import { TEXT } from './i18n.js';
import { readHand, isHeart } from './gestures.js';

const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const $ = id => document.getElementById(id);

// kind "hold": keep the gesture for `need` seconds. kind "swirl": travel `need` hand-sizes with a fingertip.
const STEPS = [
  { name: 'ground',   kind: 'hold',  need: .3 },
  { name: 'tree',     kind: 'swirl', need: 17 },
  { name: 'star',     kind: 'hold',  need: .25 },
  { name: 'lights',   kind: 'swirl', need: 15 },
  { name: 'presents', kind: 'hold',  need: .35 },
  { name: 'reindeer', kind: 'hold',  need: .3 },
  { name: 'snow',     kind: 'hold',  need: .4 },
];
const fresh = () => ({ step: 0, held: 0, travel: 0, cool: 0, auto: false, at: {}, last: null, lastSeen: 0, fists: 0, snowPush: 0 });
const look = () => ({ time: 0, rot: 0, grow: 0, halo: 0, haloR: 1.2, wave: 0, drop: 0, star: 0, lights: 0, gifts: 0, deer: 0, snow: 0, snowT: 0, snowX: 0 });
let S = fresh(), L = look(), playAll = false, usingCam = false, clock = 0;

// ---- language: the last choice, else the browser's language ----
const saved = () => { try { return localStorage.getItem('lang'); } catch { return null; } };
const wanted = saved() || navigator.language || 'en';
let lang = wanted.toLowerCase().startsWith('zh') ? 'zh' : 'en', camLabel = 'go', camError = null;
const t = () => TEXT[lang];
function paintStart() {
  $('heading').textContent = t().heading; $('go').textContent = t()[camLabel]; $('nocam').textContent = t().mouse;
  $('note').textContent = camError ? t()[camError.key] + (camError.detail || '') : t().privacy;
}
function setLang(l) {
  lang = l; document.documentElement.lang = t().lang; document.title = t().title;
  for (const b of $('lang').children) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  $('keys').innerHTML = Object.entries(t().keys).map(([k, v]) => `<kbd>${k}</kbd><span>${v}</span>`).join('');
  $('steps').innerHTML = STEPS.map(s => `<li>${t().steps[s.name][0]}</li>`).join('');
  paintStart(); paintHud();
}
function chooseLang(l) { setLang(l); try { localStorage.setItem('lang', lang); } catch {} }
function paintHud() {
  const s = STEPS[S.step];
  $('hint').textContent = s ? t().steps[s.name][usingCam ? 1 : 2] : usingCam ? t().doneHand : t().doneMouse;
  [...$('steps').children].forEach((li, i) => li.className = i < S.step ? 'done' : i === S.step ? 'on' : '');
}
function restart() { const { time, rot } = L; S = fresh(); L = Object.assign(look(), { time, rot }); paintHud(); }
function advance() {
  const s = STEPS[S.step]; if (!s) return;
  S.at[s.name] = clock; S.step++; S.held = S.travel = 0; S.last = null; S.auto = false;
  S.cool = { ground: 1.0, tree: .4, star: .6, lights: .4, presents: 1.4, reindeer: 1 }[s.name] ?? 0; paintHud();
}
function doStep() { const s = STEPS[S.step]; if (!s) return; if (s.kind === 'hold') advance(); else S.auto = true; }

function hold(ok, dt) {
  S.held = ok ? S.held + dt : Math.max(0, S.held - dt * 2);
  if (S.held >= STEPS[S.step].need) advance();
}
function swirl(pt, size) {                    // pt in the same units as size
  if (S.last) {
    const m = Math.hypot(pt.x - S.last.x, pt.y - S.last.y) / size;
    if (m > .02) S.travel += Math.min(m, .6);   // ignore jitter, cap tracking jumps
  }
  S.last = pt; S.lastSeen = clock;
  if (S.travel >= STEPS[S.step].need) advance();
}

// One tracked frame. `hands` = arrays of 21 aspect-corrected, mirrored points.
export function onHands(hands, dt) {
  const h = hands.map(readHand);
  S.fists = h.length === 2 && h.every(x => x.fist) && S.step > 0 ? S.fists + dt : 0;
  if (S.fists > 1.2) return restart();
  const s = STEPS[S.step];
  if (s?.kind === 'swirl') {
    const f = h.find(x => x.point);
    if (f) swirl(f.p[8], f.size);
    else if (clock - S.lastSeen > .4) S.last = null;
    return;
  }
  if (S.cool > 0) return;
  const heart = h.length === 2 && isHeart(h[0], h[1]);
  const sprinkling = h.find(x => x.sprinkle);
  if (s?.name === 'ground') hold(h.some(x => x.open), dt);
  else if (s?.name === 'star') hold(h.some(x => x.pinch), dt);
  else if (s?.name === 'presents') hold(h.length === 2 && h.every(x => x.open), dt);
  else if (s?.name === 'reindeer') hold(heart, dt);
  else {
    if (sprinkling && !heart) { S.snowPush = .5; if (!L.snowT) L.snowX = (sprinkling.center.x / aspect - .5) * 2.4; }
    if (s) hold(!!sprinkling && !heart, dt);
  }
}

// ---- animation ----
const ease = (a, b, r, dt) => a + (b - a) * (1 - Math.exp(-r * dt));
function tick(dt) {
  clock += dt; L.time += dt; L.rot += dt * .42; S.cool = Math.max(0, S.cool - dt); S.snowPush = Math.max(0, S.snowPush - dt);
  const s = STEPS[S.step], since = n => S.at[n] === undefined ? -1 : clock - S.at[n];
  if (S.auto && s?.kind === 'swirl') { S.travel += dt * s.need / 3.6; if (S.travel >= s.need) advance(); }
  if (playAll && !S.auto && S.cool <= 0) { if (STEPS[S.step]) doStep(); else playAll = false; }
  const cur = STEPS[S.step], frac = cur ? Math.min(1, (cur.kind === 'swirl' ? S.travel : S.held) / cur.need) : 1;
  const g = since('ground'); L.drop = g < 0 ? 0 : Math.min(1, g / .32); L.wave = g < .32 ? 0 : (g - .32) * 3.4;
  L.grow = ease(L.grow, S.step > 1 ? 1 : cur?.name === 'tree' ? frac : 0, 6, dt); if (S.step > 1 && L.grow > .997) L.grow = 1;
  L.halo = ease(L.halo, cur?.name === 'tree' && L.grow > .015 ? 1 : 0, cur?.name === 'tree' ? 8 : 5, dt);
  const st = since('star'); L.star = st < 0 ? 0 : Math.min(1, st / .35) * (1 + .5 * Math.exp(-st * 5) * Math.sin(st * 14));
  L.lights = ease(L.lights, S.step > 3 ? 1.02 : cur?.name === 'lights' ? frac : 0, 7, dt);
  L.gifts = Math.max(0, since('presents')); 
  const de = since('reindeer'); L.deer = de < 0 ? 0 : 1 - Math.pow(1 - Math.min(1, de / .6), 3);
  if (since('snow') >= 0) { L.snowT += dt; L.snow = ease(L.snow, S.snowPush > 0 ? 1 : .4, .8, dt); }
  $('bar').firstElementChild.style.width = frac * 100 + '%';
}

// ---- camera and hand tracking ----
const video = $('video'), cc = $('camCanvas'), cx = cc.getContext('2d');
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
let tracker = null, aspect = 16 / 9, lastVideoTime = -1, lastSeenAt = 0, points = [];
async function startCamera() {
  const b = $('go'); b.disabled = true; camLabel = 'starting'; camError = null; paintStart();
  try {
    if (!navigator.mediaDevices) throw Object.assign(new Error(), { key: 'insecure' });
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720, facingMode: 'user' }, audio: false });
    video.srcObject = stream; await video.play(); camLabel = 'loading'; paintStart();
    const { FilesetResolver, HandLandmarker } = await import(`${MP}/vision_bundle.mjs`);
    const files = await FilesetResolver.forVisionTasks(`${MP}/wasm`);
    const make = delegate => HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .5, minTrackingConfidence: .5 });
    tracker = await make('GPU').catch(() => make('CPU'));
    usingCam = true; $('cam').hidden = false; $('start').hidden = true; restart();
  } catch (e) {
    video.srcObject?.getTracks().forEach(t => t.stop());
    b.disabled = false; camLabel = 'retry';
    camError = e.key ? { key: e.key } : e.name === 'NotAllowedError' ? { key: 'blocked' } : { key: 'failed', detail: e.message };
    paintStart();
  }
}
function track() {
  if (!tracker || video.currentTime === lastVideoTime || video.readyState < 2) return;
  lastVideoTime = video.currentTime; aspect = video.videoWidth / video.videoHeight;
  const now = performance.now(), res = tracker.detectForVideo(video, now);
  points = res.landmarks.map(h => h.map(p => ({ x: (1 - p.x) * aspect, y: p.y })));
  onHands(points, Math.min(.1, (now - lastSeenAt) / 1000)); lastSeenAt = now;
  const w = cc.width = cc.clientWidth * 2, h = cc.height = cc.clientHeight * 2, k = Math.max(w / aspect, h);   // cover-fit
  const ox = (w - k * aspect) / 2, oy = (h - k) / 2;
  cx.save(); cx.translate(w, 0); cx.scale(-1, 1); cx.drawImage(video, ox, oy, k * aspect, k); cx.restore();
  cx.strokeStyle = cx.fillStyle = '#fff'; cx.lineWidth = w / 260;
  for (const hand of points) {
    const q = hand.map(p => [ox + p.x * k, oy + p.y * k]);
    cx.beginPath(); for (const [a, b] of BONES) { cx.moveTo(...q[a]); cx.lineTo(...q[b]); } cx.stroke();
    q.forEach(([x, y], i) => { cx.beginPath(); cx.arc(x, y, w / ([4, 8, 12, 16, 20].includes(i) ? 105 : 165), 0, 7); cx.fill(); });
  }
}

// ---- controls ----
const canvas = $('gl'); let down = false;
canvas.onpointerdown = e => { down = true; S.last = null; canvas.setPointerCapture(e.pointerId); if (!usingCam && STEPS[S.step]?.kind === 'hold') doStep(); };
canvas.onpointermove = e => { if (down && STEPS[S.step]?.kind === 'swirl') swirl({ x: e.clientX, y: e.clientY }, 90); };
canvas.onpointerup = canvas.onpointercancel = () => { down = false; S.last = null; };
$('lang').onclick = e => { const l = e.target.dataset.lang; if (l) { chooseLang(l); e.target.blur(); } };
$('go').onclick = startCamera;
$('nocam').onclick = () => { $('start').hidden = true; paintHud(); };
const reel = on => document.body.classList.toggle('reel', on);
addEventListener('keydown', e => {
  if ((e.key === ' ' && e.target.tagName === 'BUTTON') || e.metaKey || e.ctrlKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); $('start').hidden = true; doStep(); }
  if (k === 'p') { $('start').hidden = true; restart(); playAll = true; }
  if (k === 'v') reel();
  if (k === 'l') chooseLang(lang === 'zh' ? 'en' : 'zh');
  if (k === 'h') document.body.classList.toggle('clean');
  if (k === 'r') { playAll = false; restart(); }
});
if (innerWidth < innerHeight) reel(true);

setLang(lang);
try {
  const scene = createScene(canvas); let prev = performance.now();
  const frame = now => { const dt = Math.min(.05, (now - prev) / 1000); prev = now; track(); tick(dt); scene.render(L); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  window.tree = { get S() { return S; }, get L() { return L; }, tick, onHands, doStep, restart, render: () => scene.render(L), get tracking() { return !!tracker; } };
} catch (e) { $('hint').textContent = e.message; console.error(e); }
