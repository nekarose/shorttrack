// 선수: 재질, 유니폼, 스케이팅 동작(전부 계산으로 만든다)
import { THREE, V3, Q4, M4, v3, clamp, lerp, sstep, damp } from './core.js';
import { Rig, euler, carry } from './rig.js'; import { sculpt, fringe, eyeOf, plain, TONE, IRIS, HAIR, smile } from './face.js';

export const U = { uTime: { value: 0 }, uRim: { value: new THREE.Color(.55, .72, 1.0) } };
/** MeshStandardMaterial 에 코드 끼워 넣기. mask 0 이면 화면 모션 블러에서 빠진다 */
export function patch(mat, { uni = {}, vpars = '', vmain = '', fpars = '', color = '', rough = '', normal = '', emissive = '', post = '', key, mask }) {
  mat.userData.u = uni; mat.fog = false; mat.onBeforeCompile = s => {
    s.uniforms.uTime = U.uTime; for (const k in uni) s.uniforms[k] = uni[k];
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${vpars}`).replace('#include <fog_vertex>', `#include <fog_vertex>\n${vmain}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime;\n${fpars}`).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${emissive}`).replace('#include <opaque_fragment>', `${post}\n#include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${mask === undefined ? '' : `gl_FragColor.a=${mask.toFixed(2)};`}`);
  }; mat.customProgramCacheKey = () => key; return mat;
}
const REST = { vpars: `attribute vec4 aux; varying vec3 vR,vRN; varying vec4 vAux;`, vmain: `vR=position; vRN=normal; vAux=aux;` };
const REST2 = { vpars: `attribute vec2 aux; varying vec3 vR,vRN; varying vec2 vAux;`, vmain: `vR=position; vRN=normal; vAux=aux;` };
const FP = `varying vec3 vR,vRN; varying vec2 vAux;
vec3 bumpH(vec3 n, vec3 vp, float h, float k){ vec3 dx=dFdx(vp),dy=dFdy(vp); vec3 r1=cross(dy,n),r2=cross(n,dx); float d=dot(dx,r1); vec2 dh=vec2(dFdx(h),dFdy(h))*k; vec3 g=sign(d)*(dh.x*r1+dh.y*r2); return normalize(abs(d)*n-g); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`;
const RIMC = k => `{ vec3 vd=normalize(vViewPosition); float fr=pow(1.-clamp(dot(normal,vd),0.,1.),3.); vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); outgoingLight+=uRim*fr*clamp(dot(normal,up)*.6+.5,0.,1.)*${k}*vAux.y; }`;

/** 등·허벅지·헬멧에 찍는 글자 (한 장 512x256: 왼쪽 등 글자, 오른쪽 위 허벅지, 오른쪽 아래 헬멧 번호) */
function label(code, num) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const f = (s, t, X, Y, w) => { x.font = `${s}px "BHS","Black Han Sans",sans-serif`; x.fillText(t, X, Y, w); };
  f(300, code, 300, 256, 560); f(250, code, 800, 136, 400); f(270, num, 800, 392, 400); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}
