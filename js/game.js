// 쇼트트랙: 경기 진행, 카메라, 화면 표시
import { THREE, v3, clamp, lerp, sstep, damp, wrap, rand, loadZnk, loadTex } from './core.js';
import { Race, RACES, LEVEL, TR, FIN, LAP, HALF, place, curve } from './sim.js';
import { Skater, U } from './skater.js'; import { Arena } from './arena.js'; import { Post } from './post.js'; import { Fx } from './fx.js'; import { Snd } from './audio.js';

const $ = s => document.querySelector(s), B = document.body, H = 1 / 90;
const TIER = {
  high: { trail: 4096, ice: 4096, crowd: .92, shadow: 2048, shadows: 2, refl: .5, msaa: 4, mb: 1, spray: 1100, pr: 2 },
  mid: { trail: 2048, ice: 2048, crowd: .8, shadow: 1024, shadows: 1, refl: .35, msaa: 2, mb: 1, spray: 600, pr: 1.5 },
  low: { trail: 2048, ice: 2048, crowd: .55, shadow: 1024, shadows: 1, refl: .25, msaa: 0, mb: 1, spray: 300, pr: 1 },
};
const L = (a, b, c, h, v, x = {}) => ({ a, b, c, h, v, clean: 1, ...x });
const TEAMS = [ // 이름은 모두 지어낸 것이다
  { code: 'KOR', nat: '대한민국', style: { pace: 0, aggr: .7 }, look: L('#c8141e', '#0c1430', '#f2f4f8', '#f4f6fa', 0),
    w: [['한유설', { clean: 0, num: '7', size: .93 }], ['서나린', { clean: 0, face: 1, num: '12', size: .91 }], ['문가온', { clean: 0, face: 2, num: '24', size: .92 }], ['강해솔', { clean: 0, face: 4, num: '3', size: .94 }]],
    m: [['한도윤', { clean: 0, num: '7' }], ['서지훈', { face: 1, num: '12' }], ['문태오', { face: 3, num: '24', size: .98 }], ['강이안', { face: 4, num: '3', size: 1.02 }]] },
  { code: 'NED', nat: '네덜란드', style: { pace: .5, aggr: .6 }, look: L('#f06a10', '#141414', '#ffffff', '#f06a10', 1),
    w: [['베르메이르', { face: 1, lens: 0xffffff, num: '31', size: .97, hair: '#8a6232', brow: 0x5a3c20 }], ['더 보스', { face: 0, num: '8', size: .96, hair: '#b98d4e', brow: 0x6b4a28 }], ['판 달런', { face: 3, num: '15', size: .98, hair: '#4a2c18' }], ['호흐란트', { face: 4, num: '20', size: .95, hair: '#a5713a', brow: 0x5a3c20 }]],
    m: [['베르호번', { face: 2, lens: 0xffffff, num: '31', size: 1.03, tone: [1.06, .98, .95] }], ['더 라위터', { face: 0, num: '8', tone: [1.08, 1, .97] }], ['판 달', { face: 4, num: '15', size: 1.04 }], ['미더마', { face: 1, num: '20', tone: [1.05, .98, .95] }]] },
  { code: 'ITA', nat: '이탈리아', style: { pace: -.4, aggr: .9 }, look: L('#1560c8', '#0a1a3a', '#ffffff', '#1560c8', 2),
    w: [['카펠리', { face: 3, num: '12', size: .92, tone: [.93, .87, .80], hair: '#1d120c' }], ['몬타나리', { face: 0, num: '44', size: .93, tone: [.90, .83, .76], hair: '#2a180f' }], ['그라시', { face: 2, num: '9', size: .91, tone: [.95, .90, .84], hair: '#3a2214' }], ['루비니', { face: 1, num: '27', size: .94, tone: [.92, .85, .78], hair: '#1d120c' }]],
    m: [['로시니', { face: 1, num: '12', size: .98 }], ['벨루치', { face: 3, num: '44' }], ['콘티니', { face: 0, num: '9' }], ['마르케티', { face: 2, num: '27' }]] },
  { code: 'CAN', nat: '캐나다', style: { pace: .1, aggr: .75 }, look: L('#e8e8ec', '#111111', '#d01020', '#111111', 1),
    w: [['샤르티에', { face: 4, lens: 0xffaa66, num: '5', size: .94, hair: '#6e2f16', brow: 0x3a1c10 }], ['맥레이', { face: 3, num: '18', size: .95, tone: [.56, .47, .42], hair: '#120c0a' }], ['뒤랑', { face: 2, num: '33', size: .92, hair: '#3a2214' }], ['페리', { face: 1, num: '61', size: .95, hair: '#9a6a34', brow: 0x5a3c20 }]],
    m: [['르블랑', { face: 3, lens: 0xffaa66, num: '5' }], ['매켄지', { face: 4, num: '18', tone: [.8, .72, .68] }], ['트랑블레', { face: 1, num: '33', tone: [1.06, .98, .95] }], ['오코너', { face: 0, num: '61' }]] },
  { code: 'HUN', nat: '헝가리', style: { pace: -.2, aggr: .45 }, look: L('#0f8a4c', '#0d1c17', '#ffffff', '#0f8a4c', 0),
    w: [['셀레시', { face: 0, num: '14', size: .93, hair: '#4a2c18' }]],
    m: [['너지', { face: 4, num: '14', tone: [1.05, .98, .95] }]] },
  { code: 'KAZ', nat: '카자흐스탄', style: { pace: .3, aggr: .85 }, look: L('#17a6a6', '#0b2a33', '#ffd23a', '#ffd23a', 2),
    w: [['누르베코바', { clean: 0, face: 3, lens: 0x88ddff, num: '40', size: .92, tone: [1.03, .98, .95] }]],
    m: [['아흐메토프', { face: 0, lens: 0x88ddff, num: '40' }]] },
];
const count = n => { try { window.goatcounter?.count?.({ path: 'shorttrack/' + n, title: 'shorttrack/' + n, event: true }); } catch { } }; // 방문 집계: 무엇을 했는지 이름만 보낸다
const store = { get: () => { try { return JSON.parse(localStorage.shorttrack || '{}'); } catch { return {}; } }, set: o => { try { localStorage.shorttrack = JSON.stringify({ ...store.get(), ...o }); } catch { } } };
const fmt = t => t >= 60 ? `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0')}` : t.toFixed(2);

