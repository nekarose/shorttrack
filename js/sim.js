// 경기 규칙과 물리. three.js 를 모르는 순수 계산이라 node 로 시험한다: node tools/test_sim.mjs
// 좌표: p = 출발선부터 달린 거리(기준선 d=REF 위), d = 블록에서 바깥으로 잰 거리(m). 왼쪽으로만 돈다.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------- 트랙 (ISU 규격 111.12 m)
export const TR = { L: 28.85, R: 8, REF: .5, HL: 30, HW: 15 };
export const ARC = Math.PI * (TR.R + TR.REF), HALF = TR.L + ARC, LAP = 2 * HALF;
export const FIN = TR.L * .64;            // 결승선: 홈 직선 위
export const DMAX = 6.35;                 // 이보다 바깥은 안전 패드
const mod = (a, n) => ((a % n) + n) % n;
/** 트랙 위 위치 → {x,z, 진행방향 (tx,tz), 바깥방향 (nx,nz), k 코너 안이면 1} */
export function place(s, d, o = {}) {
  s = mod(s, LAP); const back = s >= HALF; if (back) s -= HALF; const r = TR.R + d; let x, z, tx, tz, nx, nz, k = 0;
  if (s < TR.L) { x = s - TR.L / 2; z = r; tx = 1; tz = 0; nx = 0; nz = 1; }
  else { const a = (s - TR.L) / (TR.R + TR.REF), S = Math.sin(a), C = Math.cos(a); x = TR.L / 2 + r * S; z = r * C; tx = C; tz = -S; nx = S; nz = C; k = 1; }
  const g = back ? -1 : 1; o.x = x * g; o.z = z * g; o.tx = tx * g; o.tz = tz * g; o.nx = nx * g; o.nz = nz * g; o.k = k; return o;
}
/** 코너 정도 0~1. 들고 나는 2.5 m 는 부드럽게 */
export const curve = s => { s = mod(s, HALF); return ss(TR.L - 1.5, TR.L + 2.5, s) * (1 - ss(HALF - 2.5, HALF + 1.5, s)) + (s < 1.5 ? 1 - ss(-2.5, 1.5, s) : 0); };
/** 아웃-인-아웃 라인. amp 0 이면 안쪽에 붙고, 클수록 넓게 들어가 코너를 편다 */
export const lineD = (s, amp) => .42 + amp * .5 * (1 + Math.cos(2 * Math.PI * (mod(s, HALF) - TR.L / 2) / HALF));

// ---------------------------------------------------------------- 조율값
// 감속 k 와 추진력은 한 덩어리: 순항 속도 = sqrt(FC/K), 질주 속도 = sqrt(FP/K). 따라붙는 시간상수 = 1/(2·K·v) ≈ 2.2 초
export const C = {
  K: .0203, VC: 11.2, VP: 13.1,           // 순항 11.2 (40 km/h) · 질주 13.1 (47 km/h)
  AMAX: 16.6,                             // 얼음을 무는 힘. 안쪽에 붙으면 sqrt(16.6·8.35)=11.8 m/s 가 한계, 넓게 돌면 12.8
  AS: 9, VLAT: 3.3,                       // 직선 옆가속 · 옆걸음 속도
  DRAFT: .17,                             // 뒤에 붙으면 공기저항 17% 감소
  KI: .36,                                // 기세 충전/초 (2.8 초에 한 칸)
  BT: 1.15, BF: 3.3,                      // 승부수: 1.15 초 동안 +3.3 m/s² (약 +2.2 m/s, 상대보다 3 m 더 간다)
  BLK: .5, BLKV: 5.2, BLKCD: 1.1,         // 막기: 0.5 초 동안 옆으로 5.2 m/s
  OK: .2, HIT: .09,                       // 코너 들고 날 때에서 이만큼(초) 안이면 좋음 · 딱 맞음
  EZ: { win: .35, loose: .79 },           // 가장 쉬울 때(ez 1): 판정 폭 +35% · 코너를 놓쳤을 때 날이 무는 힘
  V0: 12.2, V1: 13.75,                   // 리듬(코너를 잘 돌수록 찬다) 0 과 1 일 때 질주 속도
  LOOSE: .74, KICK: 1.5, KT: .6,          // 코너에서 안 누르면 날이 무는 힘이 이만큼으로 준다 · 끝에 맞춰 떼면 KT 초 동안 +KICK m/s²
  LONG: 1.5, WIDE: .62,                   // 몸 크기 (앞뒤 · 좌우)
};
const FC = C.K * C.VC ** 2, FP = C.K * C.VP ** 2;

