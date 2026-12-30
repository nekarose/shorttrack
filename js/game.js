// 쇼트트랙: 경기 진행, 카메라, 화면 표시
import { THREE, v3, clamp, lerp, sstep, damp, wrap, rand, loadZnk, loadTex } from './core.js';
import { Race, RACES, LEVEL, TR, FIN, LAP, HALF, place, curve } from './sim.js';
import { CH, LAST, SKILL, cost, can, buy, earn, foeArt, fresh, tidyName, stage, age, power, advance } from './career.js'; import { SHAPE, BANG, TONE, IRIS, HAIR, plain, chance, tidy, kidOf } from './face.js'; import { Skater, U } from './skater.js'; import { Arena } from './arena.js'; import { Post } from './post.js'; import { Fx } from './fx.js'; import { Snd } from './audio.js';

const $ = s => document.querySelector(s), B = document.body, H = 1 / 90;
const TIER = {
  high: { trail: 4096, ice: 4096, crowd: .92, shadow: 2048, shadows: 2, refl: .5, msaa: 4, mb: 1, spray: 1100, pr: 2 },
  mid: { trail: 2048, ice: 2048, crowd: .8, shadow: 1024, shadows: 1, refl: .35, msaa: 2, mb: 1, spray: 600, pr: 1.5 },
  low: { trail: 2048, ice: 2048, crowd: .55, shadow: 1024, shadows: 1, refl: .25, msaa: 0, mb: 1, spray: 300, pr: 1 },
  min: { trail: 1024, ice: 2048, crowd: .55, shadow: 1024, shadows: 1, refl: .25, msaa: 0, mb: 1, spray: 150, pr: 1, min: 1 }, // 반사 없음, 관중 절반, 가벼운 선수 모형. 달리는 중에도 켤 수 있다: lighten()
};
const L = (a, b, c, h, v, x = {}) => ({ a, b, c, h, v, ...x });
const TEAMS = [ // 이름은 모두 지어낸 것이다
  { code: 'KOR', nat: '대한민국', style: { pace: 0, aggr: .7 }, look: L('#c8141e', '#0c1430', '#f2f4f8', '#f4f6fa', 0),
    w: [['한유설', { num: '7', size: .93 }], ['서나린', { face: 1, num: '12', size: .91 }], ['문가온', { face: 2, num: '24', size: .92 }], ['강해솔', { face: 4, num: '3', size: .94 }]],
    m: [['한도윤', { num: '7' }], ['서지훈', { face: 1, num: '12' }], ['문태오', { face: 3, num: '24', size: .98 }], ['강이안', { face: 4, num: '3', size: 1.02 }]] },
  { code: 'NED', nat: '네덜란드', art: 'blk', style: { pace: .5, aggr: .6 }, look: L('#f06a10', '#141414', '#ffffff', '#f06a10', 1),
    w: [['베르메이르', { face: 4, lens: 0xffffff, num: '31', size: .97, hair: '#8a6232' }], ['더 보스', { face: 0, num: '8', size: .96, hair: '#b98d4e' }], ['판 달런', { face: 3, num: '15', size: .98, hair: '#4a2c18' }], ['호흐란트', { face: 1, num: '20', size: .95, hair: '#a5713a' }]],
    m: [['베르호번', { face: 2, lens: 0xffffff, num: '31', size: 1.03, tone: [1.06, .98, .95] }], ['더 라위터', { face: 0, num: '8', tone: [1.08, 1, .97] }], ['판 달', { beard: 1, face: 4, num: '15', size: 1.04 }], ['미더마', { face: 1, num: '20', tone: [1.05, .98, .95] }]] },
  { code: 'ITA', nat: '이탈리아', art: 'gun', style: { pace: -.4, aggr: .9 }, look: L('#1560c8', '#0a1a3a', '#ffffff', '#1560c8', 2),
    w: [['카펠리', { face: 3, num: '12', size: .92, tone: [.93, .87, .80], hair: '#1d120c' }], ['몬타나리', { face: 0, num: '44', size: .93, tone: [.90, .83, .76], hair: '#2a180f' }], ['그라시', { face: 2, num: '9', size: .91, tone: [.95, .90, .84], hair: '#3a2214' }], ['루비니', { face: 1, num: '27', size: .94, tone: [.92, .85, .78], hair: '#1d120c' }]],
    m: [['로시니', { face: 1, num: '12', size: .98 }], ['벨루치', { face: 3, num: '44' }], ['콘티니', { beard: 1, face: 0, num: '9' }], ['마르케티', { face: 2, num: '27' }]] },
  { code: 'CAN', nat: '캐나다', art: 'two', style: { pace: .1, aggr: .75 }, look: L('#e8e8ec', '#111111', '#d01020', '#111111', 1),
    w: [['샤르티에', { face: 4, lens: 0xffaa66, num: '5', size: .94, hair: '#6e2f16' }], ['맥레이', { face: 3, num: '18', size: .95, tone: [.56, .47, .42], hair: '#120c0a' }], ['뒤랑', { face: 2, num: '33', size: .92, hair: '#3a2214' }], ['페리', { face: 1, num: '61', size: .95, hair: '#9a6a34' }]],
    m: [['르블랑', { beard: 1, face: 3, lens: 0xffaa66, num: '5' }], ['매켄지', { face: 4, num: '18', tone: [.8, .72, .68] }], ['트랑블레', { face: 1, num: '33', tone: [1.06, .98, .95] }], ['오코너', { face: 0, num: '61' }]] },
  { code: 'HUN', nat: '헝가리', art: 'toe', style: { pace: -.2, aggr: .45 }, look: L('#0f8a4c', '#0d1c17', '#ffffff', '#0f8a4c', 0),
    w: [['셀레시', { face: 0, num: '14', size: .93, hair: '#4a2c18' }]],
    m: [['너지', { face: 4, num: '14', tone: [1.05, .98, .95] }]] },
  { code: 'KAZ', nat: '카자흐스탄', art: 'out', style: { pace: .3, aggr: .85 }, look: L('#17a6a6', '#0b2a33', '#ffd23a', '#ffd23a', 2),
    w: [['누르베코바', { face: 3, lens: 0x88ddff, num: '40', size: .92, tone: [1.03, .98, .95] }]],
    m: [['아흐메토프', { beard: 1, face: 0, lens: 0x88ddff, num: '40' }]] },
];
const ARTS = ['', 'in', 'out', 'toe', 'gun', 'blk']; // 클럽 선수의 장기 (CLUB 차례)
// 선수 생활: 국내 대회는 클럽끼리, 뽑힌 뒤에는 대표 옷을 입는다. 라이벌은 끝까지 따라온다
const CLUB = [['한강 클럽', 'HAN', L('#2aa7e0', '#0e2238', '#ffffff', '#2aa7e0', 0)], ['대관령 클럽', 'DGL', L('#f2b21c', '#1a1a1a', '#ffffff', '#f2b21c', 1)], ['무등 클럽', 'MDG', L('#2f9e5a', '#10241a', '#ffffff', '#eaf4ee', 2)], ['해운대 클럽', 'HUD', L('#8a4fd0', '#1b1230', '#ffffff', '#8a4fd0', 0)], ['팔공 클럽', 'PLG', L('#e77aa8', '#2a1420', '#ffffff', '#ffffff', 1)], ['한라 클럽', 'HLA', L('#d8dee6', '#22303c', '#f07a1a', '#f07a1a', 2)]];
// 라이벌과 또래: 어릴 때부터 끝까지 같은 얼굴이라 한눈에 알아볼 수 있게 생김새를 크게 벌려 놓는다
const M = (o, x) => ({ mk: { ...plain(), ...o }, ...x });
const RIVAL = { w: ['차은솔', M({ base: 4, tone: 0, bang: 3, tilt: .9, eye: -.35, wid: -.3, brow: -.5, gap: -.2 }, { num: '1', size: .94 })], m: ['차강현', M({ base: 2, bang: 4, eye: -.3, tilt: .9, jaw: .3, brow: -.6, gap: -.2 }, { num: '1', size: 1.01 })] };
const LOCAL = {
  w: [['노다인', M({ base: 1, hair: 1, bang: 1, wid: 1, chk: 1, eye: .1, gap: .7, nose: -.6, mou: -.5 }, { num: '21', size: .92 })], ['민서율', M({ base: 2, tone: 2, bang: 0, wid: -1, jaw: -.8, chin: .9, chk: -.7, eye: -1, tilt: .2 }, { num: '16', size: .93 })], ['배지우', M({ tone: 0, hair: 2, bang: 2, frk: 1, tilt: -.6, gap: .4, eye: .9, lip: .7 }, { num: '35', size: .91 })], ['유채린', M({ base: 0, tone: 2, hair: 4, bang: 4, jaw: .9, wid: .4, eye: -.6, mou: 1, tilt: .6, nose: .6 }, { num: '9', size: .94 })]],
  m: [['노건우', M({ base: 1, tone: 2, bang: 1, wid: .7, chk: .6, eye: -.9, gap: .7, nose: -.6 }, { num: '21' })], ['민태겸', M({ base: 3, tone: 0, hair: 1, bang: 3, wid: -1, jaw: -.8, chin: .9, chk: -.7 }, { num: '16', size: .98 })], ['배시온', M({ tone: 0, hair: 2, bang: 2, frk: 1, tilt: -.6, eye: .9, gap: .4, lip: .5 }, { num: '35', size: 1.02 })], ['유한결', M({ base: 0, tone: 2, bang: 0, jaw: 1, wid: .4, eye: -.6, tilt: .4, mou: 1, wing: .9 }, { num: '9' })]],
};
function squad(s, c) {
  const all = TEAMS[0][G.sex], me = c.name ? [[c.name, all[0][1]], ...all.slice(1)] : all, rv = RIVAL[G.sex], n = RACES[s.kind].n, one = { pw: power(c), mk: c.face }, kid = kidOf(CH[c.ch].age), lv = foeArt(c.ch), riv = { art: 'in', tag: 'CHA', rival: 1, bar: '#ffc247', style: { pace: -.1, aggr: .9 }, edge: .003, who: [rv] };
  if (s.kind === 'relay') return [{ ...TEAMS[0], ...one, who: [me[0], rv, me[1], me[2]] }, ...TEAMS.slice(1, 4).map(t => ({ ...t, sp: { [t.art]: lv }, who: t[G.sex] }))];
  const T = s.world ? [{ ...TEAMS[0], ...one, who: me }, { ...TEAMS[0], look: { ...TEAMS[0].look, h: '#ffc247' }, ...riv }, ...({ 0: [2, 3], 1: [1, 5] }[c.ch === LAST ? c.rd : 9] || (c.ch === LAST ? [1, 2, 3, 5] : [4, 5, 1, 3])).map(i => ({ ...TEAMS[i], who: TEAMS[i][G.sex] }))]
    : CLUB.map(([nat, code, look], i) => ({ nat, code, look, art: ARTS[i], style: TEAMS[i].style, ...(i ? i > 1 ? { who: [LOCAL[G.sex][i - 2]] } : riv : { ...one, who: me }) }));
  return T.slice(0, n).map((t, i) => ({ ...t, ...(i && lv && { sp: { [t.art]: lv } }), size: s.size, build: s.build, kid }));
}
const count = n => { try { window.goatcounter?.count?.({ path: 'shorttrack/' + n, title: 'shorttrack/' + n, event: true }); } catch { } }; // 방문 집계: 무엇을 했는지 이름만 보낸다
const store = { get: () => { try { return JSON.parse(localStorage.shorttrack || '{}'); } catch { return {}; } }, set: o => { try { localStorage.shorttrack = JSON.stringify({ ...store.get(), ...o }); } catch { } } };
const fmt = t => t >= 60 ? `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0')}` : t.toFixed(2);