// ---------------------------------------------------------------- 준비
const mem = store.get(), coarse = matchMedia('(pointer:coarse)').matches, tier = new URLSearchParams(location.search).get('q') || mem.tier || (coarse ? 'mid' : 'high'), Q = { ...(TIER[tier] || TIER.high) };
const R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: navigator.webdriver }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .08, 170), pcam = new THREE.PerspectiveCamera(30, 2.6, .1, 120), snd = new Snd(); snd.vol = mem.vol ?? .8; $('#vol').value = snd.vol;
let arena, post, fx, pipRT, W = 1, Hh = 1, scale = 1;
function resize() {
  const w = innerWidth, h = innerHeight; let pr = Math.min(devicePixelRatio || 1, Q.pr); pr = Math.min(pr, Math.sqrt(3.7e6 / (w * h))) * scale; R.setPixelRatio(pr); R.setSize(w, h, false); W = Math.round(w * pr); Hh = Math.round(h * pr); post.size(W, Hh); cam.aspect = w / h;
  const mw = clamp(w * .25, 170, 400), mh = mw / 2.7, top = h < 640 ? 58 : 82; post.fin.uniforms.uPip.value.set(.5 - mw / w / 2, 1 - (top + mh) / h, mw / w, mh / h); const m = $('#mir').style; m.left = (w - mw) / 2 + 'px'; m.width = mw + 'px'; m.top = top + mh + 4 + 'px'; pipRT?.dispose(); pipRT = new THREE.WebGLRenderTarget(Math.round(mw * pr), Math.round(mh * pr), { type: THREE.HalfFloatType, samples: Q.msaa ? 4 : 0 }); post.fin.uniforms.tP.value = pipRT.texture;
}

// ---------------------------------------------------------------- 상태
const G = { mode: 'load', sex: mem.sex || 'w', kind: mem.kind || '500', lvl: mem.lvl ?? 0, t: 0, ts: 1, slow: 0, slowK: 1, acc: 0, phase: 0, manual: false };
const C = { b: 4, d: 1, h: 1.6, fov: 66, shk: 0, view: mem.view || 0, roll: 0, lv: 0, pip: 0, key: '' };
let race = null, ath = [], line = []; // ath: 화면 속 선수. {sk, r, j, i(자세 입력), q,d(계주 대기 자리), v}
const bestKey = () => (G.sex === 'w' ? 'w' : '') + G.kind + G.lvl, SEX = { w: '여자', m: '남자' };
const now = r => r.p + (race.go && r.state !== 'set' ? r.v * G.acc : 0);
const act = r => r.A[r.ath];

function cast(kind, lvl) {
  for (const a of ath) a.sk.dispose(); ath = []; const K = RACES[kind], T = TEAMS.slice(0, K.n).map(t => ({ ...t, who: t[G.sex] })); race = new Race(kind, lvl, T.map((t, i) => ({ name: t.who[0][0], code: t.code, nat: t.nat, me: i === 0, look: t.look, style: t.style })));
  race.r.forEach((r, i) => { r.A = T[i].who.slice(0, K.relay ? 4 : 1).map(([name, x], j) => { const a = { r, j, name, sk: new Skater({ ...T[i].look, ...x, code: T[i].code }).addTo(scene), i: { mode: {} }, q: r.p + 9 + j * 7, d: -2 - i * .7, v: 0, vd: 0, spin: 0, sv: 0, off: 0, offd: 0, pan: 1 }; ath.push(a); return a; }); });
  arena.clearTrail(); G.acc = 0; hudReset();
}