function gearMat(k) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .5, clearcoat: 0 });
  return patch(m, {
    key: 'gear', mask: 0, ...REST2, uni: { uA: { value: new THREE.Color(k.a) }, uB: { value: new THREE.Color(k.b) }, uC: { value: new THREE.Color(k.c) }, uH: { value: new THREE.Color(k.h) }, uV: { value: k.v || 0 }, uHr: { value: new THREE.Color(k.hair || '#17110e') }, tL: { value: label(k.code, k.num) }, uRim: U.uRim, uGlow: k.glow },
    fpars: FP + `uniform vec3 uA,uB,uC,uH,uRim,uHr; uniform float uV,uGlow; uniform sampler2D tL; float gPart,gBump,gCoat;
      float box(vec2 u){ vec2 a=step(vec2(0.),u)*step(u,vec2(1.)); return a.x*a.y; } float ed(float d){ return clamp(.5-d/max(fwidth(d),1e-5),0.,1.); }`,
    color: /*glsl*/`{ float pt=floor(vAux.x*16.+.5); gPart=pt; gBump=0.; gCoat=0.; vec3 p=vR,n=normalize(vRN),c=uA; float ax=abs(p.x),rf=.46,mt=0.;
      if(pt<.5){ // 슈트: 옆구리·팔·다리 바깥 줄, 사선 절개, 봉제선
        float arm=smoothstep(.215,.235,ax-.12*(1.42-p.y)); float tor=1.-arm; float leg=step(p.y,.93)*(1.-step(.36,ax)*step(.93,p.y));
        float d1; if(uV<.5) d1=(p.y-1.19)-p.x*.55; else if(uV<1.5) d1=abs(p.x)*.9-(p.y-1.02)*.55; else d1=1.27-p.y+.03*sin(p.x*22.);
        float up=ed(d1); vec3 torso=mix(uB,uA,up); float side=ed(.115-(ax-.02*sin(p.y*7.))); torso=mix(torso,uC,side*step(.98,p.y)*.0+0.);
        float ln=ed(abs(d1)-.006); torso=mix(torso,uC,ln);
        vec3 lg=uB; float out1=(abs(n.x)>.0?sign(p.x)*n.x:0.); float st=ed(.62-out1+.10*sin(p.y*5.)); lg=mix(lg,uA,st); float sl=ed(abs(p.y-.66-.35*(p.z))-.032); lg=mix(lg,uC,sl); lg=mix(lg,uB,ed(p.y-.36));
        c=mix(lg,torso,ed(.945+.10*ax-p.y+.0)); vec3 am=mix(uA,uC,ed(abs(p.y-1.255)-.014)); am=mix(am,uB,ed(p.y-1.18)); c=mix(c,am,arm*step(.95,p.y));
        vec2 bu=vec2(.5-p.x/.30,(p.y-1.235)/.17); if(p.z<0.&&n.z<-.1){ float t=texture2D(tL,vec2(bu.x*.58,bu.y*1.)).r*box(bu)*tor; c=mix(c,vec3(.93),smoothstep(.35,.65,t)); }
        vec2 tu=vec2(.5-(p.z-.005)*sign(p.x)/.17,(p.y-.715)/.10); if(out1>.45&&p.y<.93){ float t=texture2D(tL,vec2(.59+tu.x*.41,.5+tu.y*.5)).r*box(tu); c=mix(c,vec3(.93),smoothstep(.35,.65,t)); }
        float seam=min(abs(ax-.0+0.)+step(0.,p.z)*9.,abs(out1-.05)*.12+.004); seam=min(seam,abs(p.y-1.0-.10*ax)); float s=ed(seam-.0016); c*=1.-.45*s; gBump=-s*.0012;
        // 관절의 천 주름
        float w=exp(-pow((p.y-.52)/.05,2.))*step(p.z,.02)+exp(-pow((p.y-.98)/.07,2.))*.9+exp(-pow((ax-.44)/.04,2.))*step(1.,p.y)*.8; gBump+=.0007*w*sin(p.y*150.+sin(p.x*60.)*1.4+p.z*40.); float wv=sin(p.x*1700.)*sin(p.y*1700.)*sin(p.z*1700.); rf=.40+.05*wv; c*=.96+.06*vn(p.xy*60.+p.z*50.); gCoat=.16;
      } else if(pt<1.5){ c=mix(vec3(.018),uC*.55,ed(abs(n.y-.75)-.18)*.0+step(.86,vn(p.xz*90.))*.06); rf=.72; gBump=.0006*vn(p.xy*900.); }
      else if(pt<2.5){ c=vec3(.86,.80,.62); rf=.12; gCoat=1.; }
      else if(pt<3.5){ c=vec3(.016,.017,.020); rf=.78; gBump=.0005*sin(p.y*1500.); float h=ed(abs(p.y-1.578)-.0035); c=mix(c,uC,h*.8); }
      else if(pt<4.5){ // 카본 부츠
        vec2 q=vec2(p.z+p.x*.3,p.y+p.x*.5)*150.; float t=step(.5,fract((floor(q.x)+floor(q.y))*.25)); float f=mix(sin(fract(q.x)*3.14),sin(fract(q.y)*3.14),t); c=vec3(.012,.013,.016)*(1.+1.6*t*f); rf=.30; gCoat=1.; float s=ed(abs(p.y-.055-.12*p.z)-.0045); c=mix(c,uA,s); float cf=ed(.135-p.y); c=mix(c,uB*.8+.02,cf); }
      else if(pt<5.5){ c=vec3(.72,.76,.80); mt=1.; rf=.16+.16*vn(vec2(p.z*26.,p.y*300.)); }
      else if(pt<6.5){ c=mix(uC,vec3(.6),.25); mt=.85; rf=.28; }
      else if(pt<7.5){ // 헬멧
        vec3 h=p-vec3(0.,1.735,.012); float az=atan(h.x,h.z); c=uH; float mid=ed(abs(h.x)-.0085-.012*smoothstep(-.1,.1,h.z)); c=mix(c,uA,mid); float lo=ed(h.y+.012-.06*smoothstep(-.02,-.12,h.z)); c=mix(c,uB,lo); float l2=ed(abs(h.y+.014-.06*smoothstep(-.02,-.12,h.z))-.0024); c=mix(c,uC,l2);
        vec2 hu=vec2(.5-(h.z+.035)*sign(h.x)/.115,(h.y-.004)/.070); if(abs(n.x)>.5){ float t=texture2D(tL,vec2(.59+hu.x*.41,hu.y*.5)).r*box(hu); c=mix(c,uB*.35,smoothstep(.35,.65,t)); }
        vec2 hb=vec2(.5-h.x/.115,(h.y-.002)/.07); if(n.z<-.55){ float t=texture2D(tL,vec2(.59+hb.x*.41,hb.y*.5)).r*box(hb); c=mix(c,uB*.35,smoothstep(.35,.65,t)); } rf=.24; gCoat=1.; }
      else if(pt>8.5){ float a=atan(n.x,-n.z); float f=vn(vec2(a*26.,p.y*5.))*.6+vn(vec2(a*70.,p.y*9.))*.4; c=uHr*(.45+1.1*f); rf=.38+.2*f; gBump=.0016*f; c=mix(c,uC*.7,ed(abs(p.y-1.662)-.006)); }
      else { c=vec3(.02); rf=.6; }
      diffuseColor.rgb=c*mix(.35,1.,vAux.y); gBump*=1.; vMt=mt; vRf=rf; }`.replace('vMt=mt; vRf=rf;', 'gMt=mt; gRf=rf;'),
    rough: `roughnessFactor=gRf;`, normal: `metalnessFactor=gMt; if(abs(gBump)>0.) normal=bumpH(normal,-vViewPosition,gBump,1.);`,
    post: `outgoingLight+=diffuseColor.rgb*uGlow; ` + RIMC('.16'),
  });
}
// gMt/gRf 는 전역으로 둔다
const g0 = gearMat; const gearM = k => { const m = g0(k), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('float gPart,gBump,gCoat;', 'float gPart,gBump,gCoat,gMt,gRf;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gMt;').replace('metalnessFactor=gMt; if', 'if').replace('material.clearcoat = clearcoat;', 'material.clearcoat = gCoat;'); }; m.clearcoat = .5; m.clearcoatRoughness = .12; return m; };