// ---------------------------------------------------------------- 준비
const mem = store.get(), coarse = matchMedia('(pointer:coarse)').matches, tier = new URLSearchParams(location.search).get('q') || mem.tier || (/CrOS/.test(navigator.userAgent) ? 'min' : navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 ? 'low' : coarse ? 'mid' : 'high'), Q = { ...(TIER[tier] || TIER.high) };
const R = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: navigator.webdriver }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .08, 170), pcam = new THREE.PerspectiveCamera(30, 2.6, .1, 120), snd = new Snd(); snd.vol = mem.vol ?? .8; $('#vol').value = snd.vol;
let arena, post, fx, pipRT, W = 1, Hh = 1, scale = 1;
function resize() {
  const w = innerWidth, h = innerHeight; let pr = Math.min(devicePixelRatio || 1, Q.pr); pr = Math.min(pr, Math.sqrt(3.7e6 / (w * h))) * scale; R.setPixelRatio(pr); R.setSize(w, h, false); W = Math.round(w * pr); Hh = Math.round(h * pr); post.size(W, Hh); cam.aspect = w / h;
  const mw = clamp(w * .25, 170, 400), mh = mw / 2.7, top = h < 640 ? 58 : 82; post.fin.uniforms.uPip.value.set(.5 - mw / w / 2, 1 - (top + mh) / h, mw / w, mh / h); const m = $('#mir').style; m.left = (w - mw) / 2 + 'px'; m.width = mw + 'px'; m.top = top + mh + 4 + 'px'; pipRT?.dispose(); pipRT = new THREE.WebGLRenderTarget(Math.round(mw * pr), Math.round(mh * pr), { type: THREE.HalfFloatType, samples: Q.msaa ? 4 : 0 }); post.fin.uniforms.tP.value = pipRT.texture;
}

// ---------------------------------------------------------------- 상태
const G = { mode: 'load', sex: mem.sex || 'w', kind: mem.kind || '500', lvl: mem.lvl ?? 'cup', play: mem.play || 'career', cr: fresh(), cf: 1, t: 0, ts: 1, slow: 0, slowK: 1, acc: 0, phase: 0, manual: false };
const C = { b: 4, d: 1, h: 1.6, fov: 66, shk: 0, view: mem.view || 0, roll: 0, lv: 0, pip: 0, key: '' };
let race = null, ath = [], line = []; // ath: 화면 속 선수. {sk, r, j, i(자세 입력), q,d(계주 대기 자리), v}
const evtKey = () => (G.sex === 'w' ? 'w' : '') + G.kind, bestKey = () => isCar() ? (G.sex === 'w' ? 'w' : '') + 'c' + G.cr.ch + G.cr.rd : evtKey() + level(), SEX = { w: '여자', m: '남자' };
// 대회: 예선(신예) → 준결승(국가대표) → 결승(세계 정상). 상위 절반이 올라가고, 떨어지면 대회마다 한 번 같은 경기를 다시 뛴다
const CUP = ['예선', '준결승', '결승'], FIELD = [[0, 3, 4, 5], [0, 2, 3, 5], [0, 1, 2, 3]], MEDAL = ['', '금메달', '은메달', '동메달'], isCar = () => G.play === 'career', isCup = () => !isCar() && G.lvl === 'cup', level = () => isCup() ? G.cup.round : G.lvl;
const myCup = () => { const c = store.get().cup; return c && c.k === evtKey() && c.round in CUP ? c : { k: evtKey(), round: 0, rep: 1 }; };
const career = () => { const c = { ...fresh(), ...store.get().career?.[G.sex] }; c.face = tidy(c.face); c.name = tidyName(c.name); if (Array.isArray(c.up)) c.up = {}; return CH[c.ch]?.races[c.rd] ? c : { ...fresh(), face: c.face, name: c.name }; }, keep = c => store.set({ career: { ...store.get().career, [G.sex]: c } });
const rv = t => $t(t).replace('{r}', $t(RIVAL[G.sex][0])), years = n => EN ? 'Age ' + n : n + '살', medals = a => EN ? a.map((n, i) => n + 'GSB'[i]).join(' ') : a.map((n, i) => ['금', '은', '동'][i] + ' ' + n).join(' · '), meet = s => $t(s.title) + (EN ? ' · ' : ' ') + $t(s.name), house = f => { G.cf = snd.hall = f; arena.crowd.count = arena.crowdN * (Q.min ? .5 : 1) * f | 0; };
const now = r => r.p + (race.go && r.state !== 'set' ? r.v * G.acc : 0);
const act = r => r.A[r.ath];

const teams = (kind, field) => { const K = RACES[kind]; return (field && K.n === 4 && !K.relay ? field.map(i => TEAMS[i]) : TEAMS.slice(0, K.n)).map((t, i) => ({ ...t, who: t[G.sex], mk: i ? null : career().face })); };
function cast(kind, lvl, T) {
  for (const a of ath) a.sk.dispose(); ath = []; const K = RACES[kind]; race = new Race(kind, lvl, T.map((t, i) => ({ name: $t(t.who[0][0]), code: t.tag || t.code, nat: $t(t.nat), me: i === 0, look: t.bar ? { ...t.look, a: t.bar } : t.look, style: t.style, pw: t.pw, edge: t.edge, rival: t.rival, sp: t.sp, art: t.sp?.[t.art] ? t.art : '' })));
  race.r.forEach((r, i) => { r.A = T[i].who.slice(0, K.relay ? 4 : 1).map(([name, x], j) => { const a = { r, j, name: $t(name), sk: new Skater({ ...T[i].look, ...x, size: (x.size || 1) * (T[i].size || 1), kid: T[i].kid || 0, build: T[i].build, mk: x.mk || (j ? null : T[i].mk), code: T[i].code }).addTo(scene), i: { mode: {} }, q: r.p + 9 + j * 7, d: -2 - i * .7, v: 0, vd: 0, spin: 0, sv: 0, off: 0, offd: 0, pan: 1 }; ath.push(a); return a; }); });
  arena.clearTrail(); G.acc = 0; hudReset();
}