// ---------------------------------------------------------------- 선수를 얼음 위에 세운다
const o1 = {}, o2 = {}, fv = v3(), sv = v3(), t1 = v3(), t2 = v3();
function pose(a, s, d, v, vd, ac, dt, m) {
  place(s, d, o1); const i = a.i, k = curve(s); a.vd = damp(a.vd, vd, 14, dt); const vf = Math.max(v, 1.5); i.x = o1.x; i.z = o1.z; i.yaw = Math.atan2(o1.tx * vf + o1.nx * a.vd, o1.tz * vf + o1.nz * a.vd); i.k = k * sstep(3, 8, v); i.v = v; i.lean = Math.atan(ac / 9.81) * sstep(1, 6, v); i.mode = m; i.spin = a.spin;
}
const wrapLap = x => ((x + LAP / 2) % LAP + LAP) % LAP - LAP / 2;
function pump(a, dt) {
  const r = a.r, i = a.i, on = a.j === r.ath; i.look = 0; i.guard = 0; i.start = 0; i.nod = 0;
  if (a.sv) { a.sv *= Math.exp(-1.1 * dt); a.spin += a.sv * dt; }
  if (on) {
    const e = Math.exp(-7 * dt); a.off *= e; a.offd *= e; const p = now(r) + a.off, fall = r.state === 'fall', lun = r.lunge > 0 && r.lunge < .6, won = r.place === 1 && !r.dq; if (!fall && a.spin) { a.sv = 0; a.spin = damp(wrap(a.spin), 0, 6, dt); if (Math.abs(a.spin) < .01) a.spin = 0; }
    pose(a, race.s0 + p, r.d + r.vd * G.acc + a.offd, r.v, r.vd, r.ac, dt, { stand: G.phase < 2 && !race.go ? 1 : 0, set: G.phase === 2 || (race.go && r.tm > 0 && r.state === 'skate') ? 1 : 0, lunge: lun ? 1 : 0, fall: fall ? 1 : 0, win: won && r.time < race.t - .5 ? 1 : 0, tired: r.place && !won ? 1 : 0 });
    i.pw = r.place ? .1 : r.push || r.boost > 0 ? 1 : r.draft > .3 ? .28 : .45; i.start = race.go && race.t < 7 && !r.leg ? 1 - sstep(4, 9.5, r.v) : 0; if (r.state === 'stumble') { i.lean += Math.sin(race.t * 21) * .22; i.pw = .2; }
    if (r.threat && !r.place) i.look = (r.threat.side === 'in' ? 1 : -1) * (r.threat.hot ? 1.0 : .55) * (1 - i.k * .6); if (r.blk > 0) i.guard = r.blkD < r.d + .05 ? 1 : -1; else if (r.atk && r.boost > 0) i.guard = r.atk.side * .45;
    a.sk.glow.value = damp(a.sk.glow.value, r.boost > 0 ? 1 : 0, 9, dt); a.q = p; a.d = r.d; a.v = r.v;
  } else { // 계주: 기다리는 동료는 안쪽 얼음을 돌다가 교대 자리로 들어온다
    const out = r.swap && r.swap.from === a.j, k = (a.j - r.ath + 4) % 4, fin = r.exP === Infinity, ex = clamp(r.ex), lane = -1.9 - r.i * .75; let td = lane, tv, m = {};
    if (out) { tv = Math.max(5, r.v - 1.5 - r.swap.t * 2.6); td = r.swap.t < .4 ? a.d : lane - .6; m = { push: r.swap.t < .32 ? 1 : 0, tired: r.swap.t > .9 ? .8 : 0 }; }
    else { const next = k === 1 && !fin, lead = next && ex > 0 ? lerp(5.5, 1.2, ex) : 5.5 + Math.max(0, (fin ? 0 : r.exP - 15 - r.p)) * .55 + (k - 1) * 7, df = wrapLap(r.p + lead - a.q); if (fin) tv = r.place ? 3 : 4.5; else tv = clamp((next && ex > 0 ? r.v * .72 : r.v * .45) + df * 1.6, 0, next && ex > 0 ? 14 : 9); if (next && ex > 0) { td = lerp(lane, r.d, sstep(.05, .75, ex)); m = { sit: sstep(.55, .95, ex) }; } if (!race.go) { tv = 0; m = { stand: 1 }; } if (r.place === 1 && race.t - r.time > .6) m = { win: 1 }; }
    a.v = damp(a.v, tv, out ? 3 : 5, dt); a.q += a.v * dt; const d0 = a.d; a.d += clamp((td - a.d) * 3.2, -3, 3) * dt; const s = race.s0 + a.q, rad = TR.R + a.d, kk = curve(s), va = a.v * lerp(1, rad / (TR.R + TR.REF), kk); pose(a, s, a.d, va, (a.d - d0) / Math.max(dt, 1e-4), va * va / rad * kk, dt, m); i.pw = va > 6.5 ? .6 : .3; a.sk.glow.value = 0;
  }
  a.sk.update(i, dt); const c = cam.position.distanceTo(t1.set(i.x, 1, i.z)); a.cd = c; a.sk.fade.value = a.r.me && on || G.mode !== 'race' || G.photo ? 1 : sstep(.9, 2.3, c); a.near = c < 8.5; a.sk.shadow(Math.hypot(i.x - G.fx, i.z - G.fz) < 9.5);
  // 날 자국과 얼음 가루
  if (c < 26 && !i.mode.stand) { fv.set(o1.tx * a.v, 0, o1.tz * a.v); const sd = i.k > .5 ? 1 : 0; for (const f of a.sk.feet) { if (f.on && f.l && f.l.distanceToSquared(f.p) < .5) { const w = Math.abs(f.side) > .2 || sd; arena.mark(f.l, f.p, w ? .6 : .32); const n = i.pw * (w ? 1 : .25) * (r.boost > 0 && on ? 2.2 : 1) * (1 + (i.start || 0) * 1.5); if (c < 14 && a.v > 1 && Math.random() < dt * 60 * .55 * n) { const g = sd ? 1 : Math.sign(-f.side) || 1; fx.chip(f.p, fv, sv.set(o1.nx * g, 0, o1.nz * g), 1 + (n * 2 | 0), clamp(.35 + n * .35 + i.k * .25)); } } if (f.on) (f.l ??= v3()).copy(f.p); else f.l = null; } if (i.mode.fall && a.v > 1.5) fx.chip(a.sk.headP, fv, sv.set(o1.nx, 0, o1.nz), 3, 1); }
  if (a.sk.stroke && a.v > 2 && !i.mode.fall && G.mode === 'race') { a.pan *= -1; if (r.me && on) snd.blade(.6 + i.pw * .5, a.pan * .25, i.pw); else if (c < 9) snd.blade(.32 * (1 - c / 9), panOf(a)); }
}
const panOf = a => { const e = cam.matrixWorld.elements; return clamp(((a.i.x - e[12]) * e[0] + (a.i.z - e[14]) * e[2]) / 4, -1, 1); };