/** 나이에 맞는 피부 그림. 모양은 나이를 따라 이어지고 그림은 셋(열두 살 · 열일곱 살 · 어른) */
const skinOf = (tex, K) => K > .6 ? tex.kid : K ? tex.teen : tex.adult;
const marks = (F, K, look) => K ? [0, 0] : F ? [F.scar, F.beard] : [0, look.beard || 0]; // 흉터와 수염은 어른에게만
function skinM(tA, tN, tone, hair, frk, mk) {
  const m = new THREE.MeshStandardMaterial({ map: tA, roughness: .55 });
  return patch(m, {
    key: 'skin', mask: 0, ...REST2, uni: { tSN: { value: tN }, uTone: { value: new THREE.Color(...tone) }, uHr: { value: new THREE.Color(hair) }, uFrk: { value: frk }, uMk: { value: new THREE.Vector2(...mk) }, uRim: U.uRim }, fpars: FP + `uniform sampler2D tSN; uniform vec3 uTone,uRim,uHr; uniform float uFrk; uniform vec2 uMk;`,
    color: `{ float ax=abs(vR.x),lu=dot(diffuseColor.rgb,vec3(.35,.5,.15)),hr=smoothstep(.13,.05,lu)*step(1.640,vR.y)*max(max(smoothstep(.066,.071,ax),smoothstep(1.733,1.741,vR.y)),smoothstep(.05,.03,vR.z)); // 그림의 까만 머리를 고른 색으로
      if(uFrk>0.){ vec2 q=vR.xy*430.; float d=length(fract(q)-.5-.3*(vec2(hash(floor(q)),hash(floor(q)+7.))-.5)); float z=exp(-pow((ax-.026)/.020,2.)-pow((vR.y-1.664)/.010,2.))*step(.08,vR.z); diffuseColor.rgb*=1.-uFrk*vec3(.22,.34,.40)*z*smoothstep(.34,.16,d)*step(.45,hash(floor(q)+3.)); }
      if(uMk.x>0.){ float a=(vR.y-1.668-(vR.x+.052)*.55)/.0016,b=(vR.x+.050)/.0125; b*=b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.50,.43),.85*exp(-a*a-b*b)*step(.02,vR.z)); }
      if(uMk.y>0.){ float lp=vR.x/.023,ly=(vR.y-1.620)/.0085,j=(1.-smoothstep(1.626,1.644,vR.y-.45*max(0.,ax-.03)))*smoothstep(1.560,1.580,vR.y)*(1.-exp(-lp*lp-ly*ly))*smoothstep(.015,.045,vR.z),n=hash(floor(vR.xy*2400.)+floor(vR.z*2400.)); diffuseColor.rgb*=mix(vec3(1.),vec3(.40,.43,.48),uMk.y*clamp(j,0.,1.)*(.55+.45*n)); }
      diffuseColor.rgb*=uTone; diffuseColor.rgb=mix(diffuseColor.rgb,uHr*(.45+11.*lu),hr); diffuseColor.rgb*=mix(vec3(.34,.18,.13),vec3(1.),smoothstep(0.,1.,vAux.y)); diffuseColor.rgb*=mix(1.,smoothstep(.10,.50,vAux.y),step(ax,.030)*step(abs(vR.y-1.624),.022)); /* 입안은 어둡다 */ }`,
    rough: `roughnessFactor=texture2D(tSN,vMapUv).b*.92;`,
    normal: `{ vec2 k=texture2D(tSN,vMapUv).xy*2.-1.; vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vMapUv),s1=dFdy(vMapUv); vec3 r1=cross(q1,normal),r0=cross(normal,q0); vec3 T=r1*s0.x+r0*s1.x,B=r1*s0.y+r0*s1.y; float d=max(dot(T,T),dot(B,B)); if(d>0.) normal=normalize(normal+(T*k.x+B*k.y)*inversesqrt(d)*.5); }`,
    post: `{ vec3 up=normalize((viewMatrix*vec4(.2,.9,.3,0.)).xyz); float nl=dot(normal,up); outgoingLight+=diffuseColor.rgb*vec3(.20,.045,.022)*exp(-nl*nl*12.)*vAux.y; } outgoingLight+=diffuseColor.rgb*vec3(.10,.028,.014)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);` + RIMC('.10'),
  });
}
function eyeM(c, s = 1, iris = IRIS[0], kid = 0) {
  const m = new THREE.MeshStandardMaterial({ roughness: .1 }); return patch(m, {
    key: 'eye', mask: 0, uni: { uC: { value: new V3(...c) }, uS: { value: s }, uI: { value: new V3(...iris) }, uK: { value: kid } }, vpars: `varying vec3 vR;`, vmain: `vR=position;`, fpars: `varying vec3 vR; uniform vec3 uC,uI; uniform float uS,uK;`,
    color: `vec2 eO=vec2(abs(vR.x)-uC.x-.0002,vR.y-uC.y-.0002)/uS; float eR=length(eO),eI=smoothstep(.0067,.0060,eR)*step(uC.z,vR.z);
      { float a=atan(eO.y,eO.x),fb=.5+.5*sin(a*37.+sin(a*11.)*2.+eR*900.); float x=abs(eO.x); vec3 w=mix(vec3(.46,.41,.38),vec3(.36,.17,.13),smoothstep(.0065,.0145,x)*.7); w*=1.-.45*smoothstep(.006,.015,x);
        vec3 ic=mix(vec3(.030,.013,.006),vec3(.125,.058,.024),fb*.6+.4*smoothstep(.004,-.005,eO.y))*(1.-.8*smoothstep(.0048,.0064,eR)); ic*=uI*smoothstep(.0021,.0027,eR); diffuseColor.rgb=mix(w,ic,eI)*mix(.24,1.,smoothstep(.0052,-.0005,eO.y)); diffuseColor.rgb=mix(diffuseColor.rgb*(1.+.35*uK),vec3(1.6),uK*max(smoothstep(.0017,.0011,length(vec2(vR.x,vR.y-uC.y)/uS-vec2(sign(vR.x)*uC.x/uS+.0020,.0022))),.6*smoothstep(.0009,.0005,length(vec2(vR.x,vR.y-uC.y)/uS-vec2(sign(vR.x)*uC.x/uS-.0022,-.0022))))); /* 아이 눈의 반짝임 */ }`,
    normal: `normal=normalize(normal+normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)*eO.y*eI*40.);`, rough: `roughnessFactor=mix(.22,.05,eI);`
  });
}
/** 앞머리 껍질을 모양대로 오린다. uS 모양(face.js 의 BANG 차례) */
const bangM = (c, k) => patch(new THREE.MeshStandardMaterial({ roughness: .5, side: THREE.DoubleSide }), {
  key: 'bang', mask: 0, ...REST2, uni: { uHr: { value: new THREE.Color(c) }, uS: { value: k } }, fpars: FP + `uniform vec3 uHr; uniform float uS;`,
  color: `{ float x=vR.x,ax=abs(x),lean=uS<1.5?0.:uS<2.5?(x+.045)*-.5:uS<3.5?-x*.6:x*.25; float a=x+(vR.y-1.74)*lean*8.; float f=vn(vec2(a*900.,vR.y*30.))*.6+vn(vec2(a*2200.,vR.y*50.))*.4,cl=vn(vec2(a*(uS>3.5?150.:260.),3.)); float e;
    if(uS<1.5) e=1.7225+.0035*cl; else if(uS<2.5) e=1.7215+.42*max(0.,x+.030)*step(-.030,x)+1.0*max(0.,-x-.030)*.3+.004*cl; else if(uS<3.5) e=1.757-.75*ax+.003*cl; else e=1.731+.017*cl;
    // 끝은 가닥마다 길이를 달리해 뾰족하게 가늘어진다: 굵은 다발(4mm) 안에 가는 가닥(1mm)
    float st=vn(vec2(a*1100.,5.)),tip=(st-.5)*.011+(vn(vec2(a*2600.,9.))-.5)*.004,wd=abs(fract(a*620.+.6*cl)-.5)*2.;
    float lo=(uS>3.5?1.702:1.670)+.007*cl,in0=.0665+max(0.,1.735-vR.y)*.10+.0030*(vn(vec2(vR.y*190.,2.))-.5); /* 귀 앞으로 내려온 머리는 아래로 갈수록 가늘다 */ float k=(vR.y-(ax<in0?e+tip:lo+tip*.7)); if(k<0.||(wd>1.25*smoothstep(-.001,.0065,k)+.1&&k<.0065)) discard; e=ax<in0?e:lo; diffuseColor.rgb=uHr*(.55+1.0*f)*mix(.62,1.,smoothstep(0.,.02,vR.y-e)); }` });