// ---------------------------------------------------------------- 선수를 얼음 위에 세운다
const o1 = {}, o2 = {}, fv = v3(), sv = v3(), t1 = v3(), t2 = v3();
function pose(a, s, d, v, vd, ac, dt, m) {
  place(s, d, o1); const i = a.i, k = curve(s); a.vd = damp(a.vd, vd, 14, dt); const vf = Math.max(v, 1.5); i.x = o1.x; i.z = o1.z; i.yaw = Math.atan2(o1.tx * vf + o1.nx * a.vd, o1.tz * vf + o1.nz * a.vd); i.k = k * sstep(3, 8, v); i.v = v; i.lean = Math.atan(ac / 9.81) * sstep(1, 6, v); i.mode = m; i.spin = a.spin;
}
const wrapLap = x => ((x + LAP / 2) % LAP + LAP) % LAP - LAP / 2;
function pump(a, dt) {
  const r = a.r, i = a.i, on = a.j === r.ath; i.joy = r.place && race.t - r.time > .25 ? r.glad ??= r.dq ? 0 : r.place === 1 ? 1 : r.me ? r.place <= (isCar() ? stage(G.cr).need || 3 : 3) ? .9 : .35 : r.place < 4 ? .5 : .15 : 0; const glad = i.joy > .8; i.look = 0; i.guard = 0; i.start = 0; i.nod = 0;
  if (a.sv) { a.sv *= Math.exp(-1.1 * dt); a.spin += a.sv * dt; }
  if (on) {
    const e = Math.exp(-7 * dt); a.off *= e; a.offd *= e; const p = now(r) + a.off, fall = r.state === 'fall', lun = r.lunge > 0 && r.lunge < .6, won = r.place === 1 && !r.dq; if (!fall && a.spin) { a.sv = 0; a.spin = damp(wrap(a.spin), 0, 6, dt); if (Math.abs(a.spin) < .01) a.spin = 0; }
    pose(a, race.s0 + p, r.d + r.vd * G.acc + a.offd, r.v, r.vd, r.ac, dt, { stand: (G.phase < 2 && !race.go) || (glad && !won) ? 1 : 0, set: G.phase === 2 || (race.go && r.tm > 0 && r.state === 'skate') ? 1 : 0, lunge: lun ? 1 : 0, fall: fall ? 1 : 0, win: won && r.time < race.t - .5 ? 1 : 0, tired: r.place && !won && !glad ? 1 : 0 });
    i.two = r.sp.two && !r.place && (r.push || r.boost > 0) ? 1 : 0;
    i.pw = r.place ? .1 : r.push || r.boost > 0 ? 1 : r.draft > .3 ? .28 : .45; i.start = race.go && race.t < 7 && !r.leg ? 1 - sstep(4, 9.5, r.v) : 0; if (r.state === 'stumble') { i.lean += Math.sin(race.t * 21) * .22; i.pw = .2; }
    if (r.threat && !r.place) i.look = (r.threat.side === 'in' ? 1 : -1) * (r.threat.hot ? 1.0 : .55) * (1 - i.k * .6); if (r.blk > 0) i.guard = r.blkD < r.d + .05 ? 1 : -1; else if (r.atk && r.boost > 0) i.guard = r.atk.side * .45;
    a.sk.glow.value = damp(a.sk.glow.value, r.boost > 0 ? 1 : 0, 9, dt); a.q = p; a.d = r.d; a.v = r.v;
  } else { i.two = 0; // 계주: 기다리는 동료는 안쪽 얼음을 돌다가 교대 자리로 들어온다
    const out = r.swap && r.swap.from === a.j, k = (a.j - r.ath + 4) % 4, fin = r.exP === Infinity, ex = clamp(r.ex), lane = -1.9 - r.i * .75; let td = lane, tv, m = {};
    if (out) { tv = Math.max(5, r.v - 1.5 - r.swap.t * 2.6); td = r.swap.t < .4 ? a.d : lane - .6; m = { push: r.swap.t < .32 ? 1 : 0, tired: r.swap.t > .9 ? .8 : 0 }; }
    else { const next = k === 1 && !fin, lead = next && ex > 0 ? lerp(5.5, 1.2, ex) : 5.5 + Math.max(0, (fin ? 0 : r.exP - 15 - r.p)) * .55 + (k - 1) * 7, df = wrapLap(r.p + lead - a.q); if (fin) tv = r.place ? 3 : 4.5; else tv = clamp((next && ex > 0 ? r.v * .72 : r.v * .45) + df * 1.6, 0, next && ex > 0 ? 14 : 9); if (next && ex > 0) { td = lerp(lane, r.d, sstep(.05, .75, ex)); m = { sit: sstep(.55, .95, ex) }; } if (!race.go) { tv = 0; m = { stand: 1 }; } if (r.place === 1 && race.t - r.time > .6) m = { win: 1 }; }
    a.v = damp(a.v, tv, out ? 3 : 5, dt); a.q += a.v * dt; const d0 = a.d; a.d += clamp((td - a.d) * 3.2, -3, 3) * dt; const s = race.s0 + a.q, rad = TR.R + a.d, kk = curve(s), va = a.v * lerp(1, rad / (TR.R + TR.REF), kk); pose(a, s, a.d, va, (a.d - d0) / Math.max(dt, 1e-4), va * va / rad * kk, dt, m); i.pw = va > 6.5 ? .6 : .3; a.sk.glow.value = 0;
  }
  if (G.mode === 'face') i.yaw += G.yaw; a.sk.update(i, dt); const c = cam.position.distanceTo(t1.set(i.x, 1, i.z)); a.cd = c; a.sk.fade.value = a.r.me && on || G.mode !== 'race' || G.photo ? 1 : sstep(.9, 2.3, c); a.near = c < 8.5; a.sk.shadow(Math.hypot(i.x - G.fx, i.z - G.fz) < 9.5);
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
  else if (M === 'face') { // 어른과 아이를 나란히. 넓은 화면은 오른쪽에, 세로 화면은 위쪽에 둔다
    const [a, b] = ath.map(x => x.sk.headP), wide = cam.aspect > 1, k = Math.tan(Math.PI / 12), D = Math.max(1.3, .74 / (2 * k * cam.aspect * (wide ? .53 : 1))); t2.set(a.x + b.x, 0, a.z + b.z).multiplyScalar(.5); t2.y = (a.y + b.y) / 2 - .06; place(race.s0 + me.p, 2, o2); const ax = wide ? .46 * k * cam.aspect * D : 0, ay = wide ? .03 : -.5 * k * D; const x = t2.x + o2.tx * D, z = t2.z + o2.tz * D;
    look(x, t2.y + .03, z, t2.x + o2.nx * ax, t2.y + ay, t2.z + o2.nz * ax); cam.fov = 30; post.focus = D * Math.cos(Math.atan2(ax, D)) - .06; const u = post.mb.uniforms; u.uRad.value = 0; u.uMB.value = .3; post.fin.uniforms.uCA.value = 0;
  }
  else if (M === 'intro') { const n = Math.min(line.length - 1, G.t / G.shot | 0), f = G.t / G.shot - n, a = line[n]; key += n; face(a, 1.9 - .5 * a.sk.kid - f * .12, .5 - f * .28 - .1 * (n % 2), .03 - f * .02, 30, cam.aspect > 1 ? .28 : 0); if (C.key !== key) caption(a); }
  else if (M === 'race' && G.photo) { key = 'photo'; const d = race.D; place(race.s0 + d + .35, 6.2, o2); const x = o2.x, z = o2.z; place(race.s0 + d - .5, 1.4, o2); look(x, .72, z, o2.x, .62, o2.z); cam.fov = 44; post.mb.uniforms.uRad.value = 0; const h = act(me).sk.headP; post.focus = Math.hypot(x - h.x, z - h.z); }
  else if (M === 'done' || M === 'end') { const a = act(race.r.find(r => r.place === 1 && !r.dq) || me), b = M === 'end' && G.t > 1.2 ? a : act(me), f = Math.sin(U.uTime.value * .22) * .5; key += b === a; const wide = M === 'end' && cam.aspect > 1, z = M === 'end' ? 1 : sstep(.1, 1.1, G.t); face(b, lerp(2.7, wide ? 1.55 : 1.3, z), lerp(.7, .3, z) + f * lerp(1, .4, z), lerp(-.12, -.03, z), lerp(36, 30, z), wide ? .36 : 0); /* 결승선을 지나면 기뻐하는 얼굴로 다가간다 */ }
  else chase(dt);
  if (key !== C.key) { C.key = key; post.cut = true; if (M === 'race' || M === 'set') { C.d = me.d + .42; C.b = 3.15; C.lv = me.v; chase(1); } }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld(); act(me).sk.g.visible = !act(me).hide;
  if (M === 'face') { const top = innerWidth < innerHeight * .75 ? $('.nm').getBoundingClientRect().top - 36 : 1e4; /* 세로 화면에서 이름 칸을 가리지 않는다 */ ath.forEach((a, i) => { t1.copy(a.sk.headP); t1.y -= .15; t1.project(cam); const e = E.who[i]; css(e, 'left', ((t1.x + 1) * 50).toFixed(1) + '%'); css(e, 'top', Math.min(top, (1 - t1.y) * .5 * innerHeight).toFixed(0) + 'px'); }); }
}