// ---------------------------------------------------------------- 카메라
const _fw = v3(), _rt = v3();
function look(px, py, pz, tx, ty, tz, roll = 0) { cam.position.set(px, py, pz); cam.up.set(0, 1, 0); if (roll) { _fw.set(tx - px, 0, tz - pz).normalize(); _rt.set(-_fw.z, 0, _fw.x); cam.up.addScaledVector(_rt, -Math.tan(roll)).normalize(); } cam.lookAt(tx, ty, tz); }
function chase(dt) {
  const r = race.me, p = now(r), s = race.s0 + p, k = curve(s), a = act(r); C.lv = damp(C.lv, r.v, 1.8, dt); const bo = clamp(r.boost * 2.5), sp = sstep(7.5, 14.5, r.v), V = C.view, T = race.t; C.d = damp(C.d, r.d + (V ? .2 : .42), 5, dt); C.sp = sp; C.bo = damp(C.bo || 0, bo, 7, dt);
  const sh = C.shk, nx = Math.sin(T * 47) * Math.sin(T * 31), ny = Math.sin(T * 53 + 1) * Math.sin(T * 37); C.shk = damp(sh, 0, 5, dt); const am = sh * .16 + sp * .006 + C.bo * .010, fall = r.state === 'fall';
  C.fov = damp(C.fov, [60, 70, 76][V] + sp * 15 + C.bo * 6 + (cam.aspect < 1 ? 14 : 0), 5, dt); C.roll = damp(C.roll, k * sstep(5, 11, r.v) * [.13, .17, .46][V], 5, dt);
  if (V === 2 && !fall) { const h = a.sk.headP; place(s + 7, r.d, o2); look(h.x + o1.tx * 0, h.y + .13 + ny * am, h.z, o2.x + o2.nx * nx * am * 4, 1.05, o2.z + o2.nz * nx * am * 4, C.roll); a.hide = true; }
  else { a.hide = false; C.b = damp(C.b, [3.15, 2.2, 3.5][V] + clamp((r.v - C.lv) * .45, -.5, 1) + (fall ? 1.6 : 0), 6, dt); C.h = damp(C.h, [1.5, .72, 1.5][V] - k * .12 + (r.gapB < 3.2 && !V ? .22 : 0), 4, dt); place(s - C.b, C.d, o2); const x = o2.x + o2.nx * nx * am, z = o2.z + o2.nz * nx * am; place(s + 5.5, lerp(C.d, r.d, .5) - k * .3, o2); look(x, C.h + ny * am, z, o2.x, .92, o2.z, C.roll); }
  cam.fov = C.fov; const u = post.mb.uniforms; u.uMB.value = .85; u.uRad.value = sp * .32 + C.bo * .55; post.fin.uniforms.uCA.value = C.bo * .022 + sh * .03; post.focus = 0;
}
/** 얼굴 샷: 선수 a 앞에서 */
function face(a, dist, side, up, fov, aim = 0) { const h = a.sk.headP; place(race.s0 + a.q + dist, a.d + side, o2); t2.set(0, .07, .08).applyQuaternion(a.sk.headQ).add(h); look(o2.x, t2.y + up, o2.z, t2.x + o2.nx * aim, t2.y - .02, t2.z + o2.nz * aim); cam.fov = fov; post.focus = Math.hypot(o2.x - t2.x, o2.z - t2.z); post.mb.uniforms.uRad.value = 0; post.mb.uniforms.uMB.value = .5; post.fin.uniforms.uCA.value = 0; }
function camera(dt) {
  const me = race.me, M = G.mode; act(me).hide = false; let key = M; G.t += 0;
  if (M === 'title') { const w = Math.sin(U.uTime.value * .25), wide = cam.aspect > 1; face(act(me), 1.75 + w * .06, -.42 + w * .05, .02, wide ? 27 : 36, wide ? .33 : 0); if (!wide) cam.lookAt(t2.x, t2.y - .22, t2.z); }
  else if (M === 'intro') { const n = Math.min(line.length - 1, G.t / G.shot | 0), f = G.t / G.shot - n, a = line[n]; key += n; face(a, 1.9 - f * .12, .5 - f * .28 - .1 * (n % 2), .03 - f * .02, 30, cam.aspect > 1 ? .28 : 0); if (C.key !== key) caption(a); }
  else if (M === 'race' && G.photo) { key = 'photo'; const d = race.D; place(race.s0 + d + .35, 6.2, o2); const x = o2.x, z = o2.z; place(race.s0 + d - .5, 1.4, o2); look(x, .72, z, o2.x, .62, o2.z); cam.fov = 44; post.mb.uniforms.uRad.value = 0; const h = act(me).sk.headP; post.focus = Math.hypot(x - h.x, z - h.z); }
  else if (M === 'done' || M === 'end') { const a = act(race.r.find(r => r.place === 1 && !r.dq) || me), b = M === 'end' && G.t > 1.2 ? a : act(me), f = Math.sin(U.uTime.value * .22) * .5; key += b === a; face(b, 2.7, .7 + f, -.12, 36, M === 'end' && cam.aspect > 1 ? .62 : 0); }
  else chase(dt);
  if (key !== C.key) { C.key = key; post.cut = true; if (M === 'race' || M === 'set') { C.d = me.d + .42; C.b = 3.15; C.lv = me.v; chase(1); } }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); act(me).sk.g.visible = !act(me).hide;
}