const browM = () => patch(new THREE.MeshStandardMaterial({ color: 0x140d0a, roughness: .6, side: THREE.DoubleSide }), { key: 'brow', mask: 0 });
const teethM = () => patch(new THREE.MeshStandardMaterial({ color: 0xf2dcb8, roughness: .5, envMapIntensity: .45, side: THREE.DoubleSide }), { key: 'teeth', mask: 0, vpars: 'varying vec3 vR;', vmain: 'vR=position;', fpars: 'varying vec3 vR;', color: `diffuseColor.rgb*=mix(1.,.35,smoothstep(.010,.024,abs(vR.x)));` }); // 입안 쪽은 어둡다
const frameM = () => patch(new THREE.MeshStandardMaterial({ color: 0x08090b, roughness: .35 }), { key: 'frame', mask: 0 });
const lensM = c => patch(new THREE.MeshPhysicalMaterial({ color: c, roughness: .06, metalness: .9, envMapIntensity: 1.6 }), { key: 'lens', mask: 0, vpars: 'varying vec3 vR;', vmain: 'vR=position;', fpars: 'varying vec3 vR;', color: `diffuseColor.rgb*=mix(vec3(.35,.5,1.),vec3(1.4,.7,.35),smoothstep(-.06,.07,vR.x+(vR.y-1.69)*1.2));` });

/** 얼굴 변형: 같은 메시에 차이값을 더한 복사본 */
function faced(geo, name, k) {
  const FACE = geo.$f ??= {}, key = name + k; if (FACE[key]) return FACE[key]; const g = geo[name]; if (k < 0) return FACE[key] = smile(g, g, name); const o = new THREE.BufferGeometry(); for (const a in g.attributes) if (!/^m\d/.test(a)) o.setAttribute(a, g.attributes[a]); o.setIndex(g.index); o.userData = g.userData;
  const p = g.attributes.position.array.slice(), d = g.attributes['m' + k].array; for (let i = 0; i < p.length; i++) p[i] += d[i] / 32767 * .03; o.setAttribute('position', new THREE.BufferAttribute(p, 3)); return FACE[key] = smile(o, g, name);
}