// ---------------------------------------------------------------- 화면 표시
const E = { rank: $('#rank'), lap: $('#lap'), lapB: $('#lap b'), time: $('#time'), mir: $('#mir'), mb: $('#mir b'), ms: $('#mir span'), cue: $('#cue'), ci: $('#cue i'), cb: $('#cue b'), ck: $('#cue kbd'), ring: $('#ring'), spd: $('#spd b'), ki: [...document.querySelectorAll('#ki i')], st: $('#st'), sti: $('#st i'), toast: $('#toast'), pop: $('#pop'), call: $('#call'), cap: $('#cap'), map: $('#map').getContext('2d'), coach: $('#coach'), card: $('#card'), lane: $('#lane'), bt: $('#lane b'), hit: $('#lane i'), push: $('#pad .push'), who: [...document.querySelectorAll('#make .who')] };
const LS = 2.2; // 띠에서 1초에 흐르는 칸 수
const set = (e, v) => { if (e._v !== v) { e._v = v; e.textContent = v; } }, css = (e, k, v) => { const q = '_' + k; if (e[q] !== v) { e[q] = v; e.style.setProperty(k, v); } };
function hudReset() { E.lane.style.setProperty('--w', (race.win() * LS).toFixed(3)); set(E.bt, ''); E.rank.replaceChildren(...race.r.map(r => { const li = document.createElement('li'); li.className = r.me ? 'me' : ''; li.style.setProperty('--c', r.q.look.a); li.append(...['b', 'i', 'span', 'em'].map(t => document.createElement(t))); li.children[2].textContent = r.q.code; r.li = li; return li; })); E.toast.replaceChildren(); E.pop.replaceChildren(); E.cue.className = ''; E.ring.style.opacity = 0; const q = isCar() ? stage(G.cr).need : isCup() && G.cup?.round < 2 && race.r.length >> 1; E.rank.className = q ? 'q' : ''; E.rank.style.setProperty('--q', q || 0); }
function toast(txt, cls = '', sub = '') { const d = document.createElement('div'); d.className = cls; d.textContent = $t(txt); if (sub) { const s = document.createElement('small'); s.textContent = $t(sub); d.append(s); } E.toast.replaceChildren(d); d.onanimationend = () => d.remove(); }
function pop(txt, col, y = .66, x = .5) { const d = document.createElement('div'); d.textContent = $t(txt); d.style.cssText = `left:${x * 100}%;top:${y * 100}%;color:${col}`; E.pop.append(d); d.onanimationend = () => d.remove(); }
/** 띠 위의 판정 한마디 */
function say(t, c) { G.said = U.uTime.value; E.lane.dataset.c = c; set(E.bt, $t(t) + (race.me.combo > 1 ? ' ' + race.me.combo : '')); E.bt.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 140); }
function call(t) { E.call.textContent = $t(t); E.call.classList.remove('on'); if (t) { void E.call.offsetWidth; E.call.classList.add('on'); } }
function caption(a) { E.cap.classList.remove('on'); if (!a) return; E.cap.children[0].textContent = a.name; E.cap.children[1].textContent = [a.r.q.rival && $t('라이벌'), a.r.q.nat, a.r.q.art && $t(SKILL[a.r.q.art].name)].filter(Boolean).join(' · '); void E.cap.offsetWidth; E.cap.classList.add('on'); if (G.mode === 'intro') snd.tell(0); }
function cue(cls, icon, txt, key) { const c = 'on ' + cls; if (E.cue._c !== c + txt) { E.cue._c = c + txt; E.cue.className = txt ? c : ''; if (txt) { E.ci.textContent = icon; E.cb.textContent = $t(txt); E.ck.textContent = key; E.ck.style.display = key ? '' : 'none'; } } }
function hud(dt) {
  B.classList.toggle('photo', !!G.photo && G.mode === 'race'); if (G.mode !== 'race') tutor(dt); const r = race.me, on = G.mode === 'race' && !r.place, D = race.D; if (G.mode !== 'race' && G.mode !== 'set') { cue('', '', ''); return; }
  set(E.lapB, race.lapsLeft(r)); E.lap.classList.toggle('last', race.lapsLeft(r) <= 1); set(E.time, fmt(race.t)); set(E.spd, Math.round(r.v * 3.6)); css(E.sti, '--v', (r.st / 100).toFixed(2)); E.st.classList.toggle('low', r.st < 25); E.ki.forEach((e, i) => { const v = clamp(r.ki - i); css(e, '--v', v.toFixed(2)); e.classList.toggle('f', v >= 1); });
  { const c = (on || race.drill) && r.cn, near = c && c.a < 1.2 && c.b > -.3, t = race.go ? G.acc : 0; css(E.lane, '--a', c ? ((c.a - t) * LS).toFixed(3) : 9); css(E.lane, '--n', c ? ((c.b - c.a) * LS).toFixed(3) : 1); E.lane.classList.toggle('hold', !!(c && c.on)); E.lane.classList.toggle('loose', !!(c && r.loose)); E.lane.classList.toggle('on', !!c); E.lane.classList.toggle('go', !!near); css(E.lane, '--f', r.flow.toFixed(2));
    css(E.push, '--a', !near || c.done ? 1 : (1 + clamp((c.on ? c.b * .5 : c.a) - t, 0, 1.2)).toFixed(3)); css(E.push, '--o', near && !c.done ? 1 : 0); if (U.uTime.value - G.said > 1 && !r.loose) set(E.bt, ''); } /* 테가 단추까지 오므라들면 누르고, 다시 오므라들면 뗀다 */
  if ((G.hud = (G.hud || 0) - dt) <= 0) {
    G.hud = .12; race.order.forEach((x, i) => { css(x.li, '--i', i); set(x.li.children[0], i + 1); const g = x.me ? '' : ((r.p - x.p) / Math.max(r.v, 6)); set(x.li.children[3], x.dq ? $t('실격') : x.place ? $t('도착') : x.state === 'fall' ? $t('넘어짐') : g === '' ? '' : (g < 0 ? '−' : '+') + Math.abs(g).toFixed(2)); x.li.classList.toggle('out', x.state === 'fall' || x.dq); });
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
  tutor(dt, on && (wi || wo) && r.ki >= 1, on && wt);
  if (th && !wt) wt = .45; const a = g?.a; fx.strip('in', on ? wi : 0, s + .8, a && race.s0 + a.p + 3.2, .25, a && Math.max(.7, a.d - .3), dt); fx.strip('out', on ? wo : 0, s + .8, a && race.s0 + a.p + 3.2, a && a.d + .4, a && a.d + 1.35, dt); fx.strip('th', on ? wt : 0, th && race.s0 + th.b.p, s + .6, th && th.b.d - .3, th && th.b.d + .3, dt); fx.strip('ex', ex, r.exP < Infinity ? race.s0 + r.exP - 1 : undefined, race.s0 + r.exP + 1, .1, 4.2, dt); fx.strip('me', on && r.boost > 0 ? 1 : 0, s - 1.6, s + 1.4, r.d - .5, r.d + .5, dt);
  const sd = post.fin.uniforms.uSide.value, puls = .6 + .4 * Math.sin(race.t * 22); sd.x = damp(sd.x, on && th && th.side === 'in' ? (th.hot ? puls : .18) : 0, 16, dt); sd.y = damp(sd.y, on && th && th.side === 'out' ? (th.hot ? puls : .18) : 0, 16, dt);
}

// ---------------------------------------------------------------- 첫 판 안내: 처음 필요한 순간에 시간을 늦추고 누를 것 하나만 알린다. 해 보면 다시 나오지 않는다
const tut = new Set(mem.tut || []), COACH = { corner: ['Space', '코너', '코너. 긴 막대가 오면 꾹, 끝나면 뗀다'], act: ['J', '추월', '길이 열렸다. 지금 추월한다'], block: ['K', '막기', '뒤에서 온다. 길을 막는다'] };
const learn = k => { if (!tut.has(k)) { tut.add(k); G.tl = 0; store.set({ tut: [...tut] }); } };
function tutor(dt, open, hot) {
  const r = race.me, live = G.mode === 'race' && !r.place && r.state !== 'fall';
  const k = !live && G.mode !== 'set' ? '' : race.drill || live && !tut.has('corner') && r.cn?.a < 1.2 ? 'corner' : !live ? '' : race.t < 2.5 ? '' : hot && !tut.has('block') ? 'block' : open && !tut.has('act') ? 'act' : ''; G.coach = k; if (/act|block/.test(k) && (G.tl = (G.tl || 0) + dt) > 6) learn(k); // 6초를 봐도 안 누르면 그만 멈춘다
  const c = k + (k && G.mode); if (E.coach._c === c) return; E.coach._c = c; E.coach.className = k ? 'on' : ''; for (const b of document.querySelectorAll('#pad button')) b.classList.toggle('hint', b.dataset.k === (k === 'corner' ? 'push' : k)); if (!k) return; const [key, word, txt] = COACH[k]; E.coach.children[0].textContent = key; E.coach.children[0].dataset.t = $t(word); E.coach.children[1].textContent = $t(race.drill ? '연습. 직선은 알아서 달린다. 코너에서만 꾹 누르고 끝에서 뗀다' : txt);
}

// ---------------------------------------------------------------- 뒤 거울
function mirror(dt) {
  const r = race.me, b = r.behind, on = G.mode === 'race' && !G.photo && !r.place && b && r.gapB > .9 && r.gapB < (C.pip > .5 ? 6 : 4.6) && b.state !== 'fall' && r.state !== 'fall' && race.t > 4; C.pip = damp(C.pip, on ? 1 : 0, 12, dt); const k = C.pip < .02 ? 0 : C.pip; post.fin.uniforms.uPk.value = k; css(E.mir, 'opacity', k > .8 ? 1 : 0); if (!k || !b) return; set(E.mb, b.q.code + ' ' + act(b).name); set(E.ms, $t('뒤') + ' ' + r.gapB.toFixed(1) + ' m'); E.mir.classList.toggle('hot', !!r.threat?.hot);
  const a = act(r), h = act(b).sk.headP; place(race.s0 + now(r) + .5, r.d + .12, o2); pcam.position.set(o2.x, 1.12, o2.z); pcam.aspect = pipRT.width / pipRT.height; pcam.fov = clamp(Math.atan(.62 / Math.max(.8, Math.hypot(h.x - o2.x, h.z - o2.z))) * 114.6, 15, 52); pcam.up.set(0, 1, 0); pcam.lookAt(h.x, h.y + .02, h.z); pcam.updateProjectionMatrix(); pcam.updateMatrixWorld(); const v = a.sk.g.visible, bm = arena.beams.visible; a.sk.g.visible = arena.beams.visible = false; arena.crowd.visible = !Q.min; for (const x of ath) x.sk.detail(x === act(b) && !Q.min); arena.rfl.value = 0; const f = ath.map(x => x.sk.fade.value); for (const x of ath) x.sk.fade.value = 1; R.setRenderTarget(pipRT); R.setClearColor(0x02040a, 1); R.clear(); R.render(scene, pcam); arena.rfl.value = Q.min ? 0 : 1; arena.crowd.visible = true; ath.forEach((x, i) => x.sk.fade.value = f[i]); a.sk.g.visible = v; arena.beams.visible = bm; R.setRenderTarget(null);
}

// ---------------------------------------------------------------- 경기 사건
const slow = (k, t) => { G.slowK = k; G.slow = t; };
function on(e) {
  const me = race.me, m = e.r === me, a = e.r && act(e.r), P = a ? panOf(a) : 0, near = a && a.cd < 14;
  switch (e.t) {
    case 'beat': if (!m) break; if (e.out && e.q) learn('corner'); snd.beat(e.q, me.flow); if (e.out && e.q) { fx.burst(act(me).sk.feet[1].p, 22, .8); C.shk = Math.max(C.shk, .22); } say(e.q === 1 ? '좋다' : e.q ? '딱!' : e.early ? '빠르다' : '늦다', e.q ? e.q > 1 ? 'p' : 'o' : 'x'); for (const x of [E.hit, E.push]) x.animate([{ filter: ['brightness(.5)', 'brightness(1.6)', 'brightness(2.4)'][e.q] }, { filter: 'none' }], 170); break;
    case 'slip': if (m) { say('밀린다! 꾹', 'x'); C.shk = Math.max(C.shk, .3); } break;
    case 'boost': if (m) { snd.boost(); C.shk = Math.max(C.shk, .35); } else if (near) snd.tell(P); if (near) fx.burst(a.sk.feet[0].p, 26, .7); break;
    case 'tell': if (e.a === me) snd.warn(); break;
    case 'empty': snd.empty(); pop('기세 부족', '#9db4c6', .74); break;
    case 'block': if (m) snd.tell(0); break;
    case 'guard': fx.burst(act(e.b).i, 50, 1); if (m) { toast('차단!', 'g', '기세 +1'); snd.guard(); snd.cheer(.8); slow(.3, .2); C.shk = .8; } else if (e.b === me) { toast('막혔다', 'r'); snd.guard(); C.shk = .9; } break;
    case 'bump': if (m || e.b === me) { snd.hit(e.f, P); C.shk = Math.max(C.shk, clamp(e.f * .45, .2, 1)); } else if (near) snd.hit(e.f * .4, P); if (near) fx.burst(a.sk.feet[0].p, 12, .6); break;
    case 'wobble': if (m) { pop('휘청!', '#ffc247'); C.shk = .8; } break;
    case 'fall': a.sv = rand(3.5, 6) * (Math.random() < .5 ? -1 : 1); fx.burst(a.i, 90, 1.3); snd.fall(P); snd.cheer(.7); if (m) { toast('넘어졌다!', 'r', '바로 일어난다'); C.shk = 1.4; } else if (near) toast(e.r.q.code + ' ' + $t('넘어짐'), 'd'); break;
    case 'pad': snd.pad(); fx.burst(a.i, 60, 1); if (m) C.shk = 1.4; break;
    case 'fault': if (m) { snd.whistle(); toast(e.n > 1 ? '실격' : '반칙 경고', 'r', $t(e.why) + ' · ' + $t(e.n > 1 ? '두 번째 반칙' : '한 번 더면 실격')); } else if (e.on === me) { snd.whistle(); toast('상대 반칙', 'a', e.r.q.code + ' ' + $t(e.why)); } break;
    case 'pass': if (m) { toast(e.fell ? '틈 돌파!' : e.inside ? '인코스 추월!' : '아웃코스 추월!', 'c', $n(me.rank)); snd.pass(); snd.cheer(1); if (!e.fell) slow(.5, .28); post.fin.uniforms.uFlash.value = .10; } else if (e.b === me) { snd.lost(); toast(EN ? 'Down to ' + $n(me.rank) : me.rank + '위로 밀렸다', 'd', e.r.q.code + ' ' + $t(e.inside ? '인코스' : '아웃코스')); } break;
    case 'lap': if (m && e.left === 1) { snd.bell(); snd.mood = 3; snd.cheer(1); G.last = 1; toast('마지막 한 바퀴', 'a'); } else if (m && race.t > 12) pop($t('랩') + ' ' + e.tl.toFixed(2), '#eaf4fb', .24, .9); break;
    case 'lunge': if (m) snd.tell(0); break;
    case 'exNear': snd.tick(0); break;
    case 'exchange': { const n = act(e.r), f = e.r.A[e.from]; n.off = clamp(wrapLap(n.q - e.r.p), -1.5, 1.5); n.offd = n.d - e.r.d; f.q = e.r.p - 1.15; f.d = e.r.d; f.v = e.r.v; n.vd = 0; if (near) fx.burst(f.i, 20, .6); if (m) { snd.hit(1.6); if (e.q) snd.boost(); snd.tick(1); C.shk = .5; toast(['교대 어긋남', '좋은 교대', '완벽한 교대!'][e.q], ['d', '', 'g'][e.q], n.name); if (e.q === 2) snd.cheer(.7); } break; }
    case 'finish': snd.cheer(1); arena.flash.value = 26; if (m) finish(); break;
  }
}

// ---------------------------------------------------------------- 흐름
let EI = 1, DL = 1; // 원래 밝기. 얼굴을 빚을 때만 밝힌다
const mode = m => { G.mode = m; G.t = 0; scene.environmentIntensity = EI * (m === 'face' ? 2.1 : 1); arena.dl[0].intensity = m === 'face' ? 3 : DL; B.className = [m === 'load' ? 'load' : '', m === 'title' || m === 'intro' || m === 'face' ? m : '', m === 'race' || m === 'set' ? 'race' : '', B.classList.contains('touch') ? 'touch' : ''].join(' ').trim(); };
function title() { caption(null); G.cr = career(); const s = isCar() && stage(G.cr); house(s ? s.crowd : 1); cast('500', 0, s ? squad({ ...s, kind: '500' }, G.cr) : teams('500')); $('#grow').hidden = $('#make').hidden = true; race.r.forEach((r, i) => { r.d = [2.2, 3.5, 1.5, 4.5][i]; r.p = [0, -1.6, -2.7, -3.4][i]; }); G.phase = 0; mode('title'); $('#end').hidden = $('#pause').hidden = true; snd.mood = 0; arena.board(null); post.fin.uniforms.uPk.value = 0; for (const c of Object.values(fx.cue)) c.m.visible = false; menu(); }
function begin(skip) { count('start');
  const s = isCar() && stage(G.cr = career()), kind = s ? s.kind : G.kind; if (isCup()) store.set({ cup: G.cup = myCup() }); house(s ? s.crowd : 1); cast(kind, s ? s.foe : level(), s ? squad(s, G.cr) : teams(kind, isCup() && FIELD[G.cup.round])); $('#grow').hidden = $('#make').hidden = true;
  E.card.className = s ? 'on' : ''; if (s) [race.me.A[0].name + ' · ' + years(age(G.cr)) + ' · ' + $t(race.R.name), meet(s), rv(s.text)].forEach((t, i) => E.card.children[i].textContent = t);
  $('#end').hidden = $('#pause').hidden = true; G.phase = 0; G.photo = false; G.last = 0; G.drill = 0; G.paused = false; C.key = ''; G.ts = 1; G.slow = 0; line = race.r.map(r => act(r)).sort((a, b) => a.r.me - b.r.me); G.shot = line.length > 4 ? 1.15 : 1.4; snd.mood = 1; snd.cheer(.6); if (race.R.relay) for (const r of race.r) r.A.forEach((a, j) => { if (j) { a.q = r.p + 5.5 + (r.exP - 15) * .55 + (j - 1) * 7; a.d = -1.9 - r.i * .75; } });
  arena.board(race); if (skip) ready(); else mode('intro');
}
function ready() { caption(null); mode('set'); G.phase = 1; G.gun = 0; call('제자리에'); }
/** 첫 출발 전 연습: 코너에서 한 번 버티고 끝에 맞춰 떼면 끝. 20초가 지나도 끝. 하는 동안 참 */
function drill(dt) {
  const r = race.me; if (G.drill < 0 || !G.drill && tut.has('corner')) return false; if (!G.drill) { race.drill = true; r.cn = null; call(''); }
  G.drill += dt; let c = r.cn; if (!tut.has('corner') && G.drill < 20) { if (!c || c.b < -.5) c = r.cn = { a: 1.6, b: 3.7, on: 0, done: 0 }; c.a -= dt; c.b -= dt; r.loose = !c.on && !c.done && c.a < -.35 && c.b > .4; return true; }
  if (tut.has('corner')) toast('연습 끝', 'g', '총소리가 나면 알아서 출발한다'); G.drill = -1; race.drill = false; Object.assign(r, { flow: .4, combo: 0, longest: 0, cn: null, loose: false, kick: 0 }); G.t = -.6; call(''); return true;
}
function finish() { count('finish'); G.photo = false; G.ts = 1; mode('done'); snd.mood = 0; if (race.me.rank === 1 && !race.me.dq) snd.horn(); call(''); G.last = 0; }
function results() {
  const me = race.me, o = [...race.r]; for (const r of o) if (!r.place) r.time = race.t + (race.D - r.p) / Math.max(r.v, 9); o.sort((a, b) => a.dq - b.dq || (a.time || 1e9) - (b.time || 1e9)); const n = o.indexOf(me) + 1, key = bestKey(), best = { ...(store.get().best || {}) }, rec = !me.dq && n && (!best[key] || me.time < best[key]); if (rec) { best[key] = me.time; store.set({ best }); }
  const b = $('#end'); b.querySelector('.ev').textContent = $t(SEX[G.sex]) + ' ' + $t(race.R.name) + ' · ' + (isCar() ? years(age(G.cr)) + ' · ' + meet(stage(G.cr)) : isCup() ? $t('대회') + ' ' + $t(CUP[G.cup.round]) : $t(LEVEL[G.lvl].name)); $('#home').textContent = $t(isCar() ? '처음 화면' : '종목 고르기'); const h = b.querySelector('h2'); h.textContent = me.dq ? $t('실격') : MEDAL[n] ? $t(MEDAL[n]) : $n(n); h.className = n === 1 && !me.dq ? 'w' : ''; const why = b.querySelector('.why'); why.className = 'why'; why.textContent = me.dq ? $t(me.why || '반칙 두 번으로 실격됐다.') : ''; $('#again').textContent = $t('다시 달리기'); b.querySelector('.pt').textContent = ''; if (isCup()) cupResult(me, n, h, why); if (isCar()) carResult(me, n, h, why, o);
  b.querySelector('ol').replaceChildren(...o.map((r, i) => { const li = document.createElement('li'); li.className = r.me ? 'me' : ''; li.style.setProperty('--c', r.q.look.a); for (const [t, x] of [['b', r.dq ? '–' : i + 1], ['i', ''], ['b', r.q.code], ['span', race.R.relay ? r.q.nat : r.q.name], ['em', r.dq ? $t('실격') : fmt(r.time)]]) { const e = document.createElement(t); e.textContent = x; li.append(e); } return li; }));
  b.querySelector('dl').replaceChildren(...[[EN ? 'Passes' : '추월', me.passes], ['차단', me.blocks], ['최고 속도', (me.top * 3.6).toFixed(1) + ' km/h'], ['가장 빠른 랩', me.best ? me.best.toFixed(2) : '–'], [rec ? '새 최고 기록' : '최고 기록', best[key] ? fmt(best[key]) : '–'], ...(isCar() ? [['라이벌 전적', vs(career().vs)]] : [])].map(([t, d]) => { const w = document.createElement('div'), a = document.createElement('dt'), c = document.createElement('dd'); a.textContent = $t(t); c.textContent = d; w.append(a, c); return w; }));
  mode('end'); b.hidden = false; $('#again').focus({ preventScroll: true });
}
/** 내 선수 카드: 지금 선수를 1080×1350 으로 한 장 그리고 이름과 결과를 얹는다. 주소의 utm_source 로 카드에서 온 방문을 가린다 */
const LINK = 'https://nekarose.github.io/shorttrack/', CARD = { url: LINK + '?utm_source=card' };
function snap() {
  const w = 1080, h = 1350, a = act(race.me), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h;
  R.setPixelRatio(1); R.setSize(w, h, false); post.size(w, h); cam.aspect = w / h; a.sk.g.visible = true; face(a, 1.2, .28, -.02, 30); cam.lookAt(t2.x, t2.y - .1, t2.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); post.cut = true; for (const b of ath) b.sk.detail(false); arena.prep(cam, w, h); for (const b of ath) b.sk.detail(b === a || b.near); post.render(scene, cam, .016); x.drawImage(R.domElement, 0, 0); C.key = ''; resize(); frame(0);
  for (const [y0, y1, z, a] of [[.52, .78, 1, 'f2'], [.2, 0, 0, 'b0']]) { const g = x.createLinearGradient(0, h * y0, 0, h * y1); g.addColorStop(0, '#07101c00'); g.addColorStop(1, '#07101c' + a); x.fillStyle = g; x.fillRect(0, h * Math.min(y0, z), w, h * Math.abs(y0 - z)); }
  const put = (t, y, px, col, f = 'BHS', sk = 1) => { x.save(); x.translate(70, y); if (sk) x.transform(1, 0, -.158, 1, 0, 0); x.font = `${f === 'BHS' ? 400 : 600} ${px}px ${f}, "Apple SD Gothic Neo", sans-serif`; x.fillStyle = col; x.fillText(t, 0, 0, w - 140); x.restore(); }, me = race.me, won = $('#end h2');
  put($t('쇼트트랙'), 128, 76, '#eaf4fb'); put(race.R.relay ? me.q.nat : a.name, 1000, 128, '#eaf4fb'); put(won.textContent + (me.dq ? '' : '  ' + fmt(me.time)), 1106, 78, won.className ? '#ffc247' : '#57d3ff'); put($('#end .ev').textContent, 1172, 36, '#cfe0ec', 'PRE', 0); put($t('나도 선수 만들기') + '  nekarose.github.io/shorttrack', 1278, 36, '#eaf4fb', 'PRE', 0); return c.toDataURL('image/jpeg', .9);
}
async function brag() {
  snd.unlock(); snd.ui(); const u = snap(); $('#shot').src = $('#save').href = u; $('#share').hidden = false; $('#copy').textContent = $t('주소 복사'); CARD.text = [race.R.relay ? race.me.q.nat : act(race.me).name, $('#end .ev').textContent, $('#end h2').textContent].join(' · '); count('share-open');
  CARD.files = [new File([await (await fetch(u)).blob()], 'shorttrack.jpg', { type: 'image/jpeg' })]; const ok = !!navigator.canShare?.({ files: CARD.files }); $('#send').hidden = !ok; $(ok ? '#send' : '#save').focus({ preventScroll: true });
}
const shut = () => { if ($('#share').hidden) return; $('#share').hidden = true; $('#brag').focus({ preventScroll: true }); };
const vs = ([w, l]) => EN ? w + '–' + l : w + '승 ' + l + '패';
/** 선수 생활: 결과로 다음 경기를 정하고 저장한다 */
function carResult(me, n, h, why, o) {
  const c = G.cr, s = stage(c), r = race.r.find(r => r.q.rival), pts = me.dq ? [] : earn(n, me), sum = pts.reduce((a, x) => a + x[1], 0), [next, tag] = advance(c, me.dq ? 0 : n, r ? o.indexOf(me) < o.indexOf(r) : null, sum), left = CH[LAST].races.length - next.rd, head = t => { h.textContent = $t(t); h.className = 'w'; }; keep(next); G.tag = tag; count('career-' + (c.ch + 1) + '-' + tag);
  const won = [1, 2, 3].map(m => c.won.concat(me.dq ? 0 : n).filter(x => x === m).length); if (tag === 'fail' && !me.dq) h.textContent = $t('탈락'); if (tag === 'pass' || tag === 'clear') { if (s.up) head(s.up); why.classList.add('ok'); } if (tag === 'gold') head('세계 정상'); if (tag === 'gold' || tag === 'event') why.classList.add('ok');
  why.textContent = [why.textContent, { fail: () => (EN ? `Finish in the top ${s.need} to move on.` : s.need + '위 안에 들어야 한다.') + ' ' + $t(c.lose < 4 ? '진 만큼 훈련해서 조금 빨라졌다.' : '훈련은 충분하다. 자리싸움을 노려 보자.'), pass: () => $n(n), clear: () => $t(CH[c.ch].win), event: () => medals(won) + (EN ? ` · ${left} to go` : ` · 남은 종목 ${left}개`), gold: () => $t('동네 링크의 12살이 세계 정상에 섰다.') + ' ' + medals(won), nogold: () => $t('금메달까지 한 걸음 남았다. 4년 뒤에 다시 도전한다.') + ' ' + medals(won) }[tag]()].filter(Boolean).join(' ');
  $('#end .pt').textContent = sum ? $t('성장 점수') + ' +' + sum + ' (' + pts.map(([k, v]) => $t(k) + ' ' + v).join(' · ') + ')' : '';
  $('#again').textContent = $t(ready2(next) ? '훈련하기' : { fail: '다시 도전', gold: '4년 뒤 대회로', nogold: '4년 뒤 대회로' }[tag] || '다음 경기');
}
const ready2 = c => Object.keys(SKILL).some(k => can(c, k)), pt = n => EN ? n + (n === 1 ? ' pt' : ' pts') : n + '점';
/** 훈련: 모은 점수를 기본 능력과 장기에 나눠 쓴다. then 은 다음 경기를 여는 방법 */
function grow(then) {
  G.then = then ?? G.then; const c = career(), el = (n, s, cls = '') => { const e = document.createElement(n); e.textContent = s; e.className = cls; return e; }; $('#grow .left').textContent = $t('남은 점수') + ' ' + c.pt;
  for (const [id, art] of [['#base', 0], ['#arts', 1]]) $(id).replaceChildren(...Object.entries(SKILL).filter(([, s]) => !!s.art === !!art).map(([k, s]) => {
    const u = c.up[k] || 0, b = document.createElement('button'), full = u >= s.max, bar = el('i', '', 'pip'); for (let i = 0; i < s.max; i++) bar.append(el('u', '', i < u ? 'on' : '')); b.append(el('b', $t(s.name)), el('span', $t(s.text)), bar, el('em', full ? $t('완성') : pt(cost(k, u)))); b.dataset.k = k; b.setAttribute('aria-disabled', !can(c, k)); b.classList.toggle('has', u > 0); b.setAttribute('aria-label', `${$t(s.name)} ${u}/${s.max}. ${$t(s.text)}. ${full ? $t('완성') : pt(cost(k, u))}`);
    b.onclick = () => { const o = career(), n = buy(o, k); if (n === o) return snd.empty(); keep(n); snd.pass(); count('skill-' + k); grow(); $(`#grow [data-k=${k}]`).focus({ preventScroll: true }); }; return b;
  })); if ($('#grow').hidden) { $('#grow').hidden = false; $('#grow').scrollTop = 0; $('#next').focus({ preventScroll: true }); }
}
/** 얼굴 만들기: 스물두 살과 열두 살을 나란히 세우고 함께 빚는다 */
function make() {
  const c = G.cr = career(), me = TEAMS[0][G.sex]; G.face = c.face || plain(); G.first = !c.face; G.yaw = 0; caption(null); house(.12); snd.mood = 0;
  cast('500', 0, [{ ...TEAMS[0], who: me, mk: G.face }, { nat: CLUB[0][0], code: CLUB[0][1], look: CLUB[0][2], who: me, mk: G.face, size: CH[0].size, build: CH[0].build, kid: 1 }]); race.r[0].d = 2.18; race.r[1].d = 1.82; race.r[0].p = 0; race.r[1].p = -.05; G.phase = 0; C.key = ''; mode('face'); $('#make').hidden = false; $('#name').value = c.name; $('#name').placeholder = $t(me[0][0]); $('#title').scrollTop = 0; $('#done').textContent = $t(G.first ? '이 얼굴로 시작' : '저장'); E.who[0].textContent = years(CH[LAST].age); E.who[1].textContent = years(CH[0].age); tab(0);
}
const TABS = [...Object.keys(SHAPE), '머리', '색'], rgb = v => `rgb(${v.map(x => Math.min(255, x) | 0)})`;
function tab(n) {
  G.tab = n; $('#tabs').replaceChildren(...TABS.map((s, i) => { const b = document.createElement('button'), x = document.createElement('b'); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === n); x.textContent = $t(s); b.append(x); b.onclick = () => { snd.ui(); tab(i); }; return b; })); const F = G.face, body = $('#knob'), row = (name, e) => { const l = document.createElement('div'), s = document.createElement('span'); s.textContent = $t(name); l.append(s, e); return l; };
  const sw = (name, k, list, from = 0) => { const d = document.createElement('div'); d.className = 'sw'; d.setAttribute('role', 'radiogroup'); d.setAttribute('aria-label', $t(name)); list.forEach((v, i) => { const b = document.createElement('button'), id = i + from; if (v[0] === '#' || v.startsWith('rgb')) b.style.background = v; else { b.textContent = $t(v); b.className = 'w'; } b.setAttribute('role', 'radio'); b.setAttribute('aria-label', $t(name) + ' ' + (i + 1)); b.setAttribute('aria-checked', F[k] === id); b.onclick = () => { G.face = { ...G.face, [k]: id }; G.dirty = 1; snd.ui(); for (const x of d.children) x.setAttribute('aria-checked', x === b); }; d.append(b); }); return row(name, d); };
  const bar = ([k, name]) => { const e = document.createElement('input'); Object.assign(e, { type: 'range', min: -1, max: 1, step: .05, value: F[k] }); e.setAttribute('aria-label', $t(name)); e.oninput = () => { G.face = { ...G.face, [k]: +e.value }; G.dirty = 1; }; return row(name, e); };
  body.replaceChildren(...(n < TABS.length - 2 ? [...(n ? [] : [sw('바탕', 'base', ['1', '2', '3', '4', '5', '6'], -1)]), ...SHAPE[TABS[n]].map(bar)] : n === TABS.length - 2 ? [sw('앞머리', 'bang', BANG), sw('색', 'hair', HAIR)] : [sw('피부', 'tone', TONE.map(c => rgb([c[0] * 222, c[1] * 178, c[2] * 152]))),  sw('눈동자', 'iris', IRIS.map(c => rgb([c[0] * 46, c[1] * 30, c[2] * 20]))), sw('주근깨', 'frk', ['없음', '있음']), sw('흉터', 'scar', ['없음', '있음']), ...(G.sex === 'm' ? [sw('수염', 'beard', ['없음', '있음'])] : [])]));
}
/** 대회: 이번 경기 결과로 다음 경기를 정하고 저장한다 */
function cupResult(me, n, h, why) {
  const c = G.cup, k = c.k, ok = !me.dq && n <= race.r.length >> 1, say = t => { why.textContent = [why.textContent, t].filter(Boolean).join(' '); }; let next, btn;
  if (c.round === 2) { const m = store.get().medals || {}; if (!me.dq && MEDAL[n]) { if (!(m[k] <= n)) store.set({ medals: { ...m, [k]: n } }); count('cup-medal'); } next = { k, round: 0, rep: 1 }; btn = '새 대회'; }
  else if (ok) { next = { ...c, round: c.round + 1 }; btn = ['준결승으로', '결승으로'][c.round]; h.textContent = $t(['준결승 진출', '결승 진출'][c.round]); h.className = 'w'; why.classList.add('ok'); say($n(n)); count('cup-' + next.round); }
  else { if (!me.dq) h.textContent = $t('탈락'); say($t(c.rep ? '패자부활전이 한 번 남았다. 이 경기를 다시 달린다.' : '패자부활전도 이미 썼다.')); btn = c.rep ? '패자부활전' : '예선부터 다시'; next = c.rep ? { ...c, rep: 0 } : { k, round: 0, rep: 1 }; }
  store.set({ cup: next }); $('#again').textContent = $t(btn);
}
function pause(on = !G.paused) { if (G.mode !== 'race' && G.mode !== 'set' || on === !!G.paused) return; G.paused = on; $('#pause').hidden = !on; if (on) $('#res').focus(); }
function flow(dt) {
  G.t += dt; const me = race.me;
  if (G.mode === 'intro' && G.t > G.shot * line.length) ready();
  else if (G.mode === 'set') { if (G.phase === 1 && G.t > 1.3 && !drill(dt)) { G.phase = 2; call('준비'); G.gun = G.t + rand(1.2, 2.4); G.arm = false; } else if (G.phase === 2 && G.t > G.gun) { G.phase = 3; call(''); snd.gun(); arena.flash.value = 14; mode('race'); snd.mood = 2; race.start(); } }
  else if (G.mode === 'race') { const left = race.D - me.p, close = Math.min(me.gapA ?? 99, me.gapB ?? 99) < 2; if (!G.photo && left < 4.6 && close && me.state !== 'fall') G.photo = true; G.ts = G.photo ? .26 : left < 11 && close ? .6 : 1; }
  else if (G.mode === 'done' && G.t > 3) results();
}