// ---------------------------------------------------------------- 화면 표시
const E = { rank: $('#rank'), lap: $('#lap'), lapB: $('#lap b'), time: $('#time'), mir: $('#mir'), mb: $('#mir b'), ms: $('#mir span'), cue: $('#cue'), ci: $('#cue i'), cb: $('#cue b'), ck: $('#cue kbd'), ring: $('#ring'), spd: $('#spd b'), ki: [...document.querySelectorAll('#ki i')], st: $('#st'), sti: $('#st i'), toast: $('#toast'), pop: $('#pop'), call: $('#call'), cap: $('#cap'), map: $('#map').getContext('2d') };
const set = (e, v) => { if (e._v !== v) { e._v = v; e.textContent = v; } }, css = (e, k, v) => { const q = '_' + k; if (e[q] !== v) { e[q] = v; e.style.setProperty(k, v); } };
function hudReset() { E.rank.replaceChildren(...race.r.map(r => { const li = document.createElement('li'); li.className = r.me ? 'me' : ''; li.style.setProperty('--c', r.q.look.a); li.append(...['b', 'i', 'span', 'em'].map(t => document.createElement(t))); li.children[2].textContent = r.q.code; r.li = li; return li; })); E.toast.replaceChildren(); E.pop.replaceChildren(); E.cue.className = ''; E.ring.style.opacity = 0; }
function toast(txt, cls = '', sub = '') { const d = document.createElement('div'); d.className = cls; d.textContent = txt; if (sub) { const s = document.createElement('small'); s.textContent = sub; d.append(s); } E.toast.replaceChildren(d); d.onanimationend = () => d.remove(); }
function pop(txt, col, y = .66, x = .5) { const d = document.createElement('div'); d.textContent = txt; d.style.cssText = `left:${x * 100}%;top:${y * 100}%;color:${col}`; E.pop.append(d); d.onanimationend = () => d.remove(); }
function call(t) { E.call.textContent = t; E.call.classList.remove('on'); if (t) { void E.call.offsetWidth; E.call.classList.add('on'); } }
function caption(a) { E.cap.classList.remove('on'); if (!a) return; E.cap.children[0].textContent = a.name; E.cap.children[1].textContent = a.r.q.nat; void E.cap.offsetWidth; E.cap.classList.add('on'); if (G.mode === 'intro') snd.tell(0); }
function cue(cls, icon, txt, key) { const c = 'on ' + cls; if (E.cue._c !== c + txt) { E.cue._c = c + txt; E.cue.className = txt ? c : ''; if (txt) { E.ci.textContent = icon; E.cb.textContent = txt; E.ck.textContent = key; E.ck.style.display = key ? '' : 'none'; } } }
function hud(dt) {
  B.classList.toggle('photo', !!G.photo && G.mode === 'race'); const r = race.me, on = G.mode === 'race' && !r.place, D = race.D; if (G.mode !== 'race' && G.mode !== 'set') { cue('', '', ''); return; }
  set(E.lapB, race.lapsLeft(r)); E.lap.classList.toggle('last', race.lapsLeft(r) <= 1); set(E.time, fmt(race.t)); set(E.spd, Math.round(r.v * 3.6)); css(E.sti, '--v', (r.st / 100).toFixed(2)); E.st.classList.toggle('low', r.st < 25); E.ki.forEach((e, i) => { const v = clamp(r.ki - i); css(e, '--v', v.toFixed(2)); e.classList.toggle('f', v >= 1); });
  if ((G.hud = (G.hud || 0) - dt) <= 0) {
    G.hud = .12; race.order.forEach((x, i) => { css(x.li, '--i', i); set(x.li.children[0], i + 1); const g = x.me ? '' : ((r.p - x.p) / Math.max(r.v, 6)); set(x.li.children[3], x.dq ? '실격' : x.place ? '도착' : x.state === 'fall' ? '넘어짐' : g === '' ? '' : (g < 0 ? '−' : '+') + Math.abs(g).toFixed(2)); x.li.classList.toggle('out', x.state === 'fall' || x.dq); });
    const m = E.map, k = 360 / 70, X = v => 180 + v * k, Z = v => 100 + v * k; m.clearRect(0, 0, 360, 200); m.strokeStyle = '#c5d9e84d'; m.lineWidth = 30; const oval = q => { m.beginPath(); m.arc(X(TR.L / 2), 100, q * k, -Math.PI / 2, Math.PI / 2); m.arc(X(-TR.L / 2), 100, q * k, Math.PI / 2, Math.PI * 1.5); m.closePath(); }; oval(10.9); m.stroke(); m.strokeStyle = '#eaf4fbb0'; m.lineWidth = 3; oval(8); m.stroke(); m.fillStyle = '#ff3b2f'; m.fillRect(X(FIN - TR.L / 2) - 2, Z(8), 4, 5 * k); if (r.exP < Infinity && r.exP - r.p < LAP * .6) { place(race.s0 + r.exP, 1.5, o2); m.fillStyle = '#53f0a4'; m.beginPath(); m.arc(X(o2.x), Z(o2.z), 9, 0, 7); m.fill(); }
    for (const x of [...race.r].reverse()) { place(race.s0 + x.p, x.d + .6, o2); m.beginPath(); m.arc(X(o2.x), Z(o2.z), x.me ? 10 : 7, 0, 7); m.fillStyle = x.q.look.a; m.fill(); m.lineWidth = x.me ? 4 : 1.5; m.strokeStyle = x.me ? '#fff' : '#07101c'; m.stroke(); }
    arena.board(race);
  }
  // 지금 해야 할 일 하나만 말한다
  const g = r.gap, th = r.threat, s = race.s0 + r.p; let wi = 0, wo = 0, wt = 0, ex = 0; E.ring.style.opacity = 0;
  if (!on || r.state === 'fall') cue('', '', '');
  else if (D - r.p < 15) cue('fin', '', r.lunge ? '' : '날 내밀기', 'J');
  else if (r.ex > 0) { const e = r.p - r.exP; cue('ex', '', e < -2.6 ? '교대 준비' : '밀어!', 'J'); ex = 1; E.ring.style.opacity = 1; css(E.ring, '--r', (1 + Math.max(0, -e) * .13).toFixed(2)); }
  else if (th && th.hot) { cue('th ' + th.side, th.side === 'in' ? '◀' : '▶', '막아!', 'K'); wt = 1; }
  else if (g && r.gapA < 3.6 && Math.max(g.in, g.out) > .6 && r.boost <= 0) { const inn = g.in >= g.out * .9; wi = inn ? g.in : 0; wo = inn ? 0 : g.out; if (r.ki >= 1) cue(inn ? 'in' : 'out', inn ? '◀' : '▶', inn ? '인코스 열림' : '아웃코스 열림', 'J'); else cue('dr', '', '기세를 모아라'); }
  else if (r.draft > .4) cue('dr', '', '바람 막이 뒤 · 기세 충전 중'); else cue('', '', '');
  if (th && !wt) wt = .45; const a = g?.a; fx.strip('in', on ? wi : 0, s + .8, a && race.s0 + a.p + 3.2, .25, a && Math.max(.7, a.d - .3), dt); fx.strip('out', on ? wo : 0, s + .8, a && race.s0 + a.p + 3.2, a && a.d + .4, a && a.d + 1.35, dt); fx.strip('th', on ? wt : 0, th && race.s0 + th.b.p, s + .6, th && th.b.d - .3, th && th.b.d + .3, dt); fx.strip('ex', ex, r.exP < Infinity ? race.s0 + r.exP - 1 : undefined, race.s0 + r.exP + 1, .1, 4.2, dt); fx.strip('me', on && r.boost > 0 ? 1 : 0, s - 1.6, s + 1.4, r.d - .5, r.d + .5, dt);
  const sd = post.fin.uniforms.uSide.value, puls = .6 + .4 * Math.sin(race.t * 22); sd.x = damp(sd.x, on && th && th.side === 'in' ? (th.hot ? puls : .18) : 0, 16, dt); sd.y = damp(sd.y, on && th && th.side === 'out' ? (th.hot ? puls : .18) : 0, 16, dt);
}

// ---------------------------------------------------------------- 뒤 거울
function mirror(dt) {
  const r = race.me, b = r.behind, on = G.mode === 'race' && !G.photo && !r.place && b && r.gapB > .9 && r.gapB < (C.pip > .5 ? 6 : 4.6) && b.state !== 'fall' && r.state !== 'fall' && race.t > 4; C.pip = damp(C.pip, on ? 1 : 0, 12, dt); const k = C.pip < .02 ? 0 : C.pip; post.fin.uniforms.uPk.value = k; css(E.mir, 'opacity', k > .8 ? 1 : 0); if (!k || !b) return; set(E.mb, b.q.code + ' ' + act(b).name); set(E.ms, '뒤 ' + r.gapB.toFixed(1) + ' m'); E.mir.classList.toggle('hot', !!r.threat?.hot);
  const a = act(r), h = act(b).sk.headP; place(race.s0 + now(r) + .5, r.d + .12, o2); pcam.position.set(o2.x, 1.12, o2.z); pcam.aspect = pipRT.width / pipRT.height; pcam.fov = clamp(Math.atan(.62 / Math.max(.8, Math.hypot(h.x - o2.x, h.z - o2.z))) * 114.6, 15, 52); pcam.up.set(0, 1, 0); pcam.lookAt(h.x, h.y + .02, h.z); pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); const v = a.sk.g.visible, bm = arena.beams.visible; a.sk.g.visible = arena.beams.visible = false; for (const x of ath) x.sk.detail(x === act(b)); arena.rfl.value = 0; const f = ath.map(x => x.sk.fade.value); for (const x of ath) x.sk.fade.value = 1; R.setRenderTarget(pipRT); R.setClearColor(0x02040a, 1); R.clear(); R.render(scene, pcam); arena.rfl.value = 1; ath.forEach((x, i) => x.sk.fade.value = f[i]); a.sk.g.visible = v; arena.beams.visible = bm; R.setRenderTarget(null);
}

