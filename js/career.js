// 선수 생활: 12살 동네 대회에서 세계 겨울 대회까지. 규칙과 표만 있고 화면은 없다 (tools/test_sim.mjs 가 시험한다)
// ez 코너 쉬운 정도(1 이 가장 쉽다. sim.js 의 C.EZ) · v 내 기본 속도 배율(어른 1) · foe 상대 능력(sim.js 의 LEVEL 과 같은 모양) · need 이 등수 안이면 다음으로 · crowd 관중 · size 키 · build 체격(팔다리 굵기와 어깨) · look 입는 옷
const foe = (v, k) => ({ v, react: .6 - .38 * k, tell: .6 - .3 * k, guard: .2 + .62 * k, push: .35 + .45 * k, ki: .6 + .6 * k });
export const CH = [
  { age: 12, ez: 1, name: '동네 클럽 대회', v: .93, size: .88, build: .78, crowd: .12, races: [{ kind: '500', name: '결승', need: 3, foe: foe(.945, 0), text: '처음 나가는 대회다. 3위 안에 들면 시상대에 선다.' }], win: '첫 시상대. 감독이 전국 대회 명단에 이름을 올렸다.' },
  { age: 14, ez: .85, name: '전국 유소년 대회', v: .95, size: .92, build: .85, crowd: .3, races: [{ kind: '500', name: '예선', need: 2, up: '결승 진출', foe: foe(.975, .15), text: '전국에서 모인 또래들. 두 명만 결승에 간다.' }, { kind: '500', name: '결승', need: 3, foe: foe(.985, .25), text: '메달을 따면 주니어 대표 선발전에 나갈 수 있다.' }], win: '전국 대회 메달. 이제 다른 클럽도 이름을 안다.' },
  { age: 17, ez: .65, name: '주니어 대표 선발전', v: .97, size: .97, build: .92, crowd: .4, races: [{ kind: '1000', name: '준결승', need: 2, up: '결승 진출', foe: foe(1.02, .4), text: '처음 뛰는 1000 m. 체력을 아껴야 끝까지 간다.' }, { kind: '1000', name: '결승', need: 2, up: '주니어 대표', foe: foe(1.03, .5), text: '대표는 두 명뿐이다. {r}도 같은 자리를 노린다.' }], win: '주니어 대표가 됐다. 다음은 어른들과 겨룬다.' },
  { age: 20, ez: .45, name: '국가대표 선발전', v: .985, size: 1, build: .96, crowd: .55, races: [{ kind: '1500', name: '결승', need: 2, up: '국가대표', foe: foe(1.035, .6), text: '여섯 명 가운데 두 명만 국가대표 옷을 입는다.' }, { kind: '1500', name: '세계 투어', need: 3, world: 1, crowd: .8, foe: foe(1.045, .7), text: '대표 옷을 입고 서는 첫 국제 무대. 3위 안에 들면 세계 대회로 간다.' }], win: '세계 투어 시상대. 이제 남은 대회는 하나다.' },
  { age: 22, ez: .25, name: '세계 겨울 대회', v: 1, size: 1, crowd: 1, world: 1, races: [{ kind: '500', name: '500 m 결승', foe: foe(1.05, .8), text: '네 종목에 나간다. 금메달 하나면 세계 정상이다.' }, { kind: '1000', name: '1000 m 결승', foe: foe(1.05, .85), text: '두 번째 종목. 자리를 먼저 잡는 쪽이 유리하다.' }, { kind: '1500', name: '1500 m 결승', foe: foe(1.045, .9), text: '세 번째 종목. 마지막 세 바퀴에 승부가 난다.' }, { kind: 'relay', name: '계주 결승', foe: foe(1.075, .9), text: '마지막은 계주. 오늘 {r}은 우리 편이다.' }] },
];
export const LAST = CH.length - 1;
/** 키우는 것. 기본 셋은 5단계(값 1~5점), 장기는 3단계(값 2~4점). 장기는 이름난 선수들의 특기에서 가져왔고 효과는 sim.js 의 sp() 에 있다 */
export const SKILL = {
  pow: { name: '힘', text: '더 빨리 달린다', max: 5 }, sta: { name: '체력', text: '빠르게 더 오래 달린다', max: 5 }, agi: { name: '민첩', text: '줄을 빨리 바꾸고 기세가 빨리 찬다', max: 5 },
  out: { name: '아웃코스 질주', text: '바깥으로 크게 돌아 나가도 속도와 체력을 덜 잃는다', max: 3, art: 1 }, in: { name: '인코스 파고들기', text: '좁은 안쪽 틈도 열리고, 안쪽에 붙어도 밀려나지 않는다', max: 3, art: 1 },
  two: { name: '네 발 코너링', text: '코너에서 두 손을 짚어 더 눕고, 부딪쳐도 버틴다', max: 3, art: 1 }, gun: { name: '번개 출발', text: '출발 가속이 세고 첫 바퀴에 체력을 아낀다', max: 3, art: 1 },
  blk: { name: '길목 지키기', text: '막기가 길어지고 다시 쓰기까지 짧아진다', max: 3, art: 1 }, toe: { name: '날 들이밀기', text: '결승선에서 날이 더 멀리 나간다', max: 3, art: 1 },
};
export const cost = (k, lv) => lv + (SKILL[k].art ? 2 : 1);
export const can = (c, k) => { const u = c.up[k] || 0; return u < SKILL[k].max && c.pt >= cost(k, u); };
export const buy = (c, k) => can(c, k) ? { ...c, pt: c.pt - cost(k, c.up[k] || 0), up: { ...c.up, [k]: (c.up[k] || 0) + 1 } } : c;
/** 경기에서 쌓은 점수: [무엇, 점수]. r 은 sim.js 의 선수 */
export const earn = (place, r) => [['완주', 1], ['등수', place ? Math.max(0, 4 - place) : 0], ['추월', Math.min(2, r.passes)], ['차단', Math.min(1, r.blocks)], ['코너', +(r.longest >= 6)]].filter(x => x[1]);
/** ch 장, rd 경기, up 키운 것, pt 남은 점수, lose 이 경기에서 이어서 진 수, vs 라이벌 전적, won 이번 세계 대회 등수, tot 세계 대회 메달, games 치른 세계 대회, face 만든 얼굴(face.js), name 지은 이름(비면 기본 이름) */
export const fresh = () => ({ ch: 0, rd: 0, up: {}, pt: 0, lose: 0, vs: [0, 0], won: [], tot: [0, 0, 0], games: 0, face: null, name: '' });
/** 지은 이름: 앞뒤·겹친 빈칸과 안 보이는 글자를 걷고 10자까지 */
export const tidyName = s => typeof s === 'string' ? [...s.normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 10).join('').trim() : '';
/** 상대 선수도 장기가 하나씩 있다. 어릴 때는 약하다 */
export const foeArt = ch => [0, 1, 1, 2, 2][ch];
export const stage = c => { const ch = CH[c.ch]; return { ...ch, ...ch.races[c.rd], title: ch.name, crowd: ch.races[c.rd].crowd ?? ch.crowd, world: ch.world || ch.races[c.rd].world }; };
export const age = c => CH[c.ch].age + (c.ch === LAST ? 4 * c.games : 0);
/** 내 능력: 나이 + 키운 것 + 진 만큼 더 한 훈련(최대 네 번) */
export const power = c => { const { pow = 0, sta = 0, agi = 0, ...sp } = c.up; return { v: CH[c.ch].v * (1 + .005 * pow + .007 * Math.min(4, c.lose)), ez: CH[c.ch].ez + .12 * Math.min(4, c.lose), eco: 1 - .06 * sta, ki: 1 + .16 * agi, lat: 1 + .06 * agi, sp }; };
/** 경기 하나를 마친 뒤. place 는 등수(실격이면 0), beat 는 라이벌을 이겼나(같은 편이면 null). [다음 상태, 무슨 일] */
export function advance(c, place, beat = null, pt = 0) {
  const s = stage(c), n = { ...c, vs: beat === null ? c.vs : [c.vs[0] + beat, c.vs[1] + !beat], lose: 0, pt: c.pt + pt }, more = c.rd + 1 < CH[c.ch].races.length;
  if (c.ch < LAST) return !place || place > s.need ? [{ ...n, lose: c.lose + 1 }, 'fail'] : more ? [{ ...n, rd: c.rd + 1 }, 'pass'] : [{ ...n, ch: c.ch + 1, rd: 0 }, 'clear'];
  n.won = [...c.won, place]; n.tot = c.tot.map((t, i) => t + (place === i + 1)); if (more) return [{ ...n, rd: c.rd + 1 }, 'event'];
  return [{ ...n, rd: 0, won: [], games: c.games + 1 }, n.won.includes(1) ? 'gold' : 'nogold'];
}