// ---------------------------------------------------------------- 입력
const K = { left: 0, right: 0, push: 0 }, MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'push', ArrowUp: 'push', KeyW: 'push', KeyJ: 'act', KeyX: 'act', KeyK: 'block', KeyZ: 'block', KeyC: 'view', Escape: 'pause', KeyP: 'pause' };
function press(k) {
  if (G.mode === 'intro') { if (k !== 'pause') ready(); return; } if (k === 'pause') return pause(); if (G.paused) return; if (k === 'view') { C.view = (C.view + 1) % 3; C.key = ''; store.set({ view: C.view }); return; } if (k in K) K[k] = 1; if (k === 'push') race.tap(race.me); if (G.mode !== 'race') return; const me = race.me;
  if (k === G.coach) learn(k); if (k === 'act') { race.attack(me); G.side = me.gap && me.gap.out > me.gap.in * 1.1 ? .5 : -1; } if (k === 'block') race.block(me);
}
function steer(dt) { const me = race.me, I = me.in; let w = K.right - K.left; if (!w && me.boost > 0 && me.gap && me.gapA < 4) w = G.side || -1; I.steer = Math.abs(w) < .01 && Math.abs(I.steer) < .05 ? 0 : damp(I.steer, w, 14, dt); }
addEventListener('keydown', e => { const k = MAP[e.code]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; if (['title', 'end', 'load', 'face'].includes(G.mode) || !$('#help').hidden) { if (k === 'pause') { $('#help').hidden = true; shut(); } return; } if (G.paused && k !== 'pause') return; e.preventDefault(); snd.unlock(); if (!e.repeat) press(k); });
const free = k => { if (k in K) K[k] = 0; if (k === 'push') race?.lift(race.me); };
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) free(k); });
addEventListener('blur', () => { K.left = K.right = 0; free('push'); if (!G.manual) pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); snd.x?.suspend(); } else snd.x?.resume(); });
addEventListener('pointerdown', e => { snd.unlock(); if (e.pointerType === 'touch') B.classList.add('touch'); if (G.mode === 'intro') ready(); }); addEventListener('contextmenu', e => { if (e.target.id !== 'shot') e.preventDefault(); }); if (coarse) B.classList.add('touch');
for (const b of document.querySelectorAll('#pad button')) { const k = b.dataset.k, up = () => { b.classList.remove('on'); free(k); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); press(k); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
function road() {
  const c = G.cr, s = stage(c), used = c.ch || c.rd || c.lose || c.games; $('#road').replaceChildren(...CH.map((x, i) => { const li = document.createElement('li'); li.className = i < c.ch ? 'done' : i === c.ch ? 'now' : ''; if (i === c.ch) li.setAttribute('aria-current', 'step'); for (const [t, v] of [['b', years(i === LAST ? age({ ...c, ch: LAST }) : x.age)], ['span', $t(x.name)], ['em', i < c.ch ? $t('통과') : i === LAST ? c.games ? medals(c.tot) : $t('네 종목') : $t(RACES[x.races[0].kind].name)]]) { const e = document.createElement(t); e.textContent = v; li.append(e); } return li; }));
  $('#go').textContent = $t(!c.face ? '선수 만들기' : used ? '이어 하기' : '출전하기'); $('#train').textContent = c.face && (c.pt || Object.keys(c.up).length) ? $t('훈련') + ' (' + pt(c.pt) + ')' : ''; $('#edit').textContent = c.face ? $t('이름·얼굴 고치기') : ''; $('#rec').textContent = $t(s.name) + '. ' + rv(s.text) + (c.vs[0] + c.vs[1] ? ' ' + $t('라이벌 전적') + ' ' + vs(c.vs) : ''); $('#anew').textContent = used ? $t('새 선수로 시작') : ''; G.sure = 0;
}
function menu() { $('#title').classList.toggle('car', isCar()); $('#anew').textContent = $('#train').textContent = $('#edit').textContent = ''; for (const [id, k] of [['#play', 'play'], ['#sex', 'sex'], ['#evt', 'kind'], ['#lvl', 'lvl']]) for (const b of document.querySelectorAll(id + ' button')) b.setAttribute('aria-checked', String(G[k]) === b.dataset.v); const s = store.get(), w = G.sex === 'w' ? 'w' : ''; for (const b of document.querySelectorAll('#evt button')) b.dataset.m = s.medals?.[w + b.dataset.v] || ''; if (isCar()) return road();
  const c = isCup() && (G.cup = myCup()), t = s.best?.[bestKey()], m = s.medals?.[evtKey()]; $('#go').textContent = $t(c.round ? '이어 하기' : '출전하기');
  $('#rec').textContent = c ? (c.round ? $t(CUP[c.round]) + ' · ' : '') + (m ? $t('대회 최고 성적') + ' ' + $t(MEDAL[m]) : $t('예선, 준결승, 결승. 상위 절반만 다음 경기로 간다.')) : t ? $t('내 최고 기록') + ' ' + fmt(t) : $t('아직 기록이 없다. 첫 기록을 남겨 보자.'); }
$('#sex').addEventListener('click', async e => {
  const b = e.target.closest('button'), v = b?.dataset.v; if (!v || v === G.sex || G.busy) return; G.busy = 1; snd.unlock(); snd.ui(); $('#go').disabled = true; b.setAttribute('aria-busy', 'true'); $('#rec').textContent = $t(SEX[v] + ' 선수를 불러오는 중');
  try { await roster(v); G.sex = v; store.set({ sex: v }); title(); } catch (x) { console.error(x); await use(G.sex); $('#rec').textContent = $t('선수를 불러오지 못했다. 연결을 확인하고 다시 눌러 보자.'); } G.busy = 0; $('#go').disabled = false; b.removeAttribute('aria-busy');
});
for (const [id, k] of [['#evt', 'kind'], ['#lvl', 'lvl']]) $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G[k] = k === 'lvl' && b.dataset.v !== 'cup' ? +b.dataset.v : b.dataset.v; store.set({ [k]: G[k] }); snd.unlock(); snd.ui(); menu(); });
const go = skip => { snd.unlock(); snd.ui(); if (B.classList.contains('touch') && !document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => { }); document.activeElement?.blur(); begin(skip); };
$('#play').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (!v || v === G.play || G.busy) return; snd.unlock(); snd.ui(); store.set({ play: G.play = v }); title(); };
$('#anew').onclick = () => { if (!G.sure) { G.sure = 1; $('#anew').textContent = $t('기록을 지우고 12살부터? 한 번 더 누르기'); return; } keep(fresh()); title(); };
$('#go').onclick = () => { if (!isCar() || career().face) return go(false); snd.unlock(); snd.ui(); make(); }; $('#again').onclick = () => { if (!isCar()) return go(!isCup()); const f = () => go(G.tag === 'fail'); if (!ready2(career())) return f(); snd.unlock(); snd.ui(); grow(f); };
$('#brag').onclick = brag; $('#shut').onclick = shut; $('#news').onclick = () => count('news'); $('#save').onclick = () => count('share-save');
$('#send').onclick = () => navigator.share({ files: CARD.files, text: CARD.text + '\n' + CARD.url }).then(() => count('share-send')).catch(() => { }); // 그만두면 아무 일도 없다
$('#copy').onclick = () => navigator.clipboard.writeText(CARD.url).then(() => { count('share-copy'); $('#copy').textContent = $t('복사했다'); }).catch(() => prompt($t('주소 복사'), CARD.url));
$('#train').onclick = () => { snd.unlock(); snd.ui(); grow(() => go(false)); }; $('#next').onclick = () => G.then(); $('#back').onclick = () => { snd.ui(); title(); }; $('#edit').onclick = () => { snd.unlock(); snd.ui(); make(); };
$('#name').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) e.target.blur(); }; $('#dice').onclick = () => { snd.ui(); G.face = chance(); G.dirty = 1; tab(G.tab); }; $('#leave').onclick = () => { snd.ui(); title(); }; $('#done').onclick = () => { keep({ ...career(), face: G.face, name: tidyName($('#name').value) }); if (!G.first) { snd.ui(); return title(); } count('face'); go(false); };
$('#gl').addEventListener('pointerdown', e => { if (G.mode === 'face') G.grab = [e.clientX, G.yaw]; }); addEventListener('pointermove', e => { if (G.grab && G.mode === 'face') G.yaw = clamp(G.grab[1] + (e.clientX - G.grab[0]) * .008, -1.5, 1.5); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => G.grab = null); $('#lang').textContent = EN ? '한국어' : 'English'; $('#lang').onclick = () => { const l = EN ? 'ko' : 'en', u = new URL(location); store.set({ lang: l }); if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); location.replace(u); } else location.reload(); }; $('#re2').onclick = () => go(true); $('#home').onclick = $('#quit').onclick = () => { G.paused = false; title(); }; $('#res').onclick = () => pause(false); $('#menuBtn').onclick = () => pause(true); $('#how').onclick = () => { $('#help').hidden = false; $('.close').focus(); }; $('.close').onclick = () => $('#help').hidden = true; $('#vol').oninput = e => { snd.setVol(+e.target.value); store.set({ vol: +e.target.value }); };