// ---------------------------------------------------------------- 경기 사건
const slow = (k, t) => { G.slowK = k; G.slow = t; };
function on(e) {
  const me = race.me, m = e.r === me, a = e.r && act(e.r), P = a ? panOf(a) : 0, near = a && a.cd < 14;
  switch (e.t) {
    case 'boost': if (m) { snd.boost(); C.shk = Math.max(C.shk, .35); } else if (near) snd.tell(P); if (near) fx.burst(a.sk.feet[0].p, 26, .7); break;
    case 'tell': if (e.a === me) snd.warn(); break;
    case 'empty': snd.empty(); pop('기세 부족', '#9db4c6', .74); break;
    case 'block': if (m) snd.tell(0); break;
    case 'guard': fx.burst(act(e.b).i, 50, 1); if (m) { toast('차단!', 'g', '기세 +1'); snd.guard(); snd.cheer(.8); slow(.3, .2); C.shk = .8; } else if (e.b === me) { toast('막혔다', 'r'); snd.guard(); C.shk = .9; } break;
    case 'bump': if (m || e.b === me) { snd.hit(e.f, P); C.shk = Math.max(C.shk, clamp(e.f * .45, .2, 1)); } else if (near) snd.hit(e.f * .4, P); if (near) fx.burst(a.sk.feet[0].p, 12, .6); break;
    case 'wobble': if (m) { pop('휘청!', '#ffc247'); C.shk = .8; } break;
    case 'fall': a.sv = rand(3.5, 6) * (Math.random() < .5 ? -1 : 1); fx.burst(a.i, 90, 1.3); snd.fall(P); snd.cheer(.7); if (m) { toast('넘어졌다!', 'r', '바로 일어난다'); C.shk = 1.4; } else if (near) toast(e.r.q.code + ' 넘어짐', 'd'); break;
    case 'pad': snd.pad(); fx.burst(a.i, 60, 1); if (m) C.shk = 1.4; break;
    case 'fault': if (m) { snd.whistle(); toast(e.n > 1 ? '실격' : '반칙 경고', 'r', e.why + (e.n > 1 ? ' · 두 번째 반칙' : ' · 한 번 더면 실격')); } else if (e.on === me) { snd.whistle(); toast('상대 반칙', 'a', e.r.q.code + ' ' + e.why); } break;
    case 'pass': if (m) { toast(e.fell ? '틈 돌파!' : e.inside ? '인코스 추월!' : '아웃코스 추월!', 'c', me.rank + '위'); snd.pass(); snd.cheer(1); if (!e.fell) slow(.5, .28); post.fin.uniforms.uFlash.value = .10; } else if (e.b === me) { snd.lost(); toast(me.rank + '위로 밀렸다', 'd', e.r.q.code + (e.inside ? ' 인코스' : ' 아웃코스')); } break;
    case 'lap': if (m && e.left === 1) { snd.bell(); snd.mood = 3; snd.cheer(1); G.last = 1; toast('마지막 한 바퀴', 'a'); } else if (m && race.t > 12) pop('랩 ' + e.tl.toFixed(2), '#eaf4fb', .24, .9); break;
    case 'lunge': if (m) snd.tell(0); break;
    case 'exNear': snd.tick(0); break;
    case 'exchange': { const n = act(e.r), f = e.r.A[e.from]; n.off = clamp(wrapLap(n.q - e.r.p), -1.5, 1.5); n.offd = n.d - e.r.d; f.q = e.r.p - 1.15; f.d = e.r.d; f.v = e.r.v; n.vd = 0; if (near) fx.burst(f.i, 20, .6); if (m) { snd.hit(1.6); if (e.q) snd.boost(); snd.tick(1); C.shk = .5; toast(['교대 어긋남', '좋은 교대', '완벽한 교대!'][e.q], ['d', '', 'g'][e.q], n.name); if (e.q === 2) snd.cheer(.7); } break; }
    case 'finish': snd.cheer(1); arena.flash.value = 26; if (m) finish(); break;
  }
}