export const RACES = {
  500: { name: '500 m', laps: 4.5, n: 4, drain: 4.6, slow: 1 },
  1000: { name: '1000 m', laps: 9, n: 4, drain: 3.8, slow: .955 },
  1500: { name: '1500 m', laps: 13.5, n: 6, drain: 3.2, slow: .93 },
  relay: { name: '계주 2000 m', laps: 18, n: 4, drain: 6.2, slow: 1, relay: true, ease: 1.05, legs: [1, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 2] },
};
// v 상대 속도 배율 · react 반응 시간 · tell 공격 예고 · guard 방어 확률 · push 교대 성공률 · slip 코너에서 밀릴 확률
export const LEVEL = [
  { name: '신예', ez: 1, v: .965, react: .55, tell: .55, guard: .3, push: .35, ki: .7, slip: .16 },
  { name: '국가대표', ez: .6, v: .995, react: .36, tell: .42, guard: .6, push: .6, ki: 1, slip: .08 },
  { name: '세계 정상', ez: .15, v: 1.012, react: .22, tell: .3, guard: .85, push: .8, ki: 1.2, slip: .04 },
];

export class Race {
  /** squads: [{name, code, me?, style:{pace,aggr}}] */
  constructor(kind, level, squads, rnd = Math.random) {
    this.kind = kind; this.R = RACES[kind]; this.lv = LEVEL[level] || level; this.ez = clamp(squads.find(q => q.me)?.pw?.ez ?? this.lv.ez ?? 0); this.rnd = rnd; this.D = this.R.laps * LAP; this.s0 = mod(FIN - this.D, LAP); this.t = 0; this.go = false; this.ev = []; this.over = false; this.rankN = 0;
    const n = squads.length, order = squads.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0;[order[i], order[j]] = [order[j], order[i]]; }
    const gap = n > 4 ? 1.0 : 1.25;
    this.r = squads.map((q, i) => ({
      i, q, me: !!q.me, p: -.35, d: .75 + order[i] * gap, v: 0, vd: 0, ac: 0, st: 100, ki: 1, bal: 1, state: 'set', tm: 0, boost: 0, blk: 0, blkD: 0, blkCd: 0, blkHit: 0, tell: 0, atk: null, stun: 0, lunge: 0, reach: 0, faults: 0, dq: false, time: 0, rank: i + 1, place: 0,
      in: { steer: 0, push: 0, act: false, block: false }, wantD: 1, react: .13 + rnd() * .16, think: rnd() * .2, passes: 0, blocks: 0, top: 0, lapT: 0, best: 0, lap: 0, ln: 0, draft: 0, ahead: null, behind: null, side: {}, threat: null, gap: null,
      leg: 0, ath: 0, exP: this.R.relay ? this.R.legs[0] * LAP : Infinity, ex: 0, stam: [100, 100, 100, 100], exQ: -1, slide: 0,
      pace: (q.style?.pace ?? 0) + (rnd() - .5) * .25, aggr: q.style?.aggr ?? .6, form: 1 + (rnd() - .5) * .012 + (q.edge || 0), pw: { v: 1, eco: 1, ki: 1, lat: 1, ...q.pw }, sp: { ...q.sp, ...q.pw?.sp },
      flow: .4, combo: 0, longest: 0, held: false, cn: null, edge: 1, kick: 0, slip: 0,
    }));
    this.me = this.r.find(r => r.me) || null; this.order = [...this.r]; this.prev = this.order.map(r => r.i); this.hold = {};
  }
  s(r) { return this.s0 + r.p; }
  lapsLeft(r) { return Math.max(0, Math.ceil((this.D - r.p) / LAP)); }
  emit(t, o = {}) { this.ev.push({ t, ...o }); }
  start() { this.go = true; for (const r of this.r) r.tm = r.me ? 0 : r.react, r.state = 'skate'; this.emit('gun'); }
  /** 장기 단계 0~3 을 0~1 로 */
  sp(r, k) { return (r.sp[k] || 0) / 3; }
  /** 판정 폭(초). 쉬울수록 넓다 */
  win(k = C.OK) { return k * (1 + C.EZ.win * this.ez); }
  grade(e) { e = Math.abs(e); return e < this.win(C.HIT) ? 2 : e < this.win() ? 1 : 0; }
  mark(r, q, miss) { if (q) { r.combo++; r.longest = Math.max(r.longest, r.combo); } else r.combo = 0; r.flow = clamp(r.flow + [miss, .05, .1][q]); }
  /** 코너에서 누르기 시작. 다른 데서 눌러도 아무 일 없다 */
  tap(r) {
    if (r.place) return; r.held = true; const c = r.cn; if (!this.drill && (!this.go || !this.running(r) || r.stun > 0) || !c || c.on || c.done || c.a > .5 || c.b < .15) return; // drill 출발 전 연습
    const q = this.grade(c.a); c.on = 1; this.mark(r, q, -.05); this.emit('beat', { r, q, early: c.a > 0, hold: 1 });
  }
  /** 뗀다. 코너 끝에 맞으면 치고 나가고, 이르면 날이 풀린다 */
  lift(r) {
    if (!r.held) return; r.held = false; const c = r.cn; if (!c || !c.on) return; c.on = 0; if (c.a > -.25) return; // 톡 치고 떼면 버틴 것이 아니다
    const q = this.grade(c.b); this.mark(r, q, -.05); if (q || c.b < 0) c.done = 1; if (q) r.kick = C.KT * (q > 1 ? 1 : .6); this.emit('beat', { r, q, early: c.b > 0, out: 1 });
  }
  /** 다가오는 코너. a 들어갈 때까지, b 나올 때까지 남은 시간(초) */
  bend(r) {
    if (r.state === 'fall') { r.cn = null; r.edge = 1; return; } const S = this.s(r), v = Math.max(r.v, 8); let c = r.cn;
    if (!c || S - (c.i + 1) * HALF > v * (r.held && c.on ? .6 : .3)) c = r.cn = { i: Math.floor(S / HALF), on: 0, done: 0 }; const u = S - c.i * HALF; c.a = (TR.L - u) / v; c.b = (HALF - u) / v;
    if (r.held && !c.on && !c.done && c.a < 0 && c.b > .15) c.on = 1; // 미리 누르고 있어도 버틴 것으로 친다
    r.loose = !c.on && !c.done && c.a < -.35 && c.b > .4; if (r.loose && !c.told && r.v > 10) { c.told = 1; this.mark(r, 0, -.08); this.emit('slip', { r }); }
  }
  running(r) { return r.state === 'skate' || r.state === 'stumble'; }

  step(dt) {
    if (!this.go) return; this.t += dt; const R = this.r;
    // ---- 순위와 이웃
    for (const r of R) { r.ahead = r.behind = null; r.draft = 0; r.gapA = 99; r.gapB = 99; r.side.in = r.side.out = null; }
    for (const a of R) for (const b of R) {
      if (a === b || b.state === 'fall') continue; const dp = b.p - a.p, dd = b.d - a.d;
      if (dp > 0 && dp < a.gapA && !b.place) { a.gapA = dp; a.ahead = b; } if (dp <= 0 && -dp < a.gapB && !b.place) { a.gapB = -dp; a.behind = b; }
      if (dp > .9 && dp < 5.5 && Math.abs(dd) < .85) a.draft = Math.max(a.draft, (1 - ss(.35, .85, Math.abs(dd))) * (1 - ss(2.6, 5.5, dp)));
      if (Math.abs(dp) < C.LONG + .25 && Math.abs(dd) < 1.3) { const k = dd < 0 ? 'in' : 'out'; if (!a.side[k] || Math.abs(dd) < Math.abs(a.side[k].d - a.d)) a.side[k] = b; }
    }
    for (const r of R) { this.scan(r); if (!r.me || this.auto || r.place) this.brain(r, dt); }
    for (const r of R) { if (r.me && !this.auto && !r.place) this.bend(r); else { r.loose = false; const k = curve(this.s(r)); if (k > .2 && !r.slip) r.slip = this.rnd() < (this.lv.slip ?? .1) && r.v > 11.6 ? 2 : 1; else if (k < .05) r.slip = 0; } /* 상대도 가끔 코너에서 밀려 안쪽을 연다 */ r.edge += ((r.loose ? lerp(C.LOOSE, C.EZ.loose, this.ez) : r.slip === 2 ? C.LOOSE : 1) - r.edge) * Math.min(1, dt * 7); this.move(r, dt); }
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) this.touch(R[i], R[j]);
    this.rank(dt);
  }

  // ---------------------------------------------------------------- 틈 읽기: 앞사람의 안쪽/바깥쪽이 닿을 때쯤 열려 있나, 뒤에서 누가 오나
  scan(r) {
    const a = r.ahead; r.gap = null;
    if (a && r.gapA < 6 && this.running(a)) {
      const t = clamp((r.gapA - .8) / Math.max(r.v - a.v, 1.6), 0, .9), k = curve(this.s(a) + a.v * t), pd = a.d + a.vd * t;
      const wide = pd + clamp(a.v * a.v / (TR.R + pd) * k - this.grip(a), 0, 6) * t * t * .5; // 힘이 모자라면 밖으로 밀린다
      r.gap = { a, in: ss(.95 - .22 * this.sp(r, 'in'), 1.45 - .3 * this.sp(r, 'in'), wide), out: ss(5.6, 4.6, wide) * (1 - .55 * k), d: wide };
    }
    const b = r.behind; r.threat = null;
    if (b && r.gapB < 4.2 && this.running(b) && r.p - b.p > .2) { const close = b.v - r.v; if (b.boost > 0 || b.tell > 0 || (close > .35 && Math.abs(b.d - r.d) > .3) || b.atk) r.threat = { b, side: b.atk ? (b.atk.side < 0 ? 'in' : 'out') : b.d < r.d ? 'in' : 'out', hot: b.boost > 0 || b.tell > 0, dp: r.gapB }; }
  }
  grip(r) { return C.AMAX * Math.max(1, r.me && !this.auto ? r.pw.v : this.lv.v) ** 2 /* 빠른 선수는 코너도 그만큼 버틴다. 아니면 직선만 빠르고 코너에서 다 밀린다 */ * (.88 + .12 * clamp(r.st / 40)) * (r.boost > 0 ? 1.17 : 1) * (r.state === 'stumble' ? .75 : 1) * r.edge * (r.me && !this.auto ? .96 + .08 * r.flow : 1) /* 코너를 잘 돌수록 날도 더 문다 */ * (1 + .11 * this.sp(r, 'two') + .09 * this.sp(r, 'in') * (1 - ss(.9, 1.5, r.d))); }

  // ---------------------------------------------------------------- 행동
  attack(r) {
    if (!this.running(r) || r.state === 'stumble' || r.stun > 0) return false;
    if (this.D - r.p < 15) { if (!r.lunge) { r.lunge = 1e-3; this.emit('lunge', { r }); } return true; }
    if (r.ex > 0 && r.exQ < 0) { this.exchange(r); return true; }
    if (r.boost > 0 || r.ki < 1) { if (r.me) this.emit('empty', { r }); return false; }
    r.ki -= 1; r.boost = C.BT; this.emit('boost', { r }); return true;
  }
  block(r) {
    if (r.state !== 'skate' || r.blkCd > 0 || r.lunge) return false;
    const b = r.behind && r.gapB < 3.4 ? r.behind : null; const g = this.sp(r, 'blk'); r.blk = C.BLK * (1 + .35 * g); r.blkCd = C.BLKCD * (1 - .4 * g); r.blkHit = 0;
    r.blkD = b ? clamp(b.d + b.vd * .2, .32, 5.4) : Math.max(.32, r.d - 1); this.emit('block', { r }); return true;
  }
  /** 계주 교대: 경계선에 가까울수록 세게 민다 */
  exchange(r, q) {
    const e = Math.abs(r.p - r.exP); if (q === undefined) q = e < 1.0 ? 2 : e < 2.5 ? 1 : 0;
    r.stam[r.ath] = r.st; for (let i = 0; i < 4; i++) r.stam[i] = Math.min(100, r.stam[i] + (i === r.ath ? 0 : 24));
    r.leg++; const from = r.ath; r.ath = r.leg % 4; r.st = r.stam[r.ath]; r.exP = r.leg < this.R.legs.length - 1 ? r.exP + this.R.legs[r.leg] * LAP : Infinity; r.exQ = q; r.ex = 0;
    r.p += 1.15; r.v += [.15, .9, 1.9][q]; r.bal = 1; r.boost = 0; r.swap = { from, t: 0, q }; this.emit('exchange', { r, q, from });
  }

  // ---------------------------------------------------------------- 상대 선수의 판단
  brain(r, dt) {
    const L = this.lv, I = r.in, s = this.s(r), prog = r.p / this.D, a = r.ahead, left = (this.D - r.p) / LAP; I.act = I.block = false;
    if (r.place) { I.push = 0; r.wantD = lerp(r.wantD, 3.4, dt); return; }
    if ((r.think -= dt) <= 0) {
      r.think = .1 + this.rnd() * .08;
      // 체력 계획: 성격(pace)이 앞서면 초반에, 뒤지면 막판에 쓴다
      const plan = this.R.relay ? 100 * (1 - ((r.p - (r.exP === Infinity ? this.D - 2 * LAP : r.exP - this.R.legs[r.leg] * LAP)) / (this.R.legs[r.leg] * LAP)) * .8) : 100 * (1 - Math.pow(clamp(prog), 1.35 - r.pace * .8)) + 3;
      const lead = r.rank === 1 && left > 3.2 && !this.R.relay && this.kind !== '500';
      I.push = r.st > plan && !lead || (left < 1.6 && r.st > 4) || (r.rank > 2 && left < 3 && r.st > 14) ? 1 : 0;
      // 공격
      if (!r.atk && r.gap && r.gapA < 3.6 && r.gapA > .6 && r.stun <= 0 && !r.ex && r.t2 === undefined) {
        const need = clamp(1.25 - left / this.R.laps * .9) * (.35 + r.aggr) * L.ki, surplus = r.v - a.v, g = r.gap;
        if (r.ki >= 1 || surplus > .5) {
          const wi = g.in * (r.d < g.a.d + .3 ? 1.1 : .8) * (1 + .4 * this.sp(r, 'in')), wo = g.out * (surplus > .2 ? .95 : .6) * (1 + .9 * this.sp(r, 'out')), w = Math.max(wi, wo);
          if (w > .55 && this.rnd() < need * w * .13 && r.p - (r.lastAtk ?? -99) > 45 * clamp(this.R.laps / 5 * (left < 3 ? .5 : 1.1), 1, this.R.relay ? 1.8 : 9)) { r.atk = { side: wi >= wo ? -1 : 1, t: 0, a }; r.lastAtk = r.p; r.tell = L.tell * (.8 + this.rnd() * .4); this.emit('tell', { r, a }); }
        }
      }
      // 방어: 알아챈 뒤 반응 시간이 지나야 몸이 간다
      const th = r.threat; if (th && th.hot && !r.guardAt && r.blkCd <= 0) r.guardAt = this.t + L.react * (.7 + this.rnd() * .7);
      if (!th) r.guardAt = 0;
      if (r.guardAt && this.t > r.guardAt && th) { r.guardAt = 0; if (this.rnd() < L.guard * (.6 + r.aggr * .5) && (th.dp > 1.1 || this.rnd() < r.aggr * .12)) I.block = true; else r.blkCd = .5; }
    }
    // 가고 싶은 줄
    let w = lineD(s, clamp((r.v - 10.9) * 1.15, .2, 2.5));
    if (r.atk) {
      const k = r.atk; k.t += dt; const b = k.a, dp = r.p - b.p;
      if (r.tell > 0) { r.tell -= dt; w = clamp(b.d + k.side * .55, .34, 5.2); if (r.tell <= 0 && r.ki >= 1) I.act = true; }
      else w = k.side < 0 ? clamp(b.d - .8, .32, 5) : clamp(b.d + .8, .4, 5.4);
      if (dp > 1.7 || k.t > 2.8 || dp < -4.5 || r.stun > 0 || b.place || (k.side < 0 && dp < -1 && b.d < .75)) { r.atk = null; r.tell = 0; }
    } else if (a && r.gapA < 4 && r.draft > 0 && !(I.push && r.gapA < 1.6)) w = lerp(w, a.d, .8);
    else if (r.rank === 1 && r.threat && left < 4) w = Math.min(w, .9);          // 막판 선두는 안쪽 문을 닫는다
    r.wantD = w;
    if (r.ex > 0 && r.exQ < 0) { if (r.exAim === undefined) { const u = this.rnd(); r.exAim = u < L.push ? (this.rnd() - .5) * 1.4 : u < .9 ? 1.2 + this.rnd() : 2.6; } if (r.p - r.exP > r.exAim) { this.exchange(r); r.exAim = undefined; } }
    if (left < .06 && !r.lunge && this.D - r.p < r.v * (.17 + this.rnd() * .08)) this.attack(r);
    if (I.act) this.attack(r); if (I.block) this.block(r);
  }

  // ---------------------------------------------------------------- 움직임
  move(r, dt) {
    const I = r.in, s = this.s(r), k = curve(s), rad = TR.R + r.d, me = r.me && !this.auto && !r.place;
    r.stun = Math.max(0, r.stun - dt); r.blkCd = Math.max(0, r.blkCd - dt); r.boost = Math.max(0, r.boost - dt); r.bal = Math.min(1, r.bal + dt * .3); if (r.swap) { r.swap.t += dt; if (r.swap.t > 2.6) r.swap = null; }
    if (r.tm > 0 && r.state === 'skate') { r.tm -= dt; if (r.tm > 0) return; }
    if (r.state === 'fall') return this.slide(r, dt);
    if (r.state === 'stumble' && (r.tm2 -= dt) <= 0) r.state = 'skate';
    // --- 계주 교대 구간
    if (this.R.relay && r.exP < Infinity) { const e = r.p - r.exP; if (e > -15 && r.exQ !== -2) { if (!r.ex) { r.ex = 1e-3; r.exQ = -1; if (me) this.emit('exNear', { r }); } r.ex = clamp((e + 15) / 15, 1e-3, 1.4); if (e > 3.2) this.exchange(r, 0); } }
    // --- 추진
    const a0 = r.ahead; // 앞에 누가 달아나면 탐색전을 접고 따라붙는다
    const tired = r.st < 12 ? lerp(.955, 1, r.st / 12) : 1; const kn = this.sp(r, 'out') * ss(1.5, 2.8, r.d); const pr = r.p / this.D, gas = !me ? 1 : this.R.relay ? clamp((r.st - 8) / 8) : this.D - r.p < 1.5 * LAP ? 1 : clamp((r.st - 100 * (1 - pr ** 1.3)) / 6 + .5); /* 내 선수도 체력을 끝까지 나눠 쓰며 알아서 달린다 */ let push = (me ? gas > .3 : I.push) && r.st > .5 && r.state === 'skate' && r.stun <= 0, F = push ? me ? lerp(FC, C.K * lerp(C.V0, C.V1, r.flow) ** 2, gas) : FP : FC;
    F *= tired * tired; if (me) F *= r.pw.v ** 2; if (!r.me || this.auto) { const m = this.me; let band = 1; if (m && !this.auto) { const g = r.p - m.p; const q = this.D - m.p < 1.5 * LAP ? .4 : 1; band = g > 3 ? 1 - Math.min(.045 * q, (g - 3) * .006) : g < -2 ? 1 + Math.min(.09 * q, (-g - 2) * .014) : 1; } /* 무리를 지어 달린다. 막판 한 바퀴 반부터는 달아나면 그만큼 벌어진다 */ const v = this.lv.v * r.form * band * (m && this.R.ease || 1); F *= v * v; }
    if (!push && this.R.slow < 1 && r.p / this.D < .55 && !me && !(a0 && r.gapA > 2.4)) F *= this.R.slow ** 2;
    if (r.v < 9) F *= 1 + 1.15 * (1 + .4 * this.sp(r, 'gun')) * (1 - r.v / 9); if (r.boost > 0) F += C.BF; if (push || r.boost > 0) F += 1.1 * kn; /* 아웃코스 장기: 멀리 도는 만큼 더 민다 */ if (r.state === 'stumble') F *= .35; if (r.stun > 0) F *= .4; if (r.place) F = C.K * 7.5 ** 2;
    // 앞이 막혔으면 간격을 지키며 따라간다 (밀고 들어가지 않는다)
    const a = r.ahead; let brake = 0; if (a && r.gapA < 2.7 && Math.abs(a.d - r.d) < .56 && r.boost <= 0) { const want = a.v + (r.gapA - 1.75) * 1.5; if (r.v > want) { F = Math.min(F, C.K * want * want); brake = clamp((r.v - want) * 3, 0, 5); push = false; } }
    const hold = me && r.cn?.on && r.cn.b > 0, fast = clamp((r.v - C.VC) / (C.VP - C.VC)); if (hold && r.boost <= 0) F = Math.min(F, Math.max(FC, C.K * r.v * r.v * (1 - C.DRAFT * r.draft))); /* 코너는 속도를 지키는 곳. 더 내지는 않는다 */ if (r.kick > 0) { r.kick -= dt; F += C.KICK; }
    let acc = F - C.K * r.v * r.v * (1 - C.DRAFT * r.draft) - brake;
    // --- 옆 움직임: 원심력 v²/r 을 날이 버틴다. 못 버티면 밖으로 밀린다
    let want;
    if (r.blk > 0) { r.blk -= dt; want = clamp((r.blkD - r.d) * 12, -C.BLKV, C.BLKV); }
    else {
      let w = r.wantD;
      if (me) { const n = lineD(s, clamp((r.v - 10.9) * 1.15, .2, 2.5)); w = I.steer < 0 ? lerp(n, .3, -I.steer) : I.steer > 0 ? lerp(n, 4.9, I.steer) : n; if (!I.steer && a && r.gapA < 3.4 && r.draft > .25) w = lerp(n, a.d, .75); r.wantD = w; }
      const near = me && I.steer ? .6 : .74, si = r.side.in, so = r.side.out; if (si) w = Math.max(w, si.d + near); if (so) w = Math.min(w, so.d - near);
      const vl = C.VLAT * (r.boost > 0 ? 1.45 : 1) * r.pw.lat; want = clamp((w - r.d) * 4.2 * r.pw.lat, -vl, vl);
    }
    const cf = r.v * r.v / rad * k, G = this.grip(r), need = cf - (want - r.vd) * 10, lo = -C.AS * (1 - k), hi = lerp(C.AS, G, k) + (r.blk > 0 ? 5 : 0), ac = clamp(need, lo, hi);
    r.vd += (cf - ac) * dt; const slid = r.loose || r.slip === 2; if (slid) { r.vd = Math.min(r.vd, 1.7); acc -= .3 * k; } /* 밀려도 패드까지 날아가지는 않는다 */ r.ac = lerp(r.ac, ac, 1 - Math.exp(-14 * dt)); r.over = clamp((need - hi) / 6) * k; acc -= r.over * (slid ? .3 : .9) + Math.abs(want) * .05;
    r.v = Math.max(0, r.v + acc * dt); r.d += r.vd * dt; r.acc = acc; r.push = push;
    if (r.d < .22) { r.d = .22; r.vd = Math.max(0, r.vd); }
    if (r.d > DMAX) { r.d = DMAX; if (r.vd > 2.6) this.fall(r, null); r.vd = Math.min(0, -r.vd * .3); r.v *= 1 - dt * 1.4; }
    const vt = Math.sqrt(Math.max(0, r.v * r.v - r.vd * r.vd)), p0 = r.p; r.p += vt * dt * (k > 0 ? lerp(1, (TR.R + TR.REF) / rad, k) : 1); r.top = Math.max(r.top, r.v);
    // --- 체력 · 기세
    r.st = clamp(r.st + (hold ? lerp(.8, -this.R.drain * r.pw.eco * .8, fast) : push ? -this.R.drain * r.pw.eco * gas * (me ? 1.12 - .2 * r.flow : 1) * (1 - .35 * kn) * (r.p < LAP * 1.5 ? 1 - .35 * this.sp(r, 'gun') : 1) : (this.R.relay ? 1.2 : .8) + 3 * r.draft) * dt - (r.boost > 0 ? 2 * dt : 0), 0, 100);
    r.ki = Math.min(3, r.ki + C.KI * r.draft * dt * (r.me ? r.pw.ki : this.lv.ki) + .03 * dt);
    // --- 막기 판정: 상대 앞을 먼저 막아섰나
    if (r.blk > 0 && !r.blkHit && r.behind && r.behind.state === 'skate') { const b = r.behind; if (r.gapB > 1.02 && r.gapB < 3 && Math.abs(b.d - r.d) < .4 && (b.boost > 0 || b.tell > 0 || b.atk || b.v > r.v + .3)) { r.blkHit = 1; b.v = Math.min(b.v, r.v) - 1.25; b.boost = 0; b.stun = .55; b.atk = null; b.tell = 0; r.ki = Math.min(3, r.ki + 1); r.v += .75; r.blocks++; this.emit('guard', { r, b }); } }
    // --- 랩 · 결승
    const l1 = Math.floor((r.p - Math.round(this.R.laps % 1 * 2) / 2 * LAP) / LAP + 1); // 교대로 앞으로 옮겨져도 놓치지 않게 센 수와 견준다
    if (l1 > r.ln) { r.ln = l1; if (r.p > 1) { const tl = this.t - r.lapT; if (r.lap > 0 || this.D % LAP < 1) r.best = r.best ? Math.min(r.best, tl) : tl; r.lapT = this.t; r.lap = l1; this.emit('lap', { r, tl, left: Math.round((this.D - r.p) / LAP) }); } }
    if (r.lunge) { r.lunge += dt; r.reach = .72 * (1 + .5 * this.sp(r, 'toe')) * ss(0, .17, r.lunge) * (1 - ss(.42, .7, r.lunge)); if (r.lunge > .45) r.v = Math.max(5, r.v - 5 * dt); if (r.lunge > 1.1 && !r.place) { r.lunge = 0; r.reach = 0; } }
    if (!r.place && r.p + r.reach >= this.D) { const over = (r.p + r.reach - this.D) / Math.max(r.v, 1); r.time = this.t - over; r.place = 1; r.boost = 0; this.emit('finish', { r }); this.settle(); }
  }
  settle() { const f = this.r.filter(r => r.place).sort((a, b) => (a.dq - b.dq) || a.time - b.time); f.forEach((r, i) => r.place = i + 1); this.over = this.r.every(r => r.place) || (this.me ? !!this.me.place : false); }

  slide(r, dt) { // 넘어져서 미끄러진다: 힘이 없으니 똑바로 가고, 트랙이 휘는 만큼 밖으로 밀려난다
    const k = curve(this.s(r)), rad = TR.R + r.d; r.tm2 += dt; let vt = Math.sqrt(Math.max(0, r.v * r.v - r.vd * r.vd)); const a = vt * vt / rad * k; vt = Math.max(0, vt - (vt * r.vd / rad * k) * dt); r.vd += a * dt; const f = Math.max(0, 1 - (r.d >= DMAX ? 4 : 2.1) * dt / Math.max(Math.hypot(vt, r.vd), .4) - .12 * dt);
    vt *= f; r.vd *= f; r.d += r.vd * dt; if (r.d > DMAX) { if (r.vd > 1) this.emit('pad', { r, f: r.vd }); r.d = DMAX; r.vd = -r.vd * .18; vt *= .5; } r.d = Math.max(r.d, .1); r.p += vt * dt * lerp(1, (TR.R + TR.REF) / rad, k); r.v = Math.hypot(vt, r.vd); r.boost = 0;
    if (r.tm2 > 2.3 && r.v < 6) { r.state = 'stumble'; r.tm2 = .9; r.v = Math.min(r.v, 2.5); r.vd = 0; r.bal = 1; this.emit('up', { r }); }
  }
  fall(r, by) { if (r.state === 'fall') return; r.state = 'fall'; r.tm2 = 0; r.bal = 1; r.atk = null; r.tell = 0; r.lunge = 0; r.reach = 0; r.blk = 0; this.emit('fall', { r, by }); }
  hurt(r, x, by) { if (r.state === 'fall' || r.place) return; x *= 1 - .45 * Math.max(this.sp(r, 'two') * curve(this.s(r)), this.sp(r, 'in') * (r.d < 1.2)); r.bal -= x; if (r.bal <= 0) return this.fall(r, by); if (x > .32 && r.state === 'skate') { r.state = 'stumble'; r.tm2 = .5; r.v -= .7; this.emit('wobble', { r }); } }

  // ---------------------------------------------------------------- 접촉과 반칙
  touch(a, b) {
    if (a.place || b.place) return; let dp = b.p - a.p; if (dp < 0) { [a, b] = [b, a]; dp = -dp; } const dd = b.d - a.d, ad = Math.abs(dd); // a 가 뒤, b 가 앞
    if (dp > C.LONG || ad > C.WIDE) return; const key = a.i * 8 + b.i, fresh = !(this.hold[key] > this.t - .5); this.hold[key] = this.t;
    if (b.state === 'fall' || a.state === 'fall') { const f = b.state === 'fall' ? b : a, o = f === a ? b : a; if (o.state !== 'fall' && dp < 1 && fresh) { this.hurt(o, .3 + this.rnd() * .5, f); o.v *= .93; } return; }
    const g = Math.sign(dd) || 1;
    if (ad < .34 && dp > .95) { const rel = a.v - b.v; if (rel > 0) { a.v = b.v - .15; if (fresh && rel > .9) { this.hurt(a, rel * .16, b); this.hurt(b, rel * .1, a); this.emit('bump', { r: a, b, f: rel }); } } return; }
    const pen = C.WIDE - ad, rel = (a.vd - b.vd) * g, mv = pen * .5; a.d = clamp(a.d - g * mv * .9, .22, DMAX); b.d = clamp(b.d + g * mv * .9, .22, DMAX); if (rel > 0) { const m = (a.vd + b.vd) / 2; a.vd = m - g * .25; b.vd = m + g * .25; }
    if (!fresh) return; const f = Math.max(rel, 0) + Math.abs(a.v - b.v) * .25; if (f < .35) return;
    this.emit('bump', { r: a, b, f }); const kb = curve(this.s(b)) * .5 + .75; this.hurt(a, f * .13 * kb * (a.boost > 0 ? .8 : 1), b); this.hurt(b, f * .13 * kb * (b.boost > 0 ? .8 : 1), a);
    if (f < (a.me || b.me ? 1.15 : 2.1)) return; // 반칙: 이미 나란한 상대에게 늦게 몸을 넣었거나, 닫힌 문을 억지로 열었거나
    let who = null, why = ''; if (b.blk > 0 && dp < 1.02) { who = b; why = '늦은 가로막기'; } else if (a.blk > 0) { who = a; why = '밀치기'; } else if (a.boost > 0 && dd > 0 && b.d < .8) { who = a; why = '무리한 인코스'; }
    if (who) { who.faults++; if (who.faults >= 2) who.dq = true; this.emit('fault', { r: who, on: who === a ? b : a, why, n: who.faults }); }
  }

  rank(dt) {
    const o = this.order; o.sort((a, b) => (b.place ? 1 : 0) - (a.place ? 1 : 0) || (a.place && b.place ? a.place - b.place : b.p - a.p)); o.forEach((r, i) => r.rank = i + 1);
    // 추월: 앞뒤가 바뀐 채 0.35 초를 버티면 인정
    for (const a of this.r) for (const b of this.r) { if (a.i >= b.i || a.place || b.place) continue; const k = 100 + a.i * 8 + b.i, now = a.p > b.p ? 1 : -1, h = this.pair ??= {}; const q = h[k] ??= { s: now, t: 0, d: 0 }; if (now !== q.s && Math.abs(a.p - b.p) > .45) { if (!q.t) q.d = now > 0 ? a.d - b.d : b.d - a.d; q.t += dt; if (q.t > .35) { q.s = now; q.t = 0; const w = now > 0 ? a : b, l = now > 0 ? b : a; if (this.t > 5) { w.passes++; if (w.state !== 'fall' && l.state !== 'fall') w.ki = Math.min(3, w.ki + .5); this.emit('pass', { r: w, b: l, inside: q.d < 0, fell: l.state === 'fall' }); } } } else if (now === q.s) q.t = 0; }
  }
}
