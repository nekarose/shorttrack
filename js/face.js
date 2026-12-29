// 얼굴 빚기: 만든 얼굴과 그 얼굴의 어린 시절. 나이는 메시에 든 열두 살 머리(m5 여자 · m6 남자)와 어른 머리 사이를 잇는다. 쉬는 자세의 메시(단위 m, 눈높이 1.693)에 부드러운 변형을 더한다. 값은 모두 -1~1
import { THREE, clamp, lerp, sstep } from './core.js';
export const SHAPE = { // 묶음: [값 이름, 보이는 이름]
  얼굴: [['wid', '얼굴 폭'], ['jaw', '턱 폭'], ['chin', '턱 길이'], ['chk', '볼살']],
  눈: [['eye', '눈 크기'], ['gap', '눈 사이'], ['tilt', '눈꼬리'], ['brow', '눈썹 높이']],
  '코와 입': [['nose', '콧대'], ['wing', '콧볼'], ['mou', '입 크기'], ['lip', '입술']],
};
export const TONE = [[1.08, 1.02, .99], [1, 1, 1], [.93, .87, .8], [.76, .67, .6], [.55, .46, .41]], IRIS = [[1, 1, 1], [2.1, 2.3, 1.8], [1.7, 4.6, 4.4], [1.6, 5, 11]], HAIR = ['#17110e', '#3a2214', '#7a4a22', '#b98d4e', '#7c2f16'];
export const BANG = ['없음', '일자', '옆으로', '가르마', '삐죽'];
export const plain = () => ({ base: -1, tone: 1, iris: 0, hair: 0, bang: 2, scar: 0, beard: 0, frk: 0, ...Object.fromEntries(Object.values(SHAPE).flat().map(([k]) => [k, 0])) });
export const chance = (r = Math.random) => { const f = plain(), pick = n => r() * n | 0; f.base = pick(6) - 1; f.tone = pick(3); f.iris = r() < .7 ? 0 : pick(4); f.hair = r() < .6 ? pick(2) : pick(5); f.bang = pick(5); f.frk = +(r() < .25); f.scar = +(r() < .15); for (const [k] of Object.values(SHAPE).flat()) f[k] = Math.round((r() + r() - 1) * 80) / 100; return f; };
/** 저장된 값이 이상해도 그릴 수 있게 다듬는다 */
export const tidy = f => { if (!f || typeof f !== 'object') return null; const o = plain(), n = (k, a, b) => { const v = +f[k]; if (Number.isFinite(v)) o[k] = clamp(v, a, b); }, i = (k, m, lo = 0) => { n(k, lo, m); o[k] = Math.round(o[k]); }; i('base', 4, -1); i('tone', TONE.length - 1); i('iris', IRIS.length - 1); i('hair', HAIR.length - 1); i('bang', BANG.length - 1); i('frk', 1); i('scar', 1); i('beard', 1); for (const [k] of Object.values(SHAPE).flat()) n(k, -1, 1); return o; };
/** 나이 → 어린 정도. 12살 1, 20살부터 0 */
export const kidOf = age => clamp((20 - age) / 8);
/** 눈동자 자리와 크기. 아이는 눈동자가 크다 */
export const eyeOf = (f, k, C) => ({ c: [C[0] + .0035 * f.gap, C[1], C[2]], s: (1 + .11 * f.eye) * (1 + .22 * k) });
const g = x => Math.exp(-x * x);
function bend(p, f, C, m, lid) { // p: [x,y,z] 를 그 자리에서 고친다. m 은 이 얼굴의 입 높이, lid 는 눈꺼풀이 있는 메시(눈알이 아닌 것)
  let [x, y, z] = p; const s = x < 0 ? -1 : 1, front = sstep(.03, .10, z), hm = 1 - sstep(1.712, 1.742, y), ny = sstep(1.556, 1.598, y); x *= s;
  const ex = C[0], ey = C[1], r = Math.hypot(x - ex, y - ey), low = 1 - sstep(-.014, -.002, y - ey), wm = sstep(.045, .075, z) * sstep(.001, .013, x), we = (1 - sstep(.019, lerp(.038, .056, low), r)) * wm, wz = (1 - sstep(.016, lerp(.028, .056, low), r)) * wm; // 눈 밑은 볼까지 길게 이어야 둔덕이 안 생긴다
  const u = y < ey ? ey - (ey - y) * (ey - 1.6295) / (ey - m) : y; // 코·입·턱의 자리는 나이와 성별마다 달라 입 높이에 맞춰 읽는다
  // 눈을 뜬 정도: 눈꺼풀만 위아래로 옮긴다. 눈알(반지름 12mm)이 둥글어 가운데로 올수록 앞으로 나온다
  if (lid && f.eye && we > 0) { const dy = y - ey, n = dy * (1 + (f.eye < 0 ? .36 : .20) * f.eye * g(dy / .0125) * (1 - sstep(.012, .024, Math.abs(x - ex)))); y = ey + n; z += Math.max(0, dy * dy - n * n) / .024 * wm; }
  // 눈: 눈알·눈꺼풀·눈썹 밑이 한 덩어리로 커지고 돈다
  if (we > 0) { const q = 1 + .11 * f.eye * we, a = .17 * f.tilt * we, dx = (x - ex) * q, dy = (y - ey) * q, c = Math.cos(a), n = Math.sin(a); x = ex + dx * c - dy * n + .0035 * f.gap * we; y = ey + dx * n + dy * c; z = C[2] + (z - C[2]) * (1 + .11 * f.eye * wz); }
  y += .0038 * f.brow * front * g((y - 1.708) / .011) * hm;
  // 코
  const nx = g(x / .013), nb = sstep(1.642, 1.660, u) * (1 - sstep(1.682, 1.722, u)); z += (f.nose < 0 ? .0045 : .0062) * f.nose * nx * nb * front; x *= 1 + .26 * f.wing * g((u - 1.659) / .012) * (1 - sstep(.017, .028, x)) * front;
  // 입
  const my = g((u - 1.629) / .012), mx = 1 - sstep(.024, .046, x); x *= 1 + .20 * f.mou * my * mx * front; z += .0022 * f.lip * my * g(x / .02) * front; y += (u - 1.6295) * .42 * f.lip * g((u - 1.6295) / .010) * g(x / .024) * front;
  // 볼, 턱, 얼굴 폭
  const cb = g((x - .050) / .024) * g((u - 1.640) / .024) * sstep(.02, .06, z); x += .0062 * f.chk * cb; z += .0042 * f.chk * cb;
  x *= 1 + .13 * f.jaw * g((u - 1.606) / .027) * ny; y -= .0075 * f.chin * (1 - sstep(1.592, 1.640, u)) * ny * front; x *= 1 + .055 * f.wid * hm * ny;
  p[0] = x * s; p[1] = y; p[2] = z;
}
/** 어린 몸: 가슴과 엉덩이를 판판하게, 어깨·골반을 좁게 */
function child(p, k) { let [x, y, z] = p; const ax = Math.abs(x), t = (1 - sstep(.15, .20, ax)); if (y > 1.06 && y < 1.44 && z > 0) { const m = lerp(.105, .070, sstep(1.10, 1.42, y)) * (1 - .35 * sstep(.04, .15, ax)); if (z > m) z = lerp(z, m + (z - m) * .08, k * t * sstep(1.06, 1.12, y)); } if (y > .78 && y < 1.08) { const w = g((y - .93) / .085) * k; x *= 1 - .09 * w; if (z < -.03) z = -.03 + (z + .03) * (1 - .42 * w); } p[0] = x; p[1] = y; p[2] = z; }
const memo = new WeakMap(); // geo → 최근에 빚은 것
/** 메시 하나를 빚는다. name: skin · eyes · brow · gear. base 는 원래 있던 다섯 얼굴(-1 은 기본) */
export function sculpt(geo, name, base, face, kid, C) {
  const src = geo[name], M = memo.get(geo) || memo.set(geo, new Map()).get(geo), key = name + base + kid.toFixed(2) + (name === 'gear' ? face?.boy ? 'b' : '' : JSON.stringify(face || 0)); if (M.has(key)) { const o = M.get(key); M.delete(key); M.set(key, o); return o; }
  const o = new THREE.BufferGeometry(); for (const a in src.attributes) if (!/^m\d/.test(a)) o.setAttribute(a, src.attributes[a]); o.setIndex(src.index); o.userData = { lod: src.userData.lod }; if (name === 'gear' && face?.boy) { const x = src.attributes.aux, cut = I => { const q = []; for (let t = 0; t < I.count; t += 3) if (Math.floor(x.getX(I.getX(t)) * 16 + .5) < 9) q.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); return new THREE.BufferAttribute(new Uint32Array(q), 1); }; o.setIndex(cut(src.index)); o.userData.lod = cut(src.userData.lod); } // 남자아이는 묶은 머리를 뺀다
  const p0 = src.attributes.position.array, p = p0.slice(), d = name !== 'gear' && base >= 0 ? src.attributes['m' + base].array : null, ch = kid && name !== 'gear' ? src.attributes[face?.boy ? 'm6' : 'm5'].array : null, mouth = lerp(geo.mouth ?? 1.6262, face?.boy ? 1.6227 : 1.629, kid), f = face || plain(), v = [0, 0, 0];
  for (let i = 0; i < p.length; i += 3) { for (let j = 0; j < 3; j++) v[j] = p[i + j] + ((d ? d[i + j] : 0) + (ch ? ch[i + j] * kid : 0)) / 32767 * .03; if (name === 'gear' && v[1] < 1.62 && v[1] > 1.4 && Math.floor(src.attributes.aux.getX(i / 3) * 16 + .5) === 8) v[1] = 1.62 - (1.62 - v[1]) * (1 - .7 * kid); /* 머리를 키워도 턱끈이 가슴에 안 닿게 */ name === 'gear' ? child(v, kid) : bend(v, f, C, mouth, name !== 'eyes'); p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; }
  o.setAttribute('position', new THREE.BufferAttribute(p, 3)); if (name === 'skin' || name === 'gear') o.setAttribute('normal', relit(src, p0, p)); smile(o, src, name); M.set(key, o); if (M.size > 48) { const [k, x] = M.entries().next().value; M.delete(k); x.dispose(); x.userData.lodG?.dispose(); x.userData.bang?.dispose(); } return o;
}
/** 활짝 웃는 표정(m7)을 모프로 단다. 얼굴이 누구든 나이가 몇이든 같은 움직임을 더한다. 살갗은 볼과 입가의 그늘까지 바뀐다 */
export function smile(o, src, name) {
  if (o.morphAttributes.position || (name !== 'skin' && name !== 'brow')) return o; const p = o.attributes.position.array, d = Float32Array.from(src.attributes.m7.array, x => x / 32767 * .03); o.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; o.morphTargetsRelative = true;
  if (name === 'skin') { const n = o.attributes.normal, r = relit(o, p, p.map((x, i) => x + d[i])), e = new Float32Array(p.length); for (let i = 0; i < n.count; i++) for (let j = 0; j < 3; j++) e[i * 3 + j] = (r.array[i * n.itemSize + j] - n.array[i * n.itemSize + j]) / 127; o.morphAttributes.normal = [new THREE.BufferAttribute(e, 3)]; }
  return o;
}
/** 앞머리: 이마와 관자놀이 살갗을 떠서 살짝 띄운 껍질. 모양은 skater.js 의 bangM 이 오려 낸다 */
export function fringe(skin) {
  const u = skin.userData; if (u.bang) return u.bang; const P = skin.attributes.position.array, n = skin.attributes.normal, I = skin.index.array, o = new THREE.BufferGeometry(), p = P.slice(), ix = [], on = i => P[i * 3 + 1] > 1.655 && P[i * 3 + 1] < 1.772 && P[i * 3 + 2] > .012; // 정수리는 헬멧 속이라 뺀다(두면 헬멧을 뚫는다)
  for (let t = 0; t < I.length; t += 3) if (on(I[t]) && on(I[t + 1]) && on(I[t + 2])) ix.push(I[t], I[t + 1], I[t + 2]); for (const i of new Set(ix)) { const h = .0016 + .0034 * sstep(1.70, 1.75, P[i * 3 + 1]); p[i * 3] += n.getX(i) * h; p[i * 3 + 1] += n.getY(i) * h; p[i * 3 + 2] += n.getZ(i) * h; }
  for (const a in skin.attributes) o.setAttribute(a, skin.attributes[a]); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setIndex(ix); return u.bang = o;
}
/** 법선: 바뀐 만큼만 더한다. 이음매에서도 갈라지지 않는다 */
function relit(src, p0, p1) {
  const I = src.index.array, n = src.attributes.normal, A = new Float32Array(p0.length), out = n.array.slice(), st = n.itemSize, add = (p, sg) => { const F = new Float32Array(p.length); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { F[q] += x; F[q + 1] += y; F[q + 2] += z; } } for (let i = 0; i < F.length; i += 3) { const l = Math.hypot(F[i], F[i + 1], F[i + 2]) || 1; for (let j = 0; j < 3; j++) A[i + j] += sg * F[i + j] / l; } };
  add(p1, 1); add(p0, -1); for (let i = 0, v = 0; i < A.length; i += 3, v += st) { const x = out[v] / 127 + A[i], y = out[v + 1] / 127 + A[i + 1], z = out[v + 2] / 127 + A[i + 2], l = Math.hypot(x, y, z) || 1; out[v] = Math.round(x / l * 127); out[v + 1] = Math.round(y / l * 127); out[v + 2] = Math.round(z / l * 127); } return new THREE.BufferAttribute(out, st, n.normalized);
}