// ---------------------------------------------------------------- 흐름
const mode = m => { G.mode = m; G.t = 0; B.className = [m === 'load' ? 'load' : '', m === 'title' ? 'title' : '', m === 'race' || m === 'set' ? 'race' : '', B.classList.contains('touch') ? 'touch' : ''].join(' ').trim(); };
function title() { caption(null); cast('500', 0); race.r.forEach((r, i) => { r.d = [2.2, 3.5, 1.5, 4.5][i]; r.p = [0, -1.6, -2.7, -3.4][i]; }); G.phase = 0; mode('title'); $('#end').hidden = $('#pause').hidden = true; snd.mood = 0; arena.board(null); post.fin.uniforms.uPk.value = 0; for (const c of Object.values(fx.cue)) c.m.visible = false; menu(); }
function begin(skip) { count('start');
  cast(G.kind, G.lvl); $('#end').hidden = $('#pause').hidden = true; G.phase = 0; G.photo = false; G.last = 0; G.fs = 0; G.paused = false; C.key = ''; G.ts = 1; G.slow = 0; line = race.r.map(r => act(r)).sort((a, b) => a.r.me - b.r.me); G.shot = line.length > 4 ? 1.15 : 1.4; snd.mood = 1; snd.cheer(.6); if (race.R.relay) for (const r of race.r) r.A.forEach((a, j) => { if (j) { a.q = r.p + 5.5 + (r.exP - 15) * .55 + (j - 1) * 7; a.d = -1.9 - r.i * .75; } });
  arena.board(race); if (skip) ready(); else mode('intro');
}
function ready() { caption(null); mode('set'); G.phase = 1; G.gun = 0; call('제자리에'); }
function falseStart() { snd.whistle(); if (++G.fs > 1) { race.me.dq = true; race.me.place = race.r.length; race.me.time = 0; race.me.why = '부정 출발 두 번'; call(''); results(); return; } toast('부정 출발', 'r', '총소리를 듣고 출발. 한 번 더면 실격'); G.phase = 1; G.t = -1.2; G.gun = 0; call(''); }
function finish() { count('finish'); G.photo = false; G.ts = 1; mode('done'); snd.mood = 0; if (race.me.rank === 1 && !race.me.dq) snd.horn(); call(''); G.last = 0; }
function results() {
  const me = race.me, o = [...race.r]; for (const r of o) if (!r.place) r.time = race.t + (race.D - r.p) / Math.max(r.v, 9); o.sort((a, b) => a.dq - b.dq || (a.time || 1e9) - (b.time || 1e9)); const n = o.indexOf(me) + 1, key = bestKey(), best = { ...(store.get().best || {}) }, rec = !me.dq && n && (!best[key] || me.time < best[key]); if (rec) { best[key] = me.time; store.set({ best }); }
  const b = $('#end'); b.querySelector('.ev').textContent = SEX[G.sex] + ' ' + race.R.name + ' · ' + LEVEL[G.lvl].name; const h = b.querySelector('h2'); h.textContent = me.dq ? '실격' : n === 1 ? '금메달' : n === 2 ? '은메달' : n === 3 ? '동메달' : n + '위'; h.className = n === 1 && !me.dq ? 'w' : ''; b.querySelector('.why').textContent = me.dq ? me.why || '반칙 두 번으로 실격됐다.' : '';
  b.querySelector('ol').replaceChildren(...o.map((r, i) => { const li = document.createElement('li'); li.className = r.me ? 'me' : ''; li.style.setProperty('--c', r.q.look.a); for (const [t, x] of [['b', r.dq ? '–' : i + 1], ['i', ''], ['b', r.q.code], ['span', race.R.relay ? r.q.nat : r.q.name], ['em', r.dq ? '실격' : fmt(r.time)]]) { const e = document.createElement(t); e.textContent = x; li.append(e); } return li; }));
  b.querySelector('dl').replaceChildren(...[['추월', me.passes + '번'], ['차단', me.blocks + '번'], ['최고 속도', (me.top * 3.6).toFixed(1) + ' km/h'], ['가장 빠른 랩', me.best ? me.best.toFixed(2) : '–'], [rec ? '새 최고 기록' : '최고 기록', best[key] ? fmt(best[key]) : '–']].map(([t, d]) => { const w = document.createElement('div'), a = document.createElement('dt'), c = document.createElement('dd'); a.textContent = t; c.textContent = d; w.append(a, c); return w; }));
  mode('end'); b.hidden = false; $('#again').focus({ preventScroll: true });
}
function pause(on = !G.paused) { if (G.mode !== 'race' && G.mode !== 'set' || on === !!G.paused) return; G.paused = on; $('#pause').hidden = !on; if (on) $('#res').focus(); }
function flow(dt) {
  G.t += dt; const me = race.me;
  if (G.mode === 'intro' && G.t > G.shot * line.length) ready();
  else if (G.mode === 'set') { if (G.phase === 1 && G.t > 1.3) { G.phase = 2; call('준비'); G.gun = G.t + rand(1.2, 2.4); G.arm = false; } else if (G.phase === 2 && G.t > G.gun) { G.phase = 3; call(''); snd.gun(); arena.flash.value = 14; mode('race'); snd.mood = 2; race.start(); G.react = 0; } }
  else if (G.mode === 'race') { const left = race.D - me.p, close = Math.min(me.gapA ?? 99, me.gapB ?? 99) < 2; if (!G.photo && left < 4.6 && close && me.state !== 'fall') G.photo = true; G.ts = G.photo ? .26 : left < 11 && close ? .6 : 1; }
  else if (G.mode === 'done' && G.t > 3) results();
}

// ---------------------------------------------------------------- 입력
const K = { left: 0, right: 0, push: 0 }, MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'push', ArrowUp: 'push', KeyW: 'push', KeyJ: 'act', KeyX: 'act', KeyK: 'block', KeyZ: 'block', KeyC: 'view', Escape: 'pause', KeyP: 'pause' };
function press(k) {
  if (G.mode === 'intro') { if (k !== 'pause') ready(); return; } if (k === 'pause') return pause(); if (G.paused) return; if (k === 'view') { C.view = (C.view + 1) % 3; C.key = ''; store.set({ view: C.view }); return; } if (k in K) K[k] = 1; if (G.mode === 'set' && G.phase === 2 && k === 'push') return falseStart(); if (G.mode !== 'race') return; const me = race.me;
  if (k === 'push' && !G.react) { G.react = race.t; if (race.t < .32) { me.v += .9; toast('번개 출발!', 'c', race.t.toFixed(2) + '초'); } } if (k === 'act') { race.attack(me); G.side = me.gap && me.gap.out > me.gap.in * 1.1 ? .5 : -1; } if (k === 'block') race.block(me);
}
function steer(dt) { const me = race.me, I = me.in; let w = K.right - K.left; if (!w && me.boost > 0 && me.gap && me.gapA < 4) w = G.side || -1; I.steer = Math.abs(w) < .01 && Math.abs(I.steer) < .05 ? 0 : damp(I.steer, w, 14, dt); I.push = K.push; }
addEventListener('keydown', e => { const k = MAP[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; if (['title', 'end', 'load'].includes(G.mode) || !$('#help').hidden) { if (k === 'pause') $('#help').hidden = true; return; } if (G.paused && k !== 'pause') return; e.preventDefault(); snd.unlock(); if (!e.repeat) press(k); });
addEventListener('keyup', e => { const k = MAP[e.code]; if (k in K) K[k] = 0; });
addEventListener('blur', () => { K.left = K.right = K.push = 0; if (!G.manual) pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); snd.x?.suspend(); } else snd.x?.resume(); });
addEventListener('pointerdown', e => { snd.unlock(); if (e.pointerType === 'touch') B.classList.add('touch'); if (G.mode === 'intro') ready(); }); addEventListener('contextmenu', e => e.preventDefault()); if (coarse) B.classList.add('touch');
for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.k, up = () => { b.classList.remove('on'); if (k in K) K[k] = 0; }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); press(k); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
function menu() { for (const [id, k] of [['#sex', 'sex'], ['#evt', 'kind'], ['#lvl', 'lvl']]) for (const b of document.querySelectorAll(id + ' button')) b.setAttribute('aria-checked', String(G[k]) === b.dataset.v); const t = store.get().best?.[bestKey()]; $('#rec').textContent = t ? '내 최고 기록 ' + fmt(t) : '아직 기록이 없다. 첫 기록을 남겨 보자.'; }
$('#sex').addEventListener('click', async e => {
  const b = e.target.closest('button'), v = b?.dataset.v; if (!v || v === G.sex || G.busy) return; G.busy = 1; snd.unlock(); snd.ui(); $('#go').disabled = true; b.setAttribute('aria-busy', 'true'); $('#rec').textContent = SEX[v] + ' 선수를 불러오는 중';
  try { await roster(v); G.sex = v; store.set({ sex: v }); title(); } catch (x) { console.error(x); Skater.load(SETS[G.sex]); $('#rec').textContent = '선수를 불러오지 못했다. 연결을 확인하고 다시 눌러 보자.'; } G.busy = 0; $('#go').disabled = false; b.removeAttribute('aria-busy');
});
for (const [id, k] of [['#evt', 'kind'], ['#lvl', 'lvl']]) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G[k] = k === 'lvl' ? +b.dataset.v : b.dataset.v; store.set({ [k]: G[k] }); snd.unlock(); snd.ui(); menu(); });
const go = skip => { snd.unlock(); snd.ui(); if (B.classList.contains('touch') && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); document.activeElement?.blur(); begin(skip); };
$('#go').onclick = () => go(false); $('#again').onclick = () => go(true); $('#re2').onclick = () => go(true); $('#home').onclick = $('#quit').onclick = () => { G.paused = false; title(); }; $('#res').onclick = () => pause(false); $('#menuBtn').onclick = () => pause(true); $('#how').onclick = () => { $('#help').hidden = false; $('.close').focus(); }; $('.close').onclick = () => $('#help').hidden = true; $('#vol').oninput = e => { snd.setVol(+e.target.value); store.set({ vol: +e.target.value }); };