// ---------------------------------------------------------------- 자세
// 0 hx 1 hy 2 hz | 3 앞숙임 4 옆기울기 5 비틀기 | 6 척추 숙임 7 척추 비틀기 8 고개 들기 9 고개 돌리기
// 10-15 왼발 x,높이,z,발끝 방향,발목 앞뒤,날 기울기 | 16-21 오른발 | 22-24 왼손(어깨 기준) 25-27 오른손 | 28 왼손 짚기 | 29 척추 옆굽힘
const NP = 30, mk = (...a) => Float32Array.from(a);
const STAND = mk(0, .985, 0, .02, 0, 0, .02, 0, 0, 0, .11, 0, .02, .16, 0, 0, -.11, 0, -.03, -.16, 0, 0, .10, -.50, .05, -.10, -.50, .05, 0, 0);
const SET = mk(.02, .80, -.02, .50, 0, .10, .16, .08, .95, -.05, .16, 0, .36, -.18, 0, 0, -.14, 0, -.30, -.95, 0, 0, .10, -.30, .30, -.20, -.36, -.22, 0, 0);
const TIRED = mk(0, .80, -.10, .78, 0, 0, .20, 0, .40, 0, .17, 0, .06, .12, 0, 0, -.15, 0, -.06, -.12, 0, 0, .01, -.36, .0, -.01, -.36, -.01, 0, 0);
const WIN = mk(0, .93, 0, -.04, 0, 0, -.06, 0, -.10, 0, .15, 0, .10, .10, 0, 0, -.13, 0, -.12, -.10, 0, 0, .24, .42, .10, -.27, .39, .07, 0, 0);
const LUNGE = mk(-.03, .60, -.10, .28, 0, 0, .12, 0, .55, 0, .06, .02, .82, 0, -.02, 0, -.10, .0, -.62, -.35, .3, 0, .30, -.12, -.35, -.34, -.16, -.30, 0, 0);
const PUSHER = mk(0, .66, -.06, .62, 0, 0, .10, 0, .80, 0, .15, 0, .22, .14, 0, 0, -.16, 0, -.32, -.3, 0, 0, .02, -.06, .52, -.02, -.06, .52, 0, 0);
const SITTER = mk(0, .52, .02, .78, 0, 0, .10, 0, 1.0, 0, .13, 0, .12, .05, 0, 0, -.13, 0, .02, -.05, 0, 0, .06, -.32, .24, -.06, -.32, .24, 0, 0);
const FALLP = mk(0, .32, 0, .35, 0, 0, .15, .2, .3, .4, -.52, .09, .26, .3, .5, .2, -.40, .26, -.08, -.2, .6, .3, .34, .24, .18, -.30, -.05, .32, 0, .1);
/** 손: 자세마다 손바닥이 볼 쪽(x 는 몸 안쪽이 +), 세기, 손목 굽힘(+ 손바닥 쪽). 적지 않은 자세는 팔을 따라 편하게 둔다 */
const PALM = { rest: [[.2, 1, -.3], .75, .15], push: [[0, -1, .1], 1, -1.05], tired: [[.2, -.6, -.75], .8, -.45], win: [[.3, 0, .95], .9, -.4], fall: [[.1, -1, 0], .6, -.5], sit: [[.3, -.7, -.6], .6, -.2] };
/** 활주. u 는 0~1 한 주기(왼발·오른발 한 번씩), pw 힘, k 코너 정도. 발은 [얼음 위 옆자리, 높이, 앞뒤, 벌림, 발끝 내림, 옆기울기] */
// 직선 활주 한 주기(16칸). 0 = 발을 딛는 순간. 0.78 까지 얼음에 붙어 있고 0.56 에 반대발이 먼저 내려와 두 발이 겹친다. 실측: 28.4~31.6초, 0.1초 간격
const ST = {
  x: [-.11, -.04, .01, .04, .08, .14, .20, .25, .31, .46, .65, .85, 1, .80, .36, -.01], // 골반에서 바깥으로 (끝까지 민 폭 = 1)
  z: [.06, .06, .06, .05, .05, .04, .03, .02, .01, -.02, -.06, -.10, -.14, -.25, -.31, -.14], h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .40, 1, .55], p: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .46, 1, .62],
};
// 코너 한 주기(20칸). 0 = 왼발을 딛는 순간. 선수 두 명의 슬로모션(뒤·앞·옆)에서 순서와 폭을 쟀다:
// 오른발은 .37 까지 바깥으로 끝까지 밀고 재빨리 왼발 앞을 넘어 .60 에 딛는다. 왼발은 몸 밑을 지나 .75 까지 밀고 날을 세워 뒤로 돌아온다
const CL = {
  x: [.17, .18, .18, .17, .16, .15, .13, .11, .08, .04, -.02, -.09, -.17, -.26, -.33, -.37, -.33, -.18, 0, .12], z: [.10, .10, .09, .08, .07, .06, .05, .03, .01, -.02, -.05, -.09, -.13, -.17, -.21, -.25, -.34, -.36, -.25, -.04],
  h: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .55, 1, .75, .3], p: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .65, 1, .7, .25], y: [1, .9, .7, .5, .4, .3, .2, .1, 0, -.2, -.4, -.6, -.8, -.9, -1, -1, -.7, -.2, .4, .8],
}, CR = {
  x: [-.06, -.10, -.16, -.23, -.31, -.39, -.46, -.495, -.46, -.32, -.12, .06, .15, .16, .13, .10, .07, .04, .01, -.03], z: [.03, .02, .01, -.01, -.03, -.05, -.07, -.09, -.11, 0, .17, .24, .21, .18, .15, .12, .10, .08, .06, .04],
  h: [0, 0, 0, 0, 0, 0, 0, 0, .22, .75, 1, .62, 0, 0, 0, 0, 0, 0, 0, 0], p: [0, 0, 0, 0, 0, 0, 0, 0, .2, .7, 1, .5, 0, 0, 0, 0, 0, 0, 0, 0], y: [-.2, -.4, -.6, -.7, -.8, -.9, -1, -1, -1, -.6, .2, .8, 1, .9, .7, .6, .4, .3, .1, 0],
};
const tab = (a, u) => { const n = a.length, q = u * n, i = Math.floor(q), t = q - i, p = j => a[(i + j + n) % n], [A, B, C, D] = [p(-1), p(0), p(1), p(2)]; return B + .5 * t * (C - A + t * (2 * A - 5 * B + 4 * C - D + t * (3 * (B - C) + D - A))); };
function skate(u, pw, k, o) {
  const st = 1 - k, A = .45 + .55 * pw, hx = Math.cos((u - .42) * 2 * Math.PI) * .10 * A;
  const W = 2 * Math.PI;
  const leg = (side, u) => { // 직선: 실제 선수를 뒤에서 찍은 영상에서 잰 표(ST). 골반 기준이라, 발은 골반의 좌우 이동(hx)을 함께 탄다
    const Tc = .78 - .09 * pw; u = u < Tc ? u * .78 / Tc : .78 + (u - Tc) * .22 / (1 - Tc); // 빠를수록 발을 드는 몫이 는다
    const far = .34 + .33 * pw, x = tab(ST.x, u) * far, h = u < .765 ? 0 : Math.max(0, tab(ST.h, u)) * (.10 + .11 * pw), z = tab(ST.z, u), g = clamp(tab(ST.x, u)), pt = u < .765 ? 0 : Math.max(0, tab(ST.p, u)) * (.62 + .10 * pw);
    return [x * side + hx, h, z < 0 ? z * (.75 + .45 * pw) : z, (.02 + (.26 + .14 * pw) * g) * side, pt, -g * .42 * side];
  }, cor = (T, u, f) => { // 코너: 표 그대로. 바깥으로 민 폭과 발 높이만 힘에 따라 준다
    const x = tab(T.x, u), h = Math.max(0, tab(T.h, u)), a = h > .02 ? h : 0; return [x < 0 ? x * (.72 + .28 * pw) : x, a * f[0] * (.75 + .25 * pw), tab(T.z, u), tab(T.y, u) * .11, Math.max(0, tab(T.p, u)) * f[1], tab(T.y, u) * -.13];
  };
  const uR = (u + .5) % 1, a = leg(1, u), b = leg(-1, uR), c = cor(CL, u, [.19, .70]), d = cor(CR, u, [.13, .30]); for (let i = 0; i < 6; i++) { o[10 + i] = lerp(a[i], c[i], k); o[16 + i] = lerp(b[i], d[i], k); }
  // 몸은 미끄러지는 발 쪽으로 천천히 실려 가고(왼쪽 끝 u≈.42), 발을 딛은 직후(u≈.14) 가장 낮다. cs·sn 은 코너용: 넘어 딛는 오른쪽 골반이 앞으로 나가고(u≈.62), 오른발로 밀 때 골반이 안쪽으로 실린다(u≈.32)
  const cl = Math.cos((u - .32) * W), sl = Math.sin(u * W), cs = Math.cos((u - .62) * W), sn = Math.sin((u - .07) * W), low = lerp(Math.cos((u - .39) * 2 * W), Math.cos((u - .33) * 2 * W), k);
  o[0] = hx * st + sn * .04 * k; o[1] = .610 + .020 * low * A - .022 * pw + .012 * k; o[2] = -.10; o[3] = .84 + .022 * low * pw; o[4] = -cl * .075 * A * st - sn * .03 * k; o[5] = -sl * .10 * A * st + .10 * k + cs * .05 * k; o[6] = .155 - .012 * pw - .010 * low * pw; o[7] = sl * .22 * A * st - .12 * k - cs * .08 * k * pw; o[8] = 1.12; o[9] = .20 * k; o[29] = cl * .022 * A * st + .10 * k;
  // 팔: 미는 다리 쪽 팔이 앞으로 온다. 뒤로 가는 팔은 옆으로 크게 벌어져 어깨 높이까지 오른다(실측 0.31 m). 힘을 빼면 허리 뒤에 얹는다
  const rest = 1 - sstep(.18, .55, pw), arm = (side, s, i, am) => { const f = s * .5 + .5, th = lerp(lerp(lerp(-1.42, -1.32, k) * am, .72 * am + .1, f), side > 0 ? -1.37 : -1.47, rest), r = lerp(lerp(lerp(.41, .50, k), .385, sstep(.2, 1, f)), .30, rest); o[i] = side * lerp(lerp(lerp(.31, .13, k), .0, sstep(0, .8, f)), -.10, rest); o[i + 1] = -Math.cos(th) * r; o[i + 2] = Math.sin(th) * r; };
  const sR = Math.cos((u - lerp(.23, .38, k)) * W), am = lerp(.78 + .22 * pw, .62 + .38 * pw, k); arm(1, -sR, 22, am); arm(-1, sR, 25, am); o[28] = sstep(.55, .9, k); return rest;
}
const mix = (o, b, t) => { if (t > .001) for (let i = 0; i < NP; i++) o[i] += (b[i] - o[i]) * t; };