// ---------------------------------------------------------------- 한 프레임
let last = 0, ms = 16, slowN = 0;
function frame(dt) {
  if (G.paused) dt = 0; G.slow = Math.max(0, G.slow - dt); const ts = Math.min(G.ts, G.slow > 0 ? G.slowK : 1, /act|block/.test(G.coach) ? .18 : 1); G.tk = damp(G.tk ?? 1, ts, 20, dt); const sd = dt * G.tk; U.uTime.value += sd; flow(dt); const me = race.me;
  if (G.dirty && G.mode === 'face') { G.dirty = 0; for (const a of ath) a.sk.reface(G.face); }
  if (race.go) { G.acc += sd; steer(sd); while (G.acc >= H) { G.acc -= H; race.step(H); for (const e of race.ev.splice(0)) on(e); } } else for (const e of race.ev.splice(0)) if (race.drill) on(e);
  const f = act(me).i; G.fx = f.x || 0; G.fz = f.z || 0; for (const a of ath) pump(a, sd || 1e-5); camera(dt || 1e-5); if (dt) { hud(dt); const v = me.v; place(race.s0 + me.p, me.d, o2); t1.set(o2.tx * v, 0, o2.tz * v); fx.step(sd, cam, G.mode === 'race' && !G.photo ? t1 : t1.set(0, 0, 0)); }
  const foc = G.mode === 'race' || G.mode === 'set' ? place(race.s0 + me.p + 2.4, me.d, o2) : act(me).i; arena.focus(foc, 7.5); const last1 = race.lapsLeft(me) <= 1 && G.mode === 'race'; arena.exc.value = damp(arena.exc.value, G.mode === 'race' ? .35 + .3 * (me.p / race.D) + (last1 ? .35 : 0) + (snd.sw || 0) * .3 : G.mode === 'done' ? 1 : .22, 3, dt); arena.flash.value = damp(arena.flash.value, G.mode === 'intro' || last1 ? 3 : .8, 1.6, dt); arena.pulse.value = damp(arena.pulse.value, last1 ? .75 : 0, 3, dt); const u = post.fin.uniforms; u.uFlash.value = damp(u.uFlash.value, 0, 9, dt);
  snd.update(dt, { exc: arena.exc.value * (.45 + .55 * G.cf), v: G.mode === 'race' ? me.v : 0, lean: act(me).i.k || 0, st: me.st, race: G.mode === 'race' && !me.place, mute: G.paused });
  R.info.reset(); for (const a of ath) a.sk.detail(false); const hv = act(me).sk.g.visible; act(me).sk.g.visible = true; arena.prep(cam, W, Hh); act(me).sk.g.visible = hv; mirror(dt); for (const a of ath) a.sk.detail(a.near && !(Q.min && G.mode === 'race')); post.render(scene, cam, sd || .016);
}
function loop(t) {
  requestAnimationFrame(loop); if (G.manual) return; const raw = Math.min(200, t - last); last = t; frame(Math.min(.05, raw / 1000)); if (document.hidden || raw > 150) return; ms = lerp(ms, raw, .04);
  if (ms > 21 && ++slowN > 90) { slowN = 0; if (scale > .6) { scale *= .85; resize(); } else if (!Q.min) { store.set({ tier: { high: 'mid', mid: 'low' }[tier] && ms < 40 ? { high: 'mid', mid: 'low' }[tier] : 'min' }); if (arena.dl[1]) arena.dl[1].castShadow = false; lighten(); } } else if (ms < 19) slowN = 0; // 느리면 해상도부터 낮추고, 그래도 느리면 바로 가볍게 그린다. 다음 실행은 한 단계 아래(많이 느리면 맨 아래)로 시작한다
}
function lighten() { Q.min = 1; arena.rfl.value = 0; house(G.cf); post.light(); }
const SETS = {}; // 여자·남자 모형은 고른 쪽만 내려받는다
async function roster(sex, pr) {
  await Promise.all(sex === 'm' ? [one('m', pr), body('w', pr), pic('boy12', pr)] : [one('w', pr)]); await use(sex);
}
const once = (k, f) => SETS[k] ??= f().catch(e => { delete SETS[k]; throw e; }), pic = (n, pr, srgb = true) => once(n, () => loadTex('assets/skin_' + n + '.webp', { srgb, aniso: 8 }, pr)), PICS = { w: { kid: 'girl12', teen: 'girl17', adult: 'woman22' }, m: { teen: 'boy17', adult: 'man22' } };
const body = (sex, pr) => once('body' + sex, async () => { const [A, skinN] = await Promise.all([loadZnk('assets/skater' + (sex === 'w' ? '_w' : '') + '.txt', pr), pic(sex === 'w' ? 'wn' : 'n', pr, false)]); A.geo.mouth = sex === 'w' ? 1.6262 : 1.6198; A.tex = { skinN }; return A; });
const one = (sex, pr) => once(sex, async () => { const p = PICS[sex], [A, ...t] = await Promise.all([body(sex, pr), ...Object.values(p).map(n => pic(n, pr))]); return { ...A, tex: { ...A.tex, ...Object.fromEntries(Object.keys(p).map((k, i) => [k, t[i]])) } }; });
/** 어린 남자는 여자 쪽 모형을 쓴다: 살이 부드럽고 뼈가 작다 */
async function use(sex) { const A = await SETS[sex], B = sex === 'm' && await SETS.bodyw; Skater.load(A, B ? { ...B, tex: { ...B.tex, kid: await SETS.boy12 } } : null); }
(async () => {
  let got = 0; const pr = n => { got += n; $('#boot i').style.setProperty('--p', clamp(got / (G.sex === 'w' ? 4.55e6 : 8.57e6)).toFixed(3)); };
  await Promise.all([roster(G.sex, pr), document.fonts.load('40px BHS', '쇼'), document.fonts.load('600 16px PRE', '쇼')]);
  arena = new Arena(R, scene, Q); post = new Post(R, Q); fx = new Fx(scene, Q); EI = scene.environmentIntensity; DL = arena.dl[0].intensity; if (Q.min) lighten(); resize(); addEventListener('resize', resize); title(); frame(.016); Object.assign(window, { brag, CARD, career, keep, fresh, free, stage, SKILL, buy, can, make, grow, chance, caption, CH, G, C, K, Q, on, tut, lighten, store, frame, begin, title, press, ready, results, R, arena, post, fx, U, Skater, snd }); Object.defineProperties(window, { race: { get: () => race }, ath: { get: () => ath }, act: { value: act } }); window.READY = 1; count('ready'); requestAnimationFrame(t => { last = t; loop(t); });
})().catch(e => { console.error(e); $('#boot p').textContent = $t('그래픽을 불러오지 못했어요. 새로고침하거나 최신 브라우저로 열어 주세요.'); });