// ---------------------------------------------------------------- 한 프레임
let last = 0, ms = 16, slowN = 0;
function frame(dt) {
  if (G.paused) dt = 0; G.slow = Math.max(0, G.slow - dt); const ts = Math.min(G.ts, G.slow > 0 ? G.slowK : 1); G.tk = damp(G.tk ?? 1, ts, 20, dt); const sd = dt * G.tk; U.uTime.value += sd; flow(dt); const me = race.me;
  if (race.go) { G.acc += sd; steer(sd); while (G.acc >= H) { G.acc -= H; race.step(H); for (const e of race.ev.splice(0)) on(e); } } else race.ev.length = 0;
  const f = act(me).i; G.fx = f.x || 0; G.fz = f.z || 0; for (const a of ath) pump(a, sd || 1e-5); camera(dt || 1e-5); if (dt) { hud(dt); const v = me.v; place(race.s0 + me.p, me.d, o2); t1.set(o2.tx * v, 0, o2.tz * v); fx.step(sd, cam, G.mode === 'race' && !G.photo ? t1 : t1.set(0, 0, 0)); }
  const foc = G.mode === 'race' || G.mode === 'set' ? place(race.s0 + me.p + 2.4, me.d, o2) : act(me).i; arena.focus(foc, 7.5); const last1 = race.lapsLeft(me) <= 1 && G.mode === 'race'; arena.exc.value = damp(arena.exc.value, G.mode === 'race' ? .35 + .3 * (me.p / race.D) + (last1 ? .35 : 0) + (snd.sw || 0) * .3 : G.mode === 'done' ? 1 : .22, 3, dt); arena.flash.value = damp(arena.flash.value, G.mode === 'intro' || last1 ? 3 : .8, 1.6, dt); arena.pulse.value = damp(arena.pulse.value, last1 ? .75 : 0, 3, dt); const u = post.fin.uniforms; u.uFlash.value = damp(u.uFlash.value, 0, 9, dt);
  snd.update(dt, { exc: arena.exc.value, v: G.mode === 'race' ? me.v : 0, lean: act(me).i.k || 0, st: me.st, race: G.mode === 'race' && !me.place, mute: G.paused });
  R.info.reset(); for (const a of ath) a.sk.detail(false); const hv = act(me).sk.g.visible; act(me).sk.g.visible = true; arena.prep(cam, W, Hh); act(me).sk.g.visible = hv; mirror(dt); for (const a of ath) a.sk.detail(a.near); post.render(scene, cam, sd || .016);
}
function loop(t) {
  requestAnimationFrame(loop); if (G.manual) return; const raw = Math.min(200, t - last); last = t; frame(Math.min(.05, raw / 1000)); if (document.hidden || raw > 150) return; ms = lerp(ms, raw, .04);
  if (ms > 21 && ++slowN > 90) { slowN = 0; if (scale > .6) { scale *= .85; resize(); } else if (tier !== 'low') { store.set({ tier: tier === 'high' ? 'mid' : 'low' }); if (arena.dl[1]) arena.dl[1].castShadow = false; } } else if (ms < 19) slowN = 0; // 느리면 해상도부터 낮추고, 그래도 느리면 다음 실행부터 한 단계 가볍게
}
const SETS = {}; // 여자·남자 모형은 고른 쪽만 내려받는다
async function roster(sex, pr) {
  if (!SETS[sex]) { const t = sex === 'w' ? 'w' : '', S = (f, s) => loadTex('assets/skin_' + t + f + '.webp', { srgb: s, aniso: 8 }, pr), [A, skinA, skinB, skinN] = await Promise.all([loadZnk('assets/skater' + (t && '_w') + '.txt', pr), S('a', true), S('b', true), S('n', false)]); A.tex = { skinA, skinB, skinN }; SETS[sex] = A; }
  Skater.load(SETS[sex]);
}
(async () => {
  let got = 0; const pr = n => { got += n; $('#boot i').style.setProperty('--p', clamp(got / (G.sex === 'w' ? 4.97e6 : 5.45e6)).toFixed(3)); };
  await Promise.all([roster(G.sex, pr), document.fonts.load('40px BHS', '쇼'), document.fonts.load('600 16px PRE', '쇼')]);
  arena = new Arena(R, scene, Q); post = new Post(R, Q); fx = new Fx(scene, Q); resize(); addEventListener('resize', resize); title(); frame(.016); Object.assign(window, { G, C, K, frame, begin, title, press, ready, results, R, arena, post, fx, U, Skater, snd }); Object.defineProperties(window, { race: { get: () => race }, ath: { get: () => ath }, act: { value: act } }); window.READY = 1; count('ready'); requestAnimationFrame(t => { last = t; loop(t); });
})().catch(e => { console.error(e); $('#boot p').textContent = '그래픽을 불러오지 못했어요. 새로고침하거나 최신 브라우저로 열어 주세요.'; });