const _q = new Q4(), _r = new Q4(), _p = v3(), _t = v3(), _u = v3(), _w = v3(), KN = v3(0, 0, 1), EL = v3(0, 0, -1), up = v3(0, 1, 0);
const q0 = g => Math.min(1, Math.abs(g));
export class Skater {
  /** boy: 어린 남자가 쓰는 모형(여자 쪽이 살이 부드럽고 뼈가 작아 아이 얼굴에 맞는다) */
  static load(asset, boy) { Skater.A = asset; Skater.boy = boy; Skater.init(asset.meta); }
  /** look: {face, tone, hair, beard, lens, a,b,c,h,v, code,num}. 자세한 판(hi)과 가벼운 판(lo)을 함께 만들고 detail() 로 고른다 */
  constructor(look) {
    const boy = look.kid > .5 && Skater.boy, { geo, meta, tex } = this.A = boy || Skater.A; this.boy = Skater.boy ? { boy: 1 } : null; this.look = look; this.rig = new Rig(meta, look.size || 1); this.rig.build(look.build || 1); this.g = new THREE.Group(); this.glow = { value: 0 }; const f = look.face ?? -1; const I = new M4(); this.meshes = []; this.hi = []; this.lo = [];
    const mk = (g, m, to) => { const s = new THREE.SkinnedMesh(g, m); s.bind(this.rig.sk, I); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; this.g.add(s); this.meshes.push(s); to?.push(s); return s; };
    const lod = g => { if (g.userData.lodG) return g.userData.lodG; const c = new THREE.BufferGeometry(); for (const a in g.attributes) if (!/^m\d/.test(a)) c.setAttribute(a, g.attributes[a]); c.setIndex(g.userData.lod); return g.userData.lodG = c; };
    const two = (g, m) => [mk(g, m, this.hi), mk(lod(g), m, this.lo)], K = this.kid = look.kid || 0, F = look.mk, S = n => K || F ? sculpt(geo, n, F ? F.base : f, { ...(F || plain()), ...this.boy }, K, meta.eyeC) : faced(geo, n, f), E = K || F ? eyeOf(F || plain(), K, meta.eyeC) : { c: meta.eyeC, s: 1 }; this.lod = lod;
    two(K ? sculpt(geo, 'gear', -1, this.boy, K) : geo.gear, gearM({ ...look, ...(F && { hair: HAIR[F.hair] }), glow: this.glow })); this.skin = two(S('skin'), skinM(skinOf(tex, K), tex.skinN, F ? TONE[F.tone] : look.tone || [1, 1, 1], F ? HAIR[F.hair] : look.hair || HAIR[0], F ? F.frk : 0, marks(F, K, look)));
    this.eyes = mk(S('eyes'), eyeM(E.c, E.s, F ? IRIS[F.iris] : IRIS[0], K), this.hi); this.brow = mk(S('brow'), browM(), this.hi); if (F) { this.bang = mk(fringe(this.skin[0].geometry), bangM(HAIR[F.hair], F.bang), this.hi); this.bang.castShadow = false; this.banged = F.bang > 0; } this.teeth = mk(S('teeth'), teethM(), this.hi); this.joy = 0; this.eyes.castShadow = this.brow.castShadow = this.teeth.castShadow = false; if (look.lens) { mk(geo.lens, lensM(look.lens)); mk(geo.frame, frameM(), this.hi); } this.rig.head(1 + .27 * K); this.detail(true);
    this.fade = { value: 1 }; for (const m of new Set(this.meshes.map(x => x.material))) { const o = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { o?.call(m, s, r); s.uniforms.uFade = this.fade; s.fragmentShader = s.fragmentShader.replace(/void main\(\)\s*\{/, 'uniform float uFade;\nvoid main() { if(uFade<.99 && fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=uFade) discard;'); }; } // 카메라 코앞이면 성기게 지운다
    this.pose = new Float32Array(NP); this.tmp = new Float32Array(NP); this.pose.set(STAND); this.u = Math.random(); this.vel = {}; this.style = { am: .92 + Math.random() * .16, f: .95 + Math.random() * .1, p: Math.random() * 9 }; this.twist = [0, 0]; this.bend = [0, 0]; this.two = 0; this.w = { set: 0, stand: 1, lunge: 0, fall: 0, win: 0, tired: 0, push: 0, sit: 0 }; this.lean = 0; this.k = 0; this.pw = 0; this.pos = v3(); this.yaw = 0; this.headYaw = 0; this.guard = 0; this.plant = 0; this.guardS = 1; this.roll = 0; this.feet = [{ p: v3(), on: false, f: 0 }, { p: v3(), on: false, f: 0 }]; this.blink = 1; this.root = new Q4(); this.headP = v3(); this.headQ = new Q4(); this.stroke = 0;
  }
  /** s: {x,z,yaw,lean(rad, + 왼쪽),k,pw,v, mode:{set,stand,lunge,...}(목표 가중치), look(고개 돌림), guard(-1~1)} */
  update(s, dt) {
    const w = this.w, m = s.mode || {}, V = this.vel, sp = (o, k, to, om) => { const x = o[k] - to, v = V[k] || 0, t = (v + om * x) * dt, e = Math.exp(-om * dt); V[k] = (v - om * t) * e; o[k] = to + (x + t) * e; }; // 임계 감쇠 스프링: 출발과 멈춤이 모두 부드럽다
    for (const k in w) sp(w, k, m[k] || 0, k === 'lunge' || k === 'fall' ? 20 : k === 'set' ? 10 : k === 'win' ? 7 : 11);
    sp(this, 'lean', s.lean || 0, 16); sp(this, 'k', s.k || 0, 12); sp(this, 'pw', s.pw || 0, 7); sp(this, 'headYaw', s.look || 0, 11); sp(this, 'joy', s.joy || 0, 7); this.skin[0].morphTargetInfluences[0] = this.brow.morphTargetInfluences[0] = clamp(this.joy) * (.94 + .06 * Math.sin(U.uTime.value * 5)); this.teeth.visible = this.eyes.visible && this.joy > .03; sp(this, 'guard', s.guard || 0, 17);
    const u0 = this.u, S = this.style, T = U.uTime.value + S.p, pw = clamp(this.pw), k = clamp(this.k), g = this.guard; const du = S.f * clamp(.32 + (s.v || 0) * .012 + pw * (.62 + (s.start || 0) * 1.1), .2, 2.1); this.u = (this.u + dt * du) % 1; this.stroke = Math.floor(u0 * 2) !== Math.floor(this.u * 2) ? 1 : 0;
    const P = this.pose, act = Math.max(0, 1 - w.stand - w.set - w.win - w.fall - w.tired - w.push - w.lunge - w.sit); this.rest = skate(this.u, pw * S.am, k, P) * act; mix(P, STAND, w.stand); mix(P, SET, w.set); mix(P, TIRED, w.tired); mix(P, SITTER, w.sit); mix(P, PUSHER, w.push); mix(P, LUNGE, w.lunge); mix(P, WIN, w.win); mix(P, FALLP, w.fall);
    // 똑같이 되풀이되지 않게 숨과 잔흔들림을 얹는다
    const n1 = Math.sin(T * 1.7) + Math.sin(T * 2.9 + 1) * .5, n2 = Math.sin(T * 2.3 + 2) + Math.sin(T * 3.7) * .5; P[1] += n1 * .003; P[6] += n1 * .008 + w.tired * Math.sin(T * 5.5) * .014; P[29] += n2 * .006; P[7] += n2 * .02 * act; P[22] += n2 * .010; P[24] += n1 * .012; P[25] -= n1 * .010; P[27] += n2 * .012;
    if (w.win > .01) { const b = 4 * w.win * (1 - w.win); for (const i of [22, 25]) { P[i + 1] -= b * .6 * (1 - w.win); P[i + 2] += b * .3; } /* 손은 아래와 앞을 돌아 올라간다 */ P[23] += Math.sin(T * 7) * .035 * w.win; P[26] += Math.sin(T * 7 + .7) * .035 * w.win; } if (w.fall > .01) { const e = w.fall * Math.min(1, (s.v || 0) / 6); P[10] += Math.sin(T * 9) * .07 * e; P[12] += Math.sin(T * 7) * .10 * e; P[18] += Math.sin(T * 8 + 1) * .12 * e; P[17] += (Math.sin(T * 10) * .5 + .5) * .08 * e; P[23] += Math.sin(T * 9 + 2) * .10 * e; P[27] += Math.sin(T * 8) * .10 * e; }
    if (Math.abs(g) > .005) { const q = Math.min(1, Math.abs(g)), A = g > 0, i = A ? 22 : 25; P[0] += g * .10; P[4] -= g * .16; P[7] += g * .25; P[1] -= .02 * q; P[i] = lerp(P[i], A ? .42 : -.42, q); P[i + 1] = lerp(P[i + 1], -.12, q); P[i + 2] = lerp(P[i + 2], -.02, q); if (A) P[28] *= 1 - q; }
    sp(this, 'two', (s.two || 0) * k * act * (1 - q0(g)), 7); if (this.two > .002) { const t = this.two; P[1] -= .055 * t; P[3] += .13 * t; P[5] += .10 * t; P[7] += .34 * t; P[8] += .1 * t; }
    sp(this, 'plant', P[28] * sstep(.42, .7, this.lean) * (1 - w.fall), 11); this.pos.set(s.x, s.y || 0, s.z); this.yaw = s.yaw; this.solve(P, clamp(w.fall), s, dt);
  }
  solve(P, fall, s, dt) {
    const R = this.rig, I = R.i, root = this.root, sg = R.s, W = this.w; const l0 = Math.abs(this.lean), lean = Math.sign(this.lean) * (l0 > .62 ? .62 + (l0 - .62) * .62 : l0) * (1 - fall) + fall * 1.15 /* 다리는 눕히되 등은 덜 눕는다 */, yaw = this.yaw + (s.spin || 0);
    euler(yaw, 0, -lean, root); const c = Math.cos(lean), sn = Math.sin(lean), inv = _iv.copy(root).invert(); const L = (x, y, z, o) => o.set(x * sg, y * sg, z * sg).applyQuaternion(root).add(this.pos);
    // 골반과 등
    L(P[0], P[1], P[2], R.pos[I.hips]); euler(P[5], P[3], P[4], _q); R.q[I.hips].copy(root).multiply(_q);
    for (const b of ['spine1', 'spine2', 'chest']) { R.follow(I[b]); euler(P[7] / 3, P[6], P[29], _q); R.q[I[b]].copy(R.q[R.par[I[b]]]).multiply(_q); }
    // 고개: 몸이 누워도 시선은 앞을 본다 (기울기의 일부를 되돌린다)
    euler(yaw + P[9] * (1 - fall) + this.headYaw, 0, -lean * .62, _r); R.follow(I.neck); const chest = R.q[I.chest]; _q.copy(_r).multiply(euler(0, .30, 0, _w4)); R.q[I.neck].copy(chest).slerp(_q, lerp(.5, .2, fall)); R.follow(I.head); _q.copy(_r).multiply(euler(0, (s.nod || 0) + .06, 0, _w4)); R.q[I.head].copy(chest).slerp(_q, lerp(.94, .4, fall));
    this.headP.copy(R.pos[I.head]); this.headQ.copy(R.q[I.head]); if (I.pony1 !== undefined) this.hair(dt);
    // 다리: 발은 얼음 위의 자리(옆, 높이)로 정하고 기운 몸의 좌표로 옮긴다. 그래서 아무리 누워도 딛는 발은 얼음에 닿는다
    for (let k = 0; k < 2; k++) {
      const S = k ? '.R' : '.L', o = 10 + k * 6, sd = k ? -1 : 1, x = P[o], h = Math.max(0, P[o + 1]), z = P[o + 2]; const th = I['thigh' + S], sh = I['shin' + S], ft = I['foot' + S], to = I['toe' + S]; R.follow(th);
      const fq = R.q[ft]; euler(P[o + 3], P[o + 4], P[o + 5] * (1 - fall * .5), _q); fq.copy(root).multiply(_q); const F = this.feet[k]; L(x * c - h * sn, x * sn + h * c, z, F.p); F.on = h < .012 && fall < .3; F.side = x; F.q = fq;
      _t.copy(F.p).addScaledVector(_u.set(0, 1, 0).applyQuaternion(fq), .132 * sg); _u.subVectors(_t, R.pos[th]).normalize().applyQuaternion(inv); carry(DOWN, _w.set(sd * .24, 0, 1), _u, _p).applyQuaternion(root);
      const q = _w5.copy(fq); R.ik(th, sh, ft, _t, _p, KN); fq.copy(q).multiply(k ? RF1 : RF0); R.follow(to); R.q[to].copy(fq);
    }
    // 팔: 어깨뼈가 손 쪽으로 조금 따라가고, 팔꿈치 방향은 비틀림 없이 옮기고, 손목은 따로 돌린다
    const mr = this.palm ??= { n: v3(...R.meta.nL) };
    for (let k = 0; k < 2; k++) {
      const S = k ? '.R' : '.L', sd = k ? -1 : 1, cl = I['clav' + S], ua = I['uarm' + S], fa = I['farm' + S], tw = I['ftw' + S], ha = I['hand' + S], o = 22 + k * 3; R.follow(cl); R.q[cl].copy(chest); R.follow(ua);
      _t.set(P[o], P[o + 1], P[o + 2]).multiplyScalar(sg).applyQuaternion(root).add(R.pos[ua]); let gp = 0;
      { gp = clamp(k ? Math.min(this.plant, this.two) : this.plant); if (gp > .002) { // 왼손 끝으로 얼음을 짚는다. 장기가 있으면 오른손도 앞을 짚는다
        _u.set(0, 0, 1).applyQuaternion(root); _u.y = 0; _w.set(1, 0, 0).applyAxisAngle(up, this.yaw); const g = _w2.copy(R.pos[ua]).addScaledVector(_u, (k ? .24 : .10) + Math.sin(this.u * 6.283 + k * 2) * .03); g.y = .165 * sg; const dy = R.pos[ua].y - g.y; g.addScaledVector(_w, Math.sqrt(Math.max(.012, .185 - dy * dy))); const la = _t.distanceTo(R.pos[ua]), lb = g.distanceTo(R.pos[ua]); _t.lerp(g, gp).sub(R.pos[ua]).setLength(lerp(la, lb, gp)).add(R.pos[ua]); } }
      _u.subVectors(_t, R.pos[ua]).normalize(); _w.copy(_u).applyQuaternion(_q.copy(chest).invert()); euler(-sd * .26 * clamp(_w.z, -.6, 1), 0, sd * .42 * sstep(-.3, 1, _w.y), _q); R.q[cl].multiply(_q); R.follow(ua);
      const rest = this.rest * (1 - gp); _u.subVectors(_t, R.pos[ua]).normalize().applyQuaternion(inv); const od = AD[k]; carry(od, _w.set(sd * lerp(.55, 1.5, rest), 0, -.84), _u, _p); if (W.win > .01) _p.lerp(_w.set(sd, .1, .25), clamp(W.win)); _p.applyQuaternion(root); R.ik(ua, fa, ha, _t, _p, EL);
      // 손목: 팔뚝 축으로 돌림(안팎 80도까지)과 굽힘. 도는 데 시간이 걸리니 뒤집히지 않는다
      const ax = _u.subVectors(R.pos[ha], R.pos[fa]).normalize(), pn = _w.set(mr.n.x * sd, mr.n.y, mr.n.z).applyQuaternion(R.q[fa]); pn.addScaledVector(ax, -pn.dot(ax)).normalize(); _w2.set(0, 0, 0); let sum = 0, bd = gp * -.35;
      for (const n in PALM) { const [d, f, e] = PALM[n], g = (n === 'rest' ? rest : W[n]) * f; if (g < .004) continue; _p.set(-sd * d[0], d[1], d[2]).applyQuaternion(root); _w2.addScaledVector(_p, g); sum += g; bd += g / f * e; }
      let an = 0; if (sum > .004) { _w2.addScaledVector(ax, -_w2.dot(ax)); if (_w2.lengthSq() > 1e-4) { an = Math.atan2(_p.crossVectors(pn, _w2).dot(ax), pn.dot(_w2)); if (Math.abs(an) > 2.4 && an * this.twist[k] < 0) an = -an; an = clamp(an, -1.4, 1.4) * Math.min(1, sum); } }
      const e = 1 - Math.exp(-13 * dt); this.twist[k] += (an - this.twist[k]) * e; this.bend[k] += (bd - this.bend[k]) * e; _q.setFromAxisAngle(ax, this.twist[k] * .5); R.follow(tw); R.q[tw].copy(R.q[fa]).premultiply(_q); _q.setFromAxisAngle(ax, this.twist[k]); pn.applyQuaternion(_q); R.q[ha].copy(R.q[fa]).premultiply(_q).premultiply(_r.setFromAxisAngle(_p.crossVectors(ax, pn).normalize(), this.bend[k]));
    }
    R.flush();
  }
  /** 묶은 머리: 중력, 맞바람, 머리의 가속에 끌리는 세 마디. 등 속으로는 들어가지 않는다 */
  hair(dt) {
    const R = this.rig, I = R.i, h = this.tail ??= { p: this.headP.clone(), v: v3(), a: v3(), d: [], w: [], r: [] }, hq = this.headQ; if (dt > 1e-4) { _u.subVectors(this.headP, h.p).divideScalar(dt); if (_u.lengthSq() > 900) _u.copy(h.v); _w.subVectors(_u, h.v).divideScalar(dt).clampLength(0, 30); h.a.lerp(_w, 1 - Math.exp(-14 * dt)); h.v.copy(_u); } h.p.copy(this.headP);
    const bk = _w2.set(0, 0, -1).applyQuaternion(R.q[I.chest]);
    for (let j = 0; j < 3; j++) {
      const b = I['pony' + (j + 1)]; R.follow(b); const D = h.r[j] ??= [v3(0, -.063, -.030), v3(0, -.090, -.020), v3(0, -.090, -.004)][j].normalize(); _p.copy(D).applyQuaternion(hq); const d = h.d[j] ??= _p.clone(), w = h.w[j] ??= v3();
      _t.copy(_p).multiplyScalar([1.1, .35, .12][j]).addScaledVector(up, -.75).addScaledVector(h.v, -.075).addScaledVector(h.a, -.045).normalize(); const n = Math.max(1, Math.ceil(dt * 90)), q = dt / n; for (let i = 0; i < n; i++) { w.addScaledVector(_u.subVectors(_t, d), [150, 95, 70][j] * q).multiplyScalar(Math.exp(-[11, 7, 5.5][j] * q)); d.addScaledVector(w, q); }
      const c = [.30, .16, .06][j] - d.dot(bk); if (c > 0) { d.addScaledVector(bk, c); const x = w.dot(bk); if (x < 0) w.addScaledVector(bk, -x); } d.normalize(); R.q[b].setFromUnitVectors(_p, d).multiply(hq);
    }
  }
  /** 얼굴만 바꾼다 (얼굴 만들기 화면) */
  reface(F) {
    const { geo, meta, tex } = this.A, K = this.kid, G = n => sculpt(geo, n, F.base, { ...F, ...this.boy }, K, meta.eyeC), E = eyeOf(F, K, meta.eyeC), s = G('skin'), u = m => m.userData.u; this.skin[0].geometry = s; this.skin[1].geometry = this.lod(s); this.eyes.geometry = G('eyes'); this.brow.geometry = G('brow'); this.teeth.geometry = G('teeth');
    const m = this.skin[0].material; m.map = skinOf(tex, K); u(m).uHr.value.set(HAIR[F.hair]); u(m).uMk.value.set(...marks(F, K)); u(m).uTone.value.setRGB(...TONE[F.tone]); u(this.eyes.material).uC.value.set(...E.c); u(this.eyes.material).uS.value = E.s; u(this.eyes.material).uI.value.set(...IRIS[F.iris]); u(m).uFrk.value = F.frk; this.bang.geometry = fringe(s); this.banged = F.bang > 0; u(this.bang.material).uHr.value.set(HAIR[F.hair]); u(this.bang.material).uS.value = F.bang; this.detail(this.eyes.visible); u(this.meshes[0].material).uHr.value.set(HAIR[F.hair]);
  }
  detail(on) { for (const m of this.hi) m.visible = on && (m !== this.bang || this.banged) && (m !== this.teeth || this.joy > .03); for (const m of this.lo) m.visible = !on; }
  shadow(on) { if (this.sh !== on) { this.sh = on; for (const m of [...this.lo, this.hi[0], this.hi[1]]) m.castShadow = on; } }
  addTo(sc) { sc.add(this.g); return this; }
  dispose() { this.g.removeFromParent(); this.rig.sk.dispose(); for (const m of this.meshes) { m.material.dispose(); } }
}
const _w4 = new Q4(), _w5 = new Q4(), _iv = new Q4(), DOWN = v3(0, -1, 0), AD = [v3(.12, -.98, -.15).normalize(), v3(-.12, -.98, -.15).normalize()], _w2 = v3(), RF0 = new Q4(), RF1 = new Q4();
/** 쉬는 자세의 발끝 벌어짐을 없앤다 (메시의 발이 조금 바깥을 본다) */
Skater.init = meta => { for (const [S, q] of [['.L', RF0], ['.R', RF1]]) { const a = meta.joints['foot' + S], b = meta.joints['toe' + S]; q.setFromAxisAngle(up, -Math.atan2(b[0] - a[0], b[2] - a[2])); } };
