/* RIO DE FOGO - GAME — protótipo */
(function(){
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function load(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}

/* ================= RIO (função do traçado) ================= */
const PONTE_CADA=700;
function cx(z){return 40*Math.sin(z*0.0038)+15*Math.sin(z*0.0095+1.3)+5*Math.sin(z*0.023+0.4)}
function secDe(z){return Math.max(0,Math.floor(-z/PONTE_CADA))}
// 25 fases: as primeiras são curtas e as últimas longas e difíceis (16–25 bem mais longas: 8–12 pontes)
const FASES=[3,4,4,5,5,5,6,6,6,7,7,7,8,8,9,9,9,10,10,10,11,11,11,12,13];   // seções por fase; a última seção não tem ponte: é o corredor de aproximação do pouso
const FASE_INI=[0];for(const n of FASES)FASE_INI.push(FASE_INI[FASE_INI.length-1]+n);
function faseDe(z){const sc=secDe(z);for(let k=0;k<FASES.length;k++)if(sc<FASE_INI[k+1])return k;return FASES.length-1}
function difDe(z){const k=faseDe(z),sc=secDe(z),pr=clamp((sc-FASE_INI[k])/FASES[k],0,1);
  // até a fase 15 a curva é a aprovada; da 16 em diante ela sobe devagar (sem teto, combustível/inimigos ficariam impossíveis na 25)
  return k<=14?k+pr*0.7:14.7+(k-15)*0.25+pr*0.2}
let estreitaFase=1;
function fatorLarg(z){const k=faseDe(z),f=REGIOES[regDeFase(k)].larg,z0=-FASE_INI[k]*PONTE_CADA,z1=-FASE_INI[k+1]*PONTE_CADA;
  const ds=z0-z,de=z-z1;let r=f;
  if(k>0&&ds<260)r=lerp((REGIOES[regDeFase(k-1)].larg+f)/2,f,suave(0,260,ds));
  if(k<FASES.length-1&&de<260)r=lerp((REGIOES[regDeFase(k+1)].larg+f)/2,r,suave(0,260,de));
  return r}
function estreita(z){return clamp(Math.max(0.72,1-faseDe(z)*0.03)*fatorLarg(z),0.66,1.3)}
function hw(z){
  let w=(30+7*Math.sin(z*0.0067+2)+3*Math.sin(z*0.019))*estreita(z);
  const dPonte=Math.abs(((-z)%PONTE_CADA+PONTE_CADA)%PONTE_CADA-PONTE_CADA/2); // distância à ponte
  const perto=PONTE_CADA/2-dPonte; // 0 na ponte
  if(perto<60) w=lerp(22*Math.max(0.85,estreita(z)),w,perto/60);
  const ih=ilha(z);
  return ih>0?Math.max(w+ih*0.85,ih+CANAL_MIN):w;   // com ilha, cada canal lateral tem no mínimo CANAL_MIN m (o avião sempre cabe dos dois lados)
}
const CANAL_MIN=26;
function frac(x){return x-Math.floor(x)}
function hash(n,k){return frac(Math.sin(n*127.1+k*311.7)*43758.5453)}
const _ilhaCache={};
function ILHA(sc){ // ilha no meio da seção sc (ou null)
  if(sc in _ilhaCache)return _ilhaCache[sc];
  let I=null;
  const fk=faseDe(-(sc+0.5)*PONTE_CADA),pr=fk===0?0:fk===1?(sc===FASE_INI[1]+1?1:0):Math.min(0.85,0.45+fk*0.06);
  if(pr>0&&hash(sc,1)<pr){I={zc:-(sc+0.5)*PONTE_CADA,L:115+hash(sc,2)*65,max:10+hash(sc,3)*9,dificil:hash(sc,4)<0.5?-1:1}}
  return(_ilhaCache[sc]=I);
}
function suave(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function ilha(z){const I=ILHA(secDe(z));if(!I)return 0;const t=Math.abs(z-I.zc);if(t>I.L)return 0;return I.max*suave(I.L,I.L-70,t)*(0.92+0.08*Math.sin(z*0.05))}
const REGIOES=[
 {nome:"VALE VERDE",larg:1,obst:[],vento:0,grama:0x3e742c,grama2:0x27531e,seca:0x7d7a38,rocha:0x8a6547,rocha2:0x5b4130,areia:0xc9a468,top:0x1c5cae,hor:0xb9dcf0,sol:0xffd9a0,solI:2.35,morro:1},
 {nome:"CÂNION VERMELHO",larg:0.85,obst:["pedra"],vento:0,grama:0x8a7a3a,grama2:0x6e6230,seca:0xa8864a,rocha:0xa8603e,rocha2:0x7e4630,areia:0xd2a46e,top:0x3a78c0,hor:0xe3c9a6,sol:0xffd29a,solI:2.1,morro:1.45},
 {nome:"ENTARDECER",larg:1,obst:["mina"],vento:0,grama:0x5a7034,grama2:0x3e5428,seca:0x8a7a44,rocha:0x7a6a62,rocha2:0x5a4c48,areia:0xc29a70,top:0x3b3f86,hor:0xf2a36a,sol:0xff9a5a,solI:1.7,morro:1.1},
 {nome:"MATA FECHADA",larg:1,obst:["tronco"],vento:0,grama:0x2f6a2a,grama2:0x1f4e20,seca:0x4f6a2e,rocha:0x5e665e,rocha2:0x474e48,areia:0x8f8462,top:0x56789a,hor:0xb7c8c4,sol:0xf2f0dc,solI:1.5,morro:0.9},
 {nome:"RIO GELADO",larg:0.95,obst:["gelo"],vento:0,grama:0xe3ebf0,grama2:0xc4d3dd,seca:0xb4c2cc,rocha:0x8a98a4,rocha2:0x66747f,areia:0xeef3f6,top:0x6a8cb4,hor:0xdde9f3,sol:0xeaf2ff,solI:1.5,morro:1.35,
  fogN:120,fogF:540,hemiC:0xdce8ff,hemiG:0xa9b8c8,hemiI:1.15,aguaR:0x2f6d80,aguaF:0x0b3142,tinta:0xf4f8ff,tintaK:0.72,clima:"neve",nuvemC:0xeaf0f8,nuvemO:0.9},
 {nome:"PÂNTANO",larg:1.2,obst:["tronco"],vento:0,grama:0x4b5c2c,grama2:0x33421f,seca:0x6a6a34,rocha:0x5a5a48,rocha2:0x44443a,areia:0x6f6a45,top:0x6a8878,hor:0xb0c0a2,sol:0xf0eab8,solI:1.25,morro:0.45,
  fogN:55,fogF:340,hemiC:0xc4d4b0,hemiG:0x3c4a22,aguaR:0x3f4b24,aguaF:0x182210,tinta:0x8aa060,tintaK:0.28,nuvemC:0xc8d0c0,nuvemO:0.9},
 {nome:"RIO NO DESERTO",larg:1.15,obst:["pedra"],vento:3,grama:0xc9a560,grama2:0xb08d48,seca:0xd8b878,rocha:0xc08a5a,rocha2:0x9a6a44,areia:0xe8d098,top:0x3a86d0,hor:0xf4dfae,sol:0xfff0c8,solI:2.4,morro:0.75,
  fogN:230,fogF:780,hemiC:0xfff0d0,hemiG:0xb89860,aguaR:0x2f8a8a,aguaF:0x0a4a52,tinta:0xffe0a0,tintaK:0.3,nuvemC:0xfff4e0,nuvemO:0.35},
 {nome:"TEMPESTADE",larg:0.92,obst:["tronco","mina"],vento:9,grama:0x3a5230,grama2:0x283a22,seca:0x555a3a,rocha:0x555a60,rocha2:0x3c4048,areia:0x6a6650,top:0x262e3c,hor:0x6a7684,sol:0xb8c4d4,solI:0.95,morro:1,
  fogN:70,fogF:430,hemiC:0x8090a8,hemiG:0x3a4a3a,hemiI:0.95,expo:1.0,aguaR:0x2a3f48,aguaF:0x0a1820,tinta:0x7a8a9a,tintaK:0.3,clima:"chuva",nuvemC:0x5a6270,nuvemO:0.97},
 {nome:"NOITE",larg:1.05,obst:["mina"],vento:0,grama:0x24403a,grama2:0x182a28,seca:0x34443a,rocha:0x44506a,rocha2:0x2c3246,areia:0x586070,top:0x070d24,hor:0x1d2e52,sol:0x9fb4ea,solI:0.85,morro:1,
  fogN:100,fogF:540,hemiC:0x5a70b0,hemiG:0x182030,hemiI:0.85,expo:1.35,aguaR:0x142e44,aguaF:0x040e1a,tinta:0x6a80c0,tintaK:0.3,estrelas:1,nuvemC:0x2a3458,nuvemO:0.55},
 {nome:"VULCÃO",larg:0.85,obst:["pedra","mina"],vento:0,grama:0x3c2c26,grama2:0x2a1c18,seca:0x5a3a28,rocha:0x2e2a28,rocha2:0x1c1a1a,areia:0x4c3c32,top:0x2a1210,hor:0xc8581e,sol:0xff7c3c,solI:1.6,morro:1.7,
  fogN:90,fogF:500,hemiC:0xff9a60,hemiG:0x341a10,hemiI:0.95,aguaR:0x6e2c14,aguaF:0x260a06,tinta:0x6a3a28,tintaK:0.5,clima:"brasa",nuvemC:0x4a2a22,nuvemO:0.92},
 {nome:"CIDADE INDUSTRIAL",larg:0.9,obst:["mina","tronco"],vento:2,grama:0x5a5e50,grama2:0x44483f,seca:0x6e6a58,rocha:0x6a6e72,rocha2:0x4a4e52,areia:0x8a8676,top:0x667282,hor:0xb6b8b0,sol:0xe8e0c8,solI:1.3,morro:0.6,
  fogN:90,fogF:470,hemiC:0xc8ccd0,hemiG:0x50503c,aguaR:0x3a4a44,aguaF:0x141c1a,tinta:0x9a9a90,tintaK:0.3,nuvemC:0xb8bcc0,nuvemO:0.95}
];
{const RD={larg:1,obst:[],vento:0,fogN:210,fogF:760,hemiC:0xcfe2ff,hemiG:0x4c5c34,hemiI:0.78,expo:1.16,aguaR:0x0d4a4c,aguaF:0x031e2a,tinta:0xffffff,tintaK:0,clima:"",estrelas:0,nuvemC:0xffffff,nuvemO:0.85};
 for(let i=0;i<REGIOES.length;i++)REGIOES[i]=Object.assign({},RD,REGIOES[i])}
// ordem das fases (índices em REGIOES): Vale · Cânion · Mata · Gelo · Pântano · Deserto · Entardecer · Tempestade · Noite · Vulcão · Cidade
const ORDEM_REG=[0,1,3,4,5,6,2,7,8,9,10,1,4,7,10,8,5,9,3,6,7,4,8,10,9];   // 25 fases: cenários voltam variados, sem repetir em seguida; fecha no Vulcão
const BOSS={4:"encouracado",9:"encouracado",14:"fortaleza",19:"encouracado",24:"fortaleza"},BOSS_FEITO={};
const regDeFase=k=>ORDEM_REG[k%ORDEM_REG.length];
/* pontos dos vulcões nas fases de clima "brasa" (10, 18 e 25): encostados na margem, alternando o lado */
const VULC_SLOTS=[];
for(let k=0;k<FASES.length;k++)if(REGIOES[regDeFase(k)].clima==="brasa")
  for(let d=1250,i=0;d<FASES[k]*PONTE_CADA-500;d+=1500,i++){const z=-(FASE_INI[k]*PONTE_CADA+d),lado=(i+k)%2?1:-1;
    VULC_SLOTS.push({z,lado,x:cx(z)+lado*(hw(z)+58),esc:1.36+hash(k*10+i,7)*0.2,rot:0.4-(lado>0?Math.PI:0)+(hash(k*10+i,8)-0.5)*0.7})}
function regiaoDe(z){return regDeFase(faseDe(z))}
function ruido(x,z){return Math.sin(x*0.045+z*0.013)*Math.cos(z*0.037-x*0.011)*5+Math.sin(x*0.13+z*0.09)*1.6+Math.sin(z*0.21+x*0.05)*0.8}
function distMargem(x,z){const a=Math.abs(x-cx(z)),ih=ilha(z);if(ih>0&&a<ih)return ih-a;const dOut=a-hw(z);if(ih>0)return Math.max(dOut,ih-a);return dOut}
function limCanal(x,z,m){const cs=canais(z);let c=cs[0];for(const k of cs)if(x>=k[0]-2&&x<=k[1]+2)c=k;return[c[0]+m,c[1]-m]}
function canais(z){const c=cx(z),w=hw(z),ih=ilha(z);if(ih>0.5)return[[c-w,c-ih],[c+ih,c+w]];return[[c-w,c+w]]}
/* bases aéreas: planície no alto da encosta (dados determinísticos por fase) */
const BX0=-16,BX1=74,BZ=180,RAMPA=55,RAMPAJ=220;const _BD=[];
function baseDados(k){if(_BD[k])return _BD[k];
  const bz=-FASE_INI[k]*PONTE_CADA,zb=bz-240,lado=k%2?1:-1;
  let off=0;for(let z=zb-BZ;z<=zb+BZ;z+=10)off=Math.max(off,lado*(cx(z)-cx(zb))+hw(z));
  const bx=cx(zb)+lado*(off+48);
  let s=0,n=0;for(let u=BX0;u<=BX1;u+=6)for(let z=zb-BZ;z<=zb+BZ;z+=12){s+=altura0(bx+lado*u,z);n++}
  const hb=clamp(s/n+2,8,30);
  const Lr=clamp(Math.sqrt(6*Math.abs(bx-cx(zb+960))*46/0.10),440,620);   // comprimento da curva de aproximação: quanto maior o desvio lateral, mais longa (a curva nunca exige mais que ~5,7°/s)
  return(_BD[k]={bz,zb,bx,lado,hb,Lr})}
let _wBase=0;
function xDec(B,z){const zC0=B.zb-190,zF=B.zb-1090,u=clamp((zC0-z)/(zC0-zF),0,1);return lerp(B.bx,cx(z),u*u*(3-2*u))}   // eixo da saída de decolagem: da pista até o rio
function xAprox(B,z){const u=clamp((z-(B.zb+960-B.Lr))/B.Lr,0,1);return lerp(B.bx,cx(z),u*u*(3-2*u))}   // eixo do corredor de aproximação: do rio até o eixo da pista
function planalto(x,z,h0){let h=planaltoBase(x,z,h0);
  for(let k=0;k<=FASES.length;k++){const zb=-FASE_INI[k]*PONTE_CADA-240;const dz=z-zb;if(dz<150||dz>1060)continue;
    const B=baseDados(k),dl=Math.abs(x-xAprox(B,z));if(dl>95)continue;let w=suave(95,40,dl);   // corredor: o terreno não passa de uma rampa de 1,7° acima da pista (bem abaixo da rampa de planeio de 3,5°)
    const cap=Math.min(B.hb+0.03*(dz-150),4+0.04*(1060-dz));if(h>cap)h=lerp(h,cap,w)}
  for(let k=0;k<=FASES.length;k++){const zb=-FASE_INI[k]*PONTE_CADA-240;const dz=zb-z;if(dz<120||dz>1100)continue;   // corredor de decolagem: o terreno fica abaixo de uma rampa de ~7° a partir do fim da pista (morro não fecha a saída)
    const B=baseDados(k),dl=Math.abs(x-xDec(B,z));if(dl>110)continue;const w=suave(110,50,dl)*suave(1100,900,dz);
    const cap=B.hb+0.12*(dz-120);if(h>cap)h=lerp(h,cap,w)}
  return h}
function planaltoBase(x,z,h){_wBase=0;
  for(let k=0;k<=FASES.length;k++){const zb=-FASE_INI[k]*PONTE_CADA-240;const jus=true;if(Math.abs(z-zb)>BZ+RAMPAJ)continue;   // nas duas cabeceiras (aproximação e decolagem) a encosta sobe devagar: rampa de 220 m
    const B=baseDados(k);const u=B.lado*(x-B.bx);const du=u<BX0?BX0-u:u>BX1?u-BX1:0,dz=Math.max(0,Math.abs(z-zb)-BZ)*(jus?RAMPA/RAMPAJ:1);
    const dd=Math.hypot(du,dz);if(dd>=RAMPA)continue;
    let w=suave(RAMPA,0,dd);w*=suave(2,16,distMargem(x,z));
    const rug=dd>0?ruido(x*0.7,z*0.7)*0.5*Math.min(1,dd/10):0;
    _wBase=w;return lerp(h,B.hb+rug,w)}
  return h}
function altura(x,z){return planalto(x,z,altura0(x,z))}
function crista(x,z){const r=1-Math.abs(Math.sin(x*0.031+Math.sin(z*0.023)*1.7)*Math.cos(z*0.027+Math.sin(x*0.019)*1.3));return r*r}
function crista2(x,z){const r=1-Math.abs(Math.sin(x*0.11+Math.sin(z*0.09)*1.9)*Math.cos(z*0.13+Math.sin(x*0.07)*1.5));return r*r}
function altura0(x,z){
  const ih=ilha(z),a=Math.abs(x-cx(z));
  if(ih>0&&a<ih){const di=ih-a;return Math.min(1,di/3)*1.8+Math.min(4,di*0.25)+ruido(x*1.3,z*1.3)*0.25*Math.min(1,di/6)}
  const d=a-hw(z);
  if(d<0) return -2.5+d*0.02;
  const margem=Math.min(1,d/5)*2.2;
  const fm=REGIOES[regiaoDe(z)].morro;const morro=Math.pow(Math.max(0,d-4),1.15)*0.42*fm*(0.7+0.6*crista(x,z));
  const rel=Math.min(1,Math.max(0,(d-10)/45));
  let h=margem+Math.min(58*fm,morro)+ruido(x,z)*Math.min(1,d/18)+crista2(x,z)*7.5*fm*rel*rel+crista2(x*2.3+5,z*2.3)*2.2*rel;
  for(const s of VULC_SLOTS){const dz=z-s.z;if(dz>220||dz<-220)continue;   // clareira do vulcão: rebaixa os morros ao redor pra cratera dominar a margem (senão o cânion tampa o cone)
    const dd=Math.hypot(x-s.x,dz);if(dd>210)continue;
    const coneR=48*s.esc,coneY=-8+110*s.esc*clamp((coneR-dd)/(coneR-17*s.esc),0,1);
    const cap=Math.max(1.5,coneY-3);if(h>cap)h=lerp(h,cap,suave(210,120,dd))}
  return h;
}

/* ================= RENDER ================= */
const canvas=$("c");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const COR_NEBLINA=new THREE.Color(0xbcd6ea);
scene.fog=new THREE.Fog(COR_NEBLINA,170,640);
const camera=new THREE.PerspectiveCamera(62,1,0.5,1100);

// céu fotográfico procedural: degradê multi-stop, bruma no horizonte, halo solar em camadas e cirros baratos
const ceu=new THREE.Mesh(new THREE.SphereGeometry(800,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color(0x2f6fb8)},hor:{value:new THREE.Color(0xbcd6ea)},sol:{value:new THREE.Vector3(0.45,0.28,-0.85).normalize()},uT:{value:0}},
  vertexShader:"varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader:`uniform vec3 top;uniform vec3 hor;uniform vec3 sol;uniform float uT;varying vec3 vP;
float hsh2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hsh2(i),hsh2(i+vec2(1,0)),f.x),mix(hsh2(i+vec2(0,1)),hsh2(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 d=normalize(vP);
  float h=d.y;
  vec3 meio=mix(hor,top,0.55)*1.04;
  vec3 c=mix(hor,meio,smoothstep(0.0,0.22,h));
  c=mix(c,top,smoothstep(0.18,0.75,h));
  c=mix(c,hor*0.82,smoothstep(0.0,-0.25,h));
  float s=max(dot(d,sol),0.0);
  float bruma=pow(1.0-abs(h),9.0);
  c+=hor*bruma*0.17+vec3(1.0,0.82,0.58)*bruma*pow(s,3.0)*0.34;
  c+=vec3(1.0,0.88,0.66)*smoothstep(0.9993,0.9997,s)*3.2;
  c+=vec3(1.0,0.84,0.58)*pow(s,350.0)*1.6;
  c+=vec3(1.0,0.78,0.5)*pow(s,24.0)*0.38;
  c+=vec3(0.95,0.75,0.55)*pow(s,4.0)*0.14;
  if(h>0.03){
    vec2 cp=d.xz/(h+0.18);
    float cir=vn2(cp*1.6+vec2(uT*0.004,0.0))*0.62+vn2(cp*4.3-vec2(uT*0.007,uT*0.002))*0.38;
    cir=smoothstep(0.58,0.92,cir)*smoothstep(0.03,0.2,h)*(1.0-smoothstep(0.55,0.95,h));
    vec3 corCir=mix(hor,vec3(1.0),0.65)+vec3(1.0,0.8,0.55)*pow(s,6.0)*0.35;
    c=mix(c,corCir,cir*0.58);
  }
  gl_FragColor=vec4(c,1.0);
}`}));
scene.add(ceu);

const hemi=new THREE.HemisphereLight(0xd6e6ff,0x6a7048,1.0);scene.add(hemi);
const sol=new THREE.DirectionalLight(0xffe2b8,1.9);
sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);
const sc=sol.shadow.camera;sc.left=-70;sc.right=70;sc.top=90;sc.bottom=-60;sc.near=10;sc.far=260;sol.shadow.bias=-0.0008;
scene.add(sol);scene.add(sol.target);

// ambiente para reflexos (gera a partir do céu)
const pmrem=new THREE.PMREMGenerator(renderer);
const envScene=new THREE.Scene();envScene.add(ceu.clone());
scene.environment=pmrem.fromScene(envScene,0.04).texture;

/* ---------- texturas procedurais ---------- */
function texNormalAgua(){
  const S=256,c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d"),img=g.createImageData(S,S);
  const h=(x,y)=>Math.sin(x*0.15)*Math.cos(y*0.11)+0.6*Math.sin((x+y)*0.27)+0.4*Math.cos(x*0.41-y*0.33)+0.3*Math.sin(y*0.63+x*0.12);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const X=x*2*Math.PI/S*8/ (2*Math.PI)*6.2832, Y=y*2*Math.PI/S*8/(2*Math.PI)*6.2832;
    const dx=h(X+0.5,Y)-h(X-0.5,Y),dy=h(X,Y+0.5)-h(X,Y-0.5);
    const i=(y*S+x)*4;img.data[i]=128+dx*60;img.data[i+1]=128+dy*60;img.data[i+2]=255;img.data[i+3]=255}
  g.putImageData(img,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(10,30);return t;
}
function texListras(){
  const c=document.createElement("canvas");c.width=64;c.height=128;const g=c.getContext("2d");
  for(let i=0;i<8;i++){g.fillStyle=i%2?"#f4f4f4":"#d42a2a";g.fillRect(0,i*16,64,16)}
  g.fillStyle="#111";g.font="bold 22px sans-serif";g.textAlign="center";g.save();g.translate(32,64);g.rotate(-Math.PI/2);g.fillText("FUEL",0,8);g.restore();
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}
function texParticula(){
  const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");
  const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(0.4,"rgba(255,255,255,.6)");r.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);
}

/* ---------- água (shader realista) ---------- */
const aguaU=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{
  t:{value:0},sunDir:{value:new THREE.Vector3(0.45,0.28,-0.85).normalize()},
  ceuTop:{value:new THREE.Color(0x2f6fb8)},ceuHor:{value:new THREE.Color(0xbcd6ea)},
  fundo:{value:new THREE.Color(0x082430)},raso:{value:new THREE.Color(0x1f4f4a)},estU:{value:1},ilhas:{value:[new THREE.Vector4(1e9,0,0,0),new THREE.Vector4(1e9,0,0,0),new THREE.Vector4(1e9,0,0,0),new THREE.Vector4(1e9,0,0,0)]}}]);
const agua=new THREE.Mesh(new THREE.PlaneGeometry(320,900,1,1),new THREE.ShaderMaterial({uniforms:aguaU,fog:true,
  vertexShader:`varying vec3 vW;
#include <fog_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader:`uniform float t;uniform vec3 sunDir;uniform vec3 ceuTop;uniform vec3 ceuHor;uniform vec3 fundo;uniform vec3 raso;uniform vec4 ilhas[4];uniform float estU;varying vec3 vW;
#include <fog_pars_fragment>
float cx(float z){return 40.0*sin(z*0.0038)+15.0*sin(z*0.0095+1.3)+5.0*sin(z*0.023+0.4);}
float ilhaX(float z){float r=0.0;for(int i=0;i<4;i++){vec4 I=ilhas[i];float t=abs(z-I.x);if(t<I.y){float k=clamp((I.y-t)/70.0,0.0,1.0);k=k*k*(3.0-2.0*k);r=max(r,I.z*k*(0.92+0.08*sin(z*0.05)));}}return r;}
float hw(float z){float es=estU;float w=(30.0+7.0*sin(z*0.0067+2.0)+3.0*sin(z*0.019))*es;float dp=abs(mod(-z,700.0)-350.0);float pe=350.0-dp;if(pe<60.0)w=mix(22.0*max(0.85,es),w,pe/60.0);return w+ilhaX(z)*0.85;}
float hsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hsh(i),hsh(i+vec2(1,0)),f.x),mix(hsh(i+vec2(0,1)),hsh(i+vec2(1,1)),f.x),f.y);}
vec2 onda(vec2 p,vec2 d,float fr,float vel,float am){float k=dot(p,d)*fr+t*vel;return d*cos(k)*am*fr;}
void main(){
  vec2 p=vW.xz;vec2 g=vec2(0.0);
  // normal orgânica: gradiente de ruído em 3 escalas animadas (quebra qualquer listra regular)
  float e=0.35;
  vec2 q1=p*0.16+vec2(t*0.055,t*0.11),q2=p*0.42-vec2(t*0.09,t*0.045),q3=p*1.15+vec2(-t*0.16,t*0.21);
  float h0=vn(q1)*0.62+vn(q2)*0.27+vn(q3)*0.11;
  float hx=vn(q1+vec2(e*0.16,0.0))*0.62+vn(q2+vec2(e*0.42,0.0))*0.27+vn(q3+vec2(e*1.15,0.0))*0.11;
  float hz=vn(q1+vec2(0.0,e*0.16))*0.62+vn(q2+vec2(0.0,e*0.42))*0.27+vn(q3+vec2(0.0,e*1.15))*0.11;
  g=vec2(hx-h0,hz-h0)/e*0.42;
  g+=onda(p+vec2(vn(p*0.05)*14.0),normalize(vec2(0.3,1.0)),0.16,1.7,0.34);
  g+=onda(p+vec2(vn(p*0.07+9.0)*10.0),normalize(vec2(-0.8,0.45)),0.34,2.4,0.16);
  vec3 N=normalize(vec3(-g.x*0.72,1.0,-g.y*0.72));
  vec3 V=normalize(cameraPosition-vW);
  vec3 R=reflect(-V,N);
  vec3 ceu=mix(ceuHor,ceuTop,pow(clamp(R.y,0.0,1.0),0.6));
  float fres=0.03+0.97*pow(1.0-max(dot(N,V),0.0),5.0);
  float aa=abs(vW.x-cx(vW.z));float ihh=ilhaX(vW.z);float d=hw(vW.z)-aa;if(ihh>0.5)d=min(d,aa-ihh);
  if(d<-10.0)discard;
  vec3 agua=mix(raso,fundo,smoothstep(0.0,14.0,d));
  vec3 col=mix(agua*0.9,ceu*0.98,clamp(fres*1.02+0.05,0.0,0.86));
  float glit=0.55+0.9*vn(p*3.1+vec2(t*0.7,-t*0.5));float spec=(pow(max(dot(R,sunDir),0.0),320.0)*9.0+pow(max(dot(R,sunDir),0.0),48.0)*0.5)*glit;
  col+=vec3(1.0,0.92,0.75)*spec;
  float n=vn(p*0.9+vec2(0.0,t*0.6))*0.6+vn(p*2.3-vec2(t*0.4,0.0))*0.4;
  float espuma=smoothstep(2.6,0.0,d)*smoothstep(0.35,0.75,n+0.25*smoothstep(1.2,0.0,d));
  col=mix(col,vec3(0.93,0.96,0.97),espuma*0.85);
  gl_FragColor=vec4(col,1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  #include <fog_fragment>
}`}));
agua.rotation.x=-Math.PI/2;agua.position.y=-0.05;scene.add(agua);
/* ---------- terreno em blocos ---------- */
const BLOCO=220,LARG=440,SX=176,SZ=96;
/* texturas fotográficas (embutidas em window.TEX pelo build) */
const TEXS={};let texProntas=0;
function carregaTex(nome){const t=new THREE.Texture();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4);
  const src=(window.TEX||{})[nome];if(!src)return t;const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true;texProntas++;if(uTerra.uOk&&TEXS.grama.image&&TEXS.rocha.image)uTerra.uOk.value=1;TEXS[nome]._cb.forEach(f=>f())};im.src=src;t._cb=[];return t}
["grama","rocha","asfalto","concreto","metal"].forEach(n=>TEXS[n]=carregaTex(n));
function texRep(nome,rx,ry){const t=TEXS[nome].clone();t.repeat.set(rx,ry);t.needsUpdate=!!TEXS[nome].image;TEXS[nome]._cb.push(()=>{t.image=TEXS[nome].image;t.needsUpdate=true});return t}
const uTerra={uGrama:{value:TEXS.grama},uRocha:{value:TEXS.rocha},uOk:{value:0}};
const matTerra=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0});
matTerra.onBeforeCompile=sh=>{Object.assign(sh.uniforms,uTerra);
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec2 aMix;varying vec2 vMix;varying vec3 vWP;varying vec3 vWN;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvMix=aMix;vWP=(modelMatrix*vec4(transformed,1.0)).xyz;vWN=normalize(mat3(modelMatrix)*normal);");
  sh.fragmentShader=sh.fragmentShader.replace("#include <common>",`#include <common>
uniform sampler2D uGrama,uRocha;uniform float uOk;varying vec2 vMix;varying vec3 vWP;varying vec3 vWN;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float lum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}
vec3 det(vec3 t,vec3 avg,float k){vec3 d=mix(vec3(lum(t)/lum(avg)),t/avg,0.3);return mix(vec3(1.0),clamp(d,0.45,1.7),k);}
float thsh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float tvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(thsh(i),thsh(i+vec2(1,0)),f.x),mix(thsh(i+vec2(0,1)),thsh(i+vec2(1,1)),f.x),f.y);}
vec2 rot37(vec2 p){return mat2(0.7986,-0.6018,0.6018,0.7986)*p;}`)
  .replace("#include <color_fragment>",`#include <color_fragment>
if(uOk>0.5){
  // grama em 3 escalas: fina, macro e fina rotacionada (quebra a repetição do tile)
  vec3 gA=lin(texture2D(uGrama,vWP.xz*0.085).rgb),gB=lin(texture2D(uGrama,vWP.xz*0.019+0.37).rgb);
  vec3 gC=lin(texture2D(uGrama,rot37(vWP.xz)*0.21+0.61).rgb);
  vec3 dg=det(gA,vec3(0.1242,0.1478,0.0324),1.3)*det(gB,vec3(0.1242,0.1478,0.0324),0.55)*det(gC,vec3(0.1242,0.1478,0.0324),0.52);
  // manchas macro de umidade/secura: varia brilho e tom sem repetir com o tile
  float mancha=tvn(vWP.xz*0.008)*0.6+tvn(vWP.xz*0.031+7.3)*0.4;
  dg*=mix(vec3(0.74,0.82,0.68),vec3(1.16,1.1,0.9),mancha);
  vec3 w=pow(abs(vWN),vec3(4.0));w/=(w.x+w.y+w.z);
  vec3 rA=lin(texture2D(uRocha,vWP.zy*0.045).rgb)*w.x+lin(texture2D(uRocha,vWP.xz*0.045).rgb)*w.y+lin(texture2D(uRocha,vWP.xy*0.045).rgb)*w.z;
  vec3 rB=lin(texture2D(uRocha,rot37(vWP.xz)*0.13+0.43).rgb);
  vec3 dr=det(rA,vec3(0.1876,0.1752,0.1476),1.15)*det(rB,vec3(0.1876,0.1752,0.1476),0.45);
  vec3 ds=det(lin(texture2D(uRocha,vWP.xz*0.16).rgb),vec3(0.1876,0.1752,0.1476),0.35);
  vec3 d=mix(dg,dr,clamp(vMix.x,0.0,1.0));d=mix(d,ds,clamp(vMix.y,0.0,1.0));
  diffuseColor.rgb*=d;
  float incl=clamp(1.0-vWN.y,0.0,1.0);
  float estrato=0.5+0.5*sin(vWP.y*1.35+tvn(vWP.xz*0.05)*7.0);
  float mancha2=tvn(vWP.xz*0.021+31.0);
  // encosta vira rocha quente com estratos e manchas secas (nada de cinza liso)
  vec3 rochaRica=mix(vec3(0.20,0.16,0.09),vec3(0.38,0.30,0.18),estrato*0.55+mancha2*0.45);rochaRica=mix(rochaRica,vec3(0.10,0.20,0.07),smoothstep(0.55,0.85,mancha2)*0.45);
  rochaRica*=0.72+0.55*lum(dr);
  float pesoRocha=clamp(incl*2.6+vMix.x*0.85-0.18,0.0,1.0)*smoothstep(1.5,7.0,vWP.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,rochaRica,pesoRocha*0.58);
  // grama baixa mais profunda e viva
  float pesoGrama=(1.0-pesoRocha)*(1.0-clamp(vMix.y,0.0,1.0));
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(0.72,1.08,0.62),pesoGrama*0.55);
  // margem molhada escura junto à água
  float molhada=smoothstep(2.4,0.35,vWP.y)*clamp(vMix.y,0.0,1.0);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.16,0.105,0.06)*(0.7+0.6*lum(ds)),molhada*0.72);
  // contraste + saturação saudáveis (cena viva, não lavada)
  float lu=lum(diffuseColor.rgb);
  diffuseColor.rgb=mix(vec3(lu),diffuseColor.rgb,1.28);
  diffuseColor.rgb=pow(max(diffuseColor.rgb,vec3(0.0)),vec3(1.12))*1.22;
}`)
  // relevo procedural barato: perturba a normal com gradiente de ruído (grama leve, rocha mais forte)
  .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
if(uOk>0.5){
  float e=0.55;
  float n0=tvn(vWP.xz*0.55),nx=tvn((vWP.xz+vec2(e,0.0))*0.55),nz=tvn((vWP.xz+vec2(0.0,e))*0.55);
  float forca=mix(0.22,0.85,clamp(vMix.x+(1.0-vWN.y)*1.6,0.0,1.0));
  vec3 pertW=vec3(-(nx-n0)/e*forca,0.0,-(nz-n0)/e*forca);
  normal=normalize(normal+mat3(viewMatrix)*pertW*max(abs(vWN.y),0.35));
}`)};
const cAreia=new THREE.Color(0xc9a468),cLama=new THREE.Color(0x4a3421),cGrama=new THREE.Color(0x56803a),cGrama2=new THREE.Color(0x3b6427),cSeca=new THREE.Color(0x8a8a4a),cRocha=new THREE.Color(0x787068),cRocha2=new THREE.Color(0x5d5852),cFundo=new THREE.Color(0x2e2a20);const _c=new THREE.Color();
const PAL=REGIOES.map(r=>({grama:new THREE.Color(r.grama),grama2:new THREE.Color(r.grama2),seca:new THREE.Color(r.seca),rocha:new THREE.Color(r.rocha),rocha2:new THREE.Color(r.rocha2),areia:new THREE.Color(r.areia),top:new THREE.Color(r.top),hor:new THREE.Color(r.hor),sol:new THREE.Color(r.sol),solI:r.solI,morro:r.morro,fogN:r.fogN,fogF:r.fogF,hemiC:new THREE.Color(r.hemiC),hemiG:new THREE.Color(r.hemiG),hemiI:r.hemiI,expo:r.expo,aguaR:new THREE.Color(r.aguaR),aguaF:new THREE.Color(r.aguaF),tinta:new THREE.Color(r.tinta),tintaK:r.tintaK,clima:r.clima,estrelas:r.estrelas,nuvemC:new THREE.Color(r.nuvemC),nuvemO:r.nuvemO}));
const blocos=[];
// vegetação fotográfica: planos cruzados instanciados (imagens recortadas em window.VEG)
const ZERO0=new THREE.Matrix4().makeScale(0,0,0);
const VDEF={
 pinheiro:{h:26,asp:0.462,n:70,w:[0.9,0.5,0.8,0.3,0.9,0.2,0,0.6,0.7,0,0.2]},
 pinheiro2:{h:15,asp:0.417,n:60,w:[0.9,0.6,0.9,0.4,0.9,0.3,0,0.6,0.7,0.1,0.3]},
 redonda:{h:17,asp:0.765,n:60,w:[0.9,0.2,0.7,0.8,0.1,0.9,0.05,0.5,0.5,0,0.4]},
 mata:{h:30,asp:0.441,n:40,w:[0.15,0,0.2,1,0.1,0.9,0,0.3,0.4,0,0]},
 cerrado:{h:16,asp:0.506,n:40,w:[0,1,0.4,0,0,0.3,0.7,0.1,0.1,0.2,0.1]},
 arbusto:{h:4.6,asp:0.478,n:120,w:[1,0.7,1,1,0.6,0.9,0.6,0.8,0.8,0.5,0.7]},
 capim:{h:3.4,asp:0.482,n:160,w:[1,1,0.8,0.5,0.3,1,0.7,0.8,0.7,0.2,0.6]},
 junco:{h:4.2,asp:0.386,n:220,w:[1,1,1,1,0.5,1,0.3,1,1,0.2,0.6]},
 pedrao:{h:6.5,asp:0.657,n:40,w:[0.5,1,0.6,0.5,1,0.3,1,0.6,0.7,1,0.5]},
 pedrinhas:{h:2.2,asp:1.103,n:80,w:[1,1,1,1,1,0.6,1,1,1,1,1]}
};
function geoCruz(h,asp){const w=h*asp,P=[],U=[],N=[],I=[];let v=0;
  for(let p=0;p<3;p++){const a=p*Math.PI/3,c=Math.cos(a)*w/2,s=Math.sin(a)*w/2;
    for(let r=0;r<2;r++){P.push(-c,0,-s,c,0,s,c,h,s,-c,h,-s);U.push(0,0,1,0,1,1,0,1);for(let i=0;i<4;i++)N.push(0,1,0);
      if(r==0)I.push(v,v+1,v+2,v,v+2,v+3);else I.push(v,v+2,v+1,v,v+3,v+2);v+=4}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g}
const VEGM={};const uVT={value:0};
const SOMB_TIPOS=['pinheiro','pinheiro2','redonda','mata','cerrado','pedrao','arbusto'];let _so=0;const SOMB_OFF={};SOMB_TIPOS.forEach(k=>{SOMB_OFF[k]=_so;_so+=VDEF[k].n*4});
const texSombra=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(0,0,0,0.75)');r.addColorStop(0.6,'rgba(0,0,0,0.35)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const geoSombra=new THREE.PlaneGeometry(1,1);geoSombra.rotateX(-Math.PI/2);
const sombrasVeg=new THREE.InstancedMesh(geoSombra,new THREE.MeshBasicMaterial({map:texSombra,transparent:true,depthWrite:false,opacity:0.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),_so);sombrasVeg.frustumCulled=false;sombrasVeg.renderOrder=1;for(let i=0;i<_so;i++)sombrasVeg.setMatrixAt(i,ZERO0);scene.add(sombrasVeg);
// ===== vegetação e pedras em 3D de verdade (geometria instanciada, textura procedural, cor por vértice) =====
function hsh(x,y,z){const q=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return q-Math.floor(q)}
function mergeG(parts){const P=[],N=[],U=[],C=[],I=[];let off=0;
  for(const p of parts){const g=p.g;g.computeVertexNormals();g.applyMatrix4(p.m);
    const pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv;
    for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);P.push(x,y,z);N.push(na.getX(i),na.getY(i),na.getZ(i));U.push(ua?ua.getX(i)*(p.ur||1):0,ua?ua.getY(i)*(p.vr||1):0);const c=p.col(x,y,z);C.push(c[0],c[1],c[2])}
    if(g.index){for(let i=0;i<g.index.count;i++)I.push(g.index.getX(i)+off)}else for(let i=0;i<pa.count;i++)I.push(i+off);
    off+=pa.count}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));g.setAttribute("color",new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g}
const _M4=new THREE.Matrix4(),_Q4=new THREE.Quaternion(),_V4=new THREE.Vector3(),_S4=new THREE.Vector3(),_E4=new THREE.Euler();
function mat4(x,y,z,sx,sy,sz,ry){_Q4.setFromEuler(_E4.set(0,ry||0,0));_V4.set(x,y,z);_S4.set(sx,sy,sz);return _M4.clone().compose(_V4,_Q4,_S4)}
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const corTronco=(x,y,z)=>{const n=hsh(x,y,z);return[0.26+n*0.1,0.19+n*0.07,0.12+n*0.05]};
function troncoG(r0,r1,h,y0,x0,z0){const g=new THREE.CylinderGeometry(r1,r0,h,7,3);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const y=pa.getY(i);const t=(y/h+0.5);pa.setX(i,pa.getX(i)*(1+0.15*Math.sin(y*3+pa.getZ(i)*5)));}
  return{g,m:mat4(x0||0,y0+h/2,z0||0,1,1,1),col:corTronco,ur:1,vr:2}}
function pinheiroG(h,w,tiers,verde1,verde2){const R=w/2,parts=[];
  parts.push(troncoG(h*0.022,h*0.012,h*0.9,0));
  for(let i=0;i<tiers;i++){const f=i/(tiers-1),by=h*(0.12+f*0.62),ht=h*(0.30-f*0.1),r=R*(1-f*0.72)*(0.92+hsh(i,1,2)*0.16);
    const g=new THREE.ConeGeometry(r,ht,10,1,true);const pa=g.attributes.position;
    for(let k=0;k<pa.count;k++){const y=pa.getY(k);if(y<0){const a=Math.atan2(pa.getZ(k),pa.getX(k)),j=0.78+0.44*hsh(Math.round(a*10),i,3);pa.setX(k,pa.getX(k)*j);pa.setZ(k,pa.getZ(k)*j);pa.setY(k,y-ht*0.12*hsh(Math.round(a*10),i,5))}}
    parts.push({g,m:mat4(0,by+ht*0.5,0,1,1,1,i*0.7),ur:3,vr:2,col:(x,y,z)=>{const t=Math.max(0,Math.min(1,(y-by)/ht+0.5)),n=hsh(x,y,z);const c=mixc(verde1,verde2,t*0.8+n*0.25);const ao=0.62+0.38*t;return[c[0]*ao,c[1]*ao,c[2]*ao]}})}
  const g=new THREE.ConeGeometry(R*0.12,h*0.14,6,1,true);parts.push({g,m:mat4(0,h*0.95,0,1,1,1),ur:1,vr:1,col:()=>verde2});
  return mergeG(parts)}
function blobG(r,seed,achata){const g=new THREE.SphereGeometry(r,7,5);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),j=0.78+0.44*hsh(x*3+seed,y*3,z*3);pa.setXYZ(i,x*j,y*j*(achata||1),z*j)}return g}
function copaG(h,w,nb,cy,sx,sy,v1,v2,tronco,seedb){const parts=[],R=w/2;
  parts.push(troncoG(h*tronco[0],h*tronco[1],cy*0.95,0));
  for(let b=0;b<nb;b++){const a=b*2.4+seedb,rr=Math.sqrt((b+0.5)/nb)*R*0.55*sx,yy=cy+((b%3)-1)*h*0.09*sy+(b===0?h*0.12:0);
    const rad=R*(0.5+0.25*hsh(b,seedb,1));
    parts.push({g:blobG(rad,b*3.7+seedb,0.85),m:mat4(Math.cos(a)*rr,yy,Math.sin(a)*rr,1,sy,1),ur:2,vr:2,col:(x,y,z)=>{const t=Math.max(0,Math.min(1,(y-(cy-h*0.22))/(h*0.5))),n=hsh(x*2,y*2,z*2);const c=mixc(v1,v2,t*0.85+n*0.3);const ao=0.55+0.45*t;return[c[0]*ao,c[1]*ao,c[2]*ao]}})}
  return mergeG(parts)}
function pedraG(r,seed,ach){const g=new THREE.IcosahedronGeometry(r,1);const pa=g.attributes.position;for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),j=0.72+0.55*hsh(Math.round(x*4)+seed,Math.round(y*4),Math.round(z*4));pa.setXYZ(i,x*j,Math.max(y*j*(ach||0.7),-r*0.15),z*j)}return g}
function rochaG(h,w,n,cores){const parts=[],R=w/2;
  for(let i=0;i<n;i++){const a=i*2.1+0.5,rr=n>1?R*0.5*(i>0?1:0):0,r=(n>1?R*(i===0?0.5:0.28+0.12*hsh(i,2,3)):R*0.95);
    parts.push({g:pedraG(r,i*5,n>1?0.75:0.8),m:mat4(Math.cos(a)*rr,r*0.3,Math.sin(a)*rr,1,1,1,i),ur:2,vr:2,col:(x,y,z)=>{const nn=hsh(Math.round(x*3),Math.round(y*3),Math.round(z*3)),t=Math.max(0,Math.min(1,y/(r*1.1)+0.3));const c=mixc(cores[0],cores[1],nn*0.7+t*0.3);return c}})}
  return mergeG(parts)}
function capimG(h,w,nb,c1,c2,junco){const P=[],N=[],U=[],C=[],I=[];let v=0;
  for(let b=0;b<nb;b++){const a=b*2.4+0.7,r0=w*0.18*Math.sqrt((b+0.4)/nb),bx=Math.cos(a)*r0,bz=Math.sin(a)*r0;
    const alt=h*(0.55+0.45*hsh(b,3,1)),curv=(0.15+0.35*hsh(b,5,2))*alt,larg=w*(junco?0.035:0.06);
    const dx=Math.cos(a+1.1*(hsh(b,9,4)-0.5)),dz=Math.sin(a+1.1*(hsh(b,9,4)-0.5));
    const tx=-dz,tz=dx,L=4;
    for(let i=0;i<=L;i++){const t=i/L,hh=alt*t,off=curv*t*t,wd=larg*(1-t*0.92);
      const x=bx+dx*off,z=bz+dz*off;
      P.push(x-tx*wd,hh,z-tz*wd,x+tx*wd,hh,z+tz*wd);N.push(0,1,0,0,1,0);U.push(0,t,1,t);
      const c=mixc(c1,c2,Math.pow(t,0.8));const sh=0.7+0.3*t,n=0.9+0.2*hsh(b,i,7);C.push(c[0]*sh*n,c[1]*sh*n,c[2]*sh*n,c[0]*sh*n,c[1]*sh*n,c[2]*sh*n)}
    for(let i=0;i<L;i++){const o=v+i*2;I.push(o,o+1,o+3,o,o+3,o+2)}v+=(L+1)*2;
    if(junco&&b%3===0){ /* espiga marrom de taboa */ const hx=bx+dx*curv*0.9,hz=bz+dz*curv*0.9,y0=alt*0.9,hs=h*0.2;
      for(let q=0;q<6;q++){const aa=q*1.0472,rr=w*0.03;const x1=hx+Math.cos(aa)*rr,z1=hz+Math.sin(aa)*rr;
        P.push(x1,y0,z1,x1,y0+hs,z1);N.push(0,1,0,0,1,0);U.push(0,0,0,1);C.push(0.3,0.18,0.1,0.38,0.22,0.12)}
      for(let q=0;q<6;q++){const q2=(q+1)%6,o=v;I.push(o+q*2,o+q*2+1,o+q2*2+1,o+q*2,o+q2*2+1,o+q2*2)}v+=12}}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));g.setAttribute("normal",new THREE.Float32BufferAttribute(N,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(U,2));g.setAttribute("color",new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g}
function geoVeg(k,d){const h=d.h,w=h*d.asp;
  switch(k){
   case"pinheiro":return pinheiroG(h,w,7,[0.12,0.26,0.12],[0.26,0.46,0.2]);
   case"pinheiro2":return pinheiroG(h,w,5,[0.14,0.3,0.16],[0.3,0.5,0.28]);
   case"redonda":return copaG(h,w,7,h*0.62,1,1,[0.2,0.38,0.12],[0.42,0.6,0.2],[0.03,0.018],1);
   case"mata":return copaG(h,w,6,h*0.72,0.8,1.3,[0.1,0.3,0.1],[0.28,0.52,0.18],[0.022,0.012],7);
   case"cerrado":return copaG(h,w,6,h*0.62,1.4,0.6,[0.34,0.42,0.12],[0.56,0.6,0.2],[0.03,0.016],11);
   case"arbusto":return copaG(h,w,5,h*0.35,1,0.8,[0.18,0.36,0.1],[0.4,0.58,0.18],[0.0,0.0],4);
   case"capim":return capimG(h,w,9,[0.16,0.3,0.08],[0.5,0.55,0.2],false);
   case"junco":return capimG(h,w,6,[0.2,0.34,0.1],[0.46,0.52,0.18],true);
   case"pedrao":return rochaG(h,w,1,[[0.4,0.37,0.33],[0.66,0.62,0.56]]);
   case"pedrinhas":return rochaG(h,w,5,[[0.42,0.39,0.35],[0.7,0.66,0.6]]);
  }return null}
const VEG3D={};   // vegetação com as fotos recortadas (texturas/veg)
function texProc(tipo){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=tipo==='rocha'?'#b5b5b5':'#c8c8c8';g.fillRect(0,0,128,128);
  const rnd=(()=>{let s=tipo==='rocha'?7:3;return()=>{s=(s*16807)%2147483647;return s/2147483647}})();
  for(let i=0;i<(tipo==='rocha'?700:1100);i++){const x=rnd()*128,y=rnd()*128,v=Math.floor((tipo==='rocha'?120+rnd()*120:130+rnd()*125));g.fillStyle='rgb('+v+','+v+','+v+')';
    if(tipo==='rocha'){g.globalAlpha=0.5;g.beginPath();g.ellipse(x,y,2+rnd()*7,1+rnd()*4,rnd()*3,0,6.3);g.fill()}else{g.globalAlpha=0.8;g.save();g.translate(x,y);g.rotate(rnd()*6.28);g.fillRect(0,0,1.2+rnd()*1.5,3+rnd()*6);g.restore()}}
  if(tipo==='rocha'){g.globalAlpha=0.35;g.strokeStyle='#555';for(let i=0;i<10;i++){g.beginPath();g.moveTo(rnd()*128,rnd()*128);g.lineTo(rnd()*128,rnd()*128);g.stroke()}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
const texFol=texProc('folha'),texRoc=texProc('rocha');
Object.keys(VDEF).forEach(k=>{const d=VDEF[k];const t=new THREE.Texture();t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
  const src=VEG3D[k]?null:(window.VEG||{})[k];if(src){const im=new Image();im.onload=()=>{t.image=im;t.needsUpdate=true};im.src=src}
  const e3=!!VEG3D[k];const rocha=(k==='pedrao'||k==='pedrinhas');const capim=(k==='capim'||k==='junco');const mat=e3?(capim?new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}):new THREE.MeshLambertMaterial({map:rocha?texRoc:texFol,vertexColors:true,flatShading:rocha})):new THREE.MeshLambertMaterial({map:t,alphaTest:0.45,color:0xffffff});
  if(d.h>3){const amp=d.h*(k==="pedrao"||k==="pedrinhas"?0:0.022);mat.onBeforeCompile=sh=>{sh.uniforms.uVT=uVT;sh.uniforms.uAmp={value:amp};sh.uniforms.uH={value:d.h};
    sh.vertexShader="uniform float uVT;uniform float uAmp;uniform float uH;\n"+sh.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
    {float f=transformed.y/uH;f*=f;float ph=uVT*1.7+instanceMatrix[3].x*0.21+instanceMatrix[3].z*0.17;
    transformed.x+=(sin(ph)+0.45*sin(ph*2.3+1.7))*uAmp*f;transformed.z+=cos(ph*0.8)*uAmp*0.4*f;}`)}}
  const m=new THREE.InstancedMesh(e3?geoVeg(k,d):geoCruz(d.h,d.asp),mat,d.n*4);m.frustumCulled=false;scene.add(m);VEGM[k]=m});
const ZERO=new THREE.Matrix4().makeScale(0,0,0);
const CASA_POR_BLOCO=10,ARB_POR_BLOCO=220;
const geoParede=new THREE.BoxGeometry(4,2.6,5);geoParede.translate(0,1.3,0);
const geoTelhado=new THREE.ConeGeometry(3.9,1.8,4);geoTelhado.rotateY(Math.PI/4);geoTelhado.scale(1,1,1.25);geoTelhado.translate(0,3.5,0);
const geoDeck=new THREE.BoxGeometry(2,0.25,9);geoDeck.translate(0,0.5,0);
const paredes=new THREE.InstancedMesh(geoParede,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9}),CASA_POR_BLOCO*4);
const telhados=new THREE.InstancedMesh(geoTelhado,new THREE.MeshStandardMaterial({color:0x9c3b26,roughness:0.75,flatShading:true}),CASA_POR_BLOCO*4);
const decks=new THREE.InstancedMesh(geoDeck,new THREE.MeshStandardMaterial({color:0x6e5236,roughness:1}),CASA_POR_BLOCO*4);
[paredes,telhados,decks].forEach(m=>{m.castShadow=true;m.receiveShadow=true;scene.add(m)});
const JUNCO_POR_BLOCO=420,TRONCO_POR_BLOCO=14,POSTE_POR_BLOCO=40;
const geoTora=new THREE.CylinderGeometry(0.35,0.4,5,7);geoTora.rotateZ(Math.PI/2);
const toras=new THREE.InstancedMesh(geoTora,new THREE.MeshStandardMaterial({color:0x5c432c,roughness:1}),TRONCO_POR_BLOCO*4);
const geoPoste=new THREE.CylinderGeometry(0.1,0.12,1.4,5);geoPoste.translate(0,0.7,0);
const postes=new THREE.InstancedMesh(geoPoste,new THREE.MeshStandardMaterial({color:0x6b5038,roughness:1}),POSTE_POR_BLOCO*4);
[toras,postes].forEach(m=>{m.castShadow=true;scene.add(m)});
const ESTRADA=17;
const coresParede=[0xe9e2d0,0xd8c9a8,0xf2efe6,0xc9d8d0,0xe7d2b8].map(c=>new THREE.Color(c));
const coresFolha=[0x2f5e24,0x3a6b2a,0x26501f,0x4a7a30,0x56702c,0x3d5f2e].map(c=>new THREE.Color(c));
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpS=new THREE.Vector3(),tmpP=new THREE.Vector3(),eixoY=new THREE.Vector3(0,1,0);

function desvioBase(z){for(let k=0;k<=FASES.length;k++){const zb=-FASE_INI[k]*PONTE_CADA-240;const d=Math.abs(z-zb);if(d<BZ+RAMPA+120)return (k%2?1:-1)*45*suave(BZ+RAMPA+120,BZ+40,d)}return 0}
function montarBloco(b,z0){
  b.z0=z0;
  const pos=b.mesh.geometry.attributes.position,col=b.mesh.geometry.attributes.color,mix=b.mesh.geometry.attributes.aMix;
  for(let i=0;i<pos.count;i++){
    const lx=b.lx[i],lz=pos.getZ(i);const wz=z0+lz;const wx=lx+cx(wz)*0.6+desvioBase(wz);
    pos.setX(i,lx);const y=altura(wx,wz);pos.setY(i,y);b.wx[i]=wx;
    const d=distMargem(wx,wz);
    const incl=Math.hypot(altura(wx+1,wz)-altura(wx-1,wz),altura(wx,wz+1)-altura(wx,wz-1))/2;
    const n=ruido(wx*2.3,wz*2.3)/7.4,n2=ruido(wx*0.6+50,wz*0.6)/7.4;
    let mr=0,ma=0;
    if(d<0){_c.copy(cFundo);ma=1}
    else if(d<2.4){_c.copy(cLama);ma=1}
    else if(d<5.5){_c.copy(PAL[regiaoDe(wz)].areia).lerp(cLama,0.38+0.25*n);ma=1}
    else if(Math.abs(d-ESTRADA)<1.6&&incl<0.6){_c.copy(cLama).lerp(cAreia,0.45+0.2*n);ma=1}
    else{const R=PAL[regiaoDe(wz)];_c.copy(R.grama).lerp(R.grama2,0.5+0.5*n);_c.lerp(R.seca,clamp(n2*0.8+0.08,0,0.5));_c.multiplyScalar(0.82+0.3*clamp(ruido(wx*0.27+90,wz*0.27)/7.4*0.5+0.5,0,1));
      const wB=(altura(wx,wz),_wBase);const rocha=(clamp((incl-0.32)*2.4,0,1)+clamp((y-16*R.morro)/16,0,1)*0.75*clamp(incl*1.8,0,1))*(1-wB*wB);mr=clamp(rocha*1.35,0,1);if(rocha>0)_c.lerp(n>0?R.rocha:R.rocha2,clamp(rocha,0,1));
      if(d<6)ma=(6-d)/2;
      const estr=Math.sin(y*1.7+n*2)*0.5+0.5;if(rocha>0.6&&R.morro>1.2)_c.lerp(R.areia,estr*0.25);}
    const v=0.92+((i*9301+49297)%233280)/233280*0.14;
    col.setXYZ(i,_c.r*v,_c.g*v,_c.b*v);mix.setXY(i,mr,ma);
  }
  // reposiciona x real (deslocamento segue o rio para ter terreno dos dois lados)
  for(let i=0;i<pos.count;i++)pos.setX(i,b.wx[i]);
  pos.needsUpdate=true;col.needsUpdate=true;mix.needsUpdate=true;b.mesh.geometry.computeVertexNormals();b.mesh.geometry.computeBoundingSphere();
  b.mesh.position.z=z0;
  // vegetação (sprites cruzados)
  const rg=regiaoDe(z0),Rv=PAL[rg];
  for(const k in VDEF){const d=VDEF[k],m=VEGM[k],arvore=d.h>10,w=d.w[rg];
    for(let q=0;q<d.n;q++){const idx=b.i*d.n+q;
      const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
      let dist;
      if(k==="junco")dist=hw(wz)-0.8+Math.random()*3.2;
      else if(k==="pedrinhas")dist=hw(wz)+0.5+Math.random()*14;
      else if(k==="pedrao")dist=hw(wz)+8+Math.random()*50;
      else if(k==="capim"||k==="arbusto")dist=hw(wz)+2+Math.random()*45;
      else{const ihA=ilha(wz);dist=(ihA>7&&Math.random()<0.5)?Math.random()*(ihA-4):hw(wz)+6+Math.pow(Math.random(),0.8)*90}
      const wx=cx(wz)+lado*dist;let y=altura(wx,wz);if(k==="junco")y=Math.max(-0.4,y);
      const so=SOMB_OFF[k];if(Math.random()>w||y>(arvore?32:36)||naBase(wx,wz)||(k!=="capim"&&k!=="junco"&&corrDec(wx,wz))){m.setMatrixAt(idx,ZERO);if(so!==undefined)sombrasVeg.setMatrixAt(so+idx,ZERO);continue}
      const s=(k==="junco"?0.6:0.75)+Math.random()*(arvore?0.6:0.7);
      tmpQ.setFromAxisAngle(eixoY,Math.random()*6.28);tmpP.set(wx,y-0.15,wz);tmpS.set(s*(0.9+Math.random()*0.25),s*(0.9+Math.random()*0.25),s*(0.9+Math.random()*0.25));
      if(k==="pedrao"||k==="pedrinhas")tmpS.y*=0.85;
      tmpM.compose(tmpP,tmpQ,tmpS);m.setMatrixAt(idx,tmpM);
      if(so!==undefined){const wd=d.h*d.asp*tmpS.x*(k==='pedrao'?1.1:(k==='arbusto'?0.95:0.7));tmpQ.identity();tmpP.set(wx,y+0.18,wz);tmpS.set(wd,1,wd*0.85);tmpM.compose(tmpP,tmpQ,tmpS);sombrasVeg.setMatrixAt(so+idx,tmpM)}
      const br=0.88+Math.random()*0.3;_c.setRGB(br*0.9,br*1.07,br*0.86).lerp(Rv.sol,0.12);if(Rv.tintaK>0)_c.lerp(Rv.tinta,Rv.tintaK);m.setColorAt(idx,_c)}
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  sombrasVeg.instanceMatrix.needsUpdate=true;
  for(let k=0;k<CASA_POR_BLOCO;k++){
    const idx=b.i*CASA_POR_BLOCO+k;const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const dist=hw(wz)+7+Math.random()*10;const wx=cx(wz)+lado*dist;const y=altura(wx,wz);
    const inc=Math.abs(altura(wx+3,wz)-altura(wx-3,wz));
    if(inc>3.5||Math.random()<0.35||naBase(wx,wz)){paredes.setMatrixAt(idx,ZERO);telhados.setMatrixAt(idx,ZERO);decks.setMatrixAt(idx,ZERO);continue}
    const ang=lado>0?Math.PI/2:-Math.PI/2;tmpQ.setFromAxisAngle(eixoY,ang+(Math.random()-0.5)*0.3);tmpP.set(wx,y-0.4,wz);tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ,tmpS);
    paredes.setMatrixAt(idx,tmpM);telhados.setMatrixAt(idx,tmpM);paredes.setColorAt(idx,coresParede[(Math.random()*coresParede.length)|0]);
    const dx=cx(wz)+lado*(hw(wz)-1.5);tmpQ.setFromAxisAngle(eixoY,Math.PI/2);tmpP.set(dx,-0.2,wz);tmpM.compose(tmpP,tmpQ,tmpS);decks.setMatrixAt(idx,tmpM);
  }
  for(let k=0;k<TRONCO_POR_BLOCO;k++){const idx=b.i*TRONCO_POR_BLOCO+k;const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const dist=hw(wz)+1+Math.random()*4;const wx=cx(wz)+lado*dist;const y=altura(wx,wz);
    tmpQ.setFromEuler(new THREE.Euler(0,Math.random()*6,(Math.random()-0.5)*0.2));tmpP.set(wx,y+0.2,wz);tmpS.set(0.6+Math.random()*0.6,1,1);tmpM.compose(tmpP,tmpQ,tmpS);toras.setMatrixAt(idx,tmpM)}
  for(let k=0;k<POSTE_POR_BLOCO;k++){const idx=b.i*POSTE_POR_BLOCO+k;const wz=z0-BLOCO/2+k*(BLOCO/POSTE_POR_BLOCO);const lado=b.i%2?1:-1;
    const wx=cx(wz)+lado*(hw(wz)+ESTRADA+3.2);const y=altura(wx,wz);tmpQ.identity();tmpP.set(wx,y,wz);tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ,tmpS);postes.setMatrixAt(idx,y>28||naBase(wx,wz)?ZERO:tmpM)}
  [toras,postes].forEach(m=>{m.instanceMatrix.needsUpdate=true});
  [paredes,telhados,decks].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});
}
for(let i=0;i<4;i++){
  const g=new THREE.PlaneGeometry(LARG,BLOCO,SX,SZ);g.rotateX(-Math.PI/2);
  g.setAttribute("color",new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3));
  g.setAttribute("aMix",new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
  const m=new THREE.Mesh(g,matTerra);m.receiveShadow=true;m.castShadow=false;scene.add(m);
  const b={mesh:m,i,z0:0,wx:new Float32Array(g.attributes.position.count),lx:Float32Array.from({length:g.attributes.position.count},(_,k)=>g.attributes.position.getX(k))};blocos.push(b);
}

/* ---------- nuvens ---------- */
function texNuvem(){const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  for(let i=0;i<18;i++){const x=34+Math.random()*60,y=50+Math.random()*28,r=10+Math.random()*16;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba(255,255,255,.55)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,128,128)}
  g.globalCompositeOperation="destination-in";const m=g.createRadialGradient(64,64,10,64,64,62);m.addColorStop(0,"rgba(0,0,0,1)");m.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=m;g.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c)}
const tNuvem=texNuvem(),nuvens=[];
for(let i=0;i<14;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tNuvem,transparent:true,depthWrite:false,opacity:0.85,fog:false}));
  sp.scale.set(120+Math.random()*90,50+Math.random()*30,1);sp.userData={ox:(Math.random()-0.5)*500,oz:-Math.random()*700,y:95+Math.random()*50};scene.add(sp);nuvens.push(sp)}

/* ---------- clima por região: neve, chuva com raios, brasas; estrelas à noite ---------- */
const CL={tipo:"",k:0,alvo:0,flash:0,eco:0,proxRaio:3,ex:1.16,op:0.85};
const CL_N=240,clP=new Float32Array(CL_N*3),clV=new Float32Array(CL_N*3);
for(let i=0;i<CL_N;i++){clV[i*3]=Math.random();clV[i*3+1]=0.6+Math.random()*0.8;clV[i*3+2]=Math.random()*6.28}
const clGeo=new THREE.BufferGeometry();clGeo.setAttribute("position",new THREE.BufferAttribute(clP,3));
const clMat=new THREE.PointsMaterial({size:0.6,map:texParticula(),transparent:true,depthWrite:false,opacity:0,color:0xffffff,fog:false});
clMat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace("#include <fog_vertex>","#include <fog_vertex>\n gl_PointSize=min(gl_PointSize,14.0);")};   // brasa/neve colada na câmera não vira um disco enorme (era o que travava a fase do vulcão no celular)
const clPts=new THREE.Points(clGeo,clMat);clPts.frustumCulled=false;clPts.visible=false;scene.add(clPts);
const CH_N=300,chH=new Float32Array(CH_N*3),chP=new Float32Array(CH_N*6);
const chGeo=new THREE.BufferGeometry();chGeo.setAttribute("position",new THREE.BufferAttribute(chP,3));
const chMat=new THREE.LineBasicMaterial({color:0xb4c8dc,transparent:true,opacity:0,depthWrite:false,fog:false});
const chLin=new THREE.LineSegments(chGeo,chMat);chLin.frustumCulled=false;chLin.visible=false;scene.add(chLin);
const _wrap=(v,min,span)=>min+(((v-min)%span)+span)%span;
function climaSemear(){const c=camera.position;
  for(let i=0;i<CL_N;i++){clP[i*3]=c.x+(Math.random()-0.5)*90;clP[i*3+1]=Math.random()*40;clP[i*3+2]=c.z-98+Math.random()*112}
  for(let i=0;i<CH_N;i++){chH[i*3]=c.x+(Math.random()-0.5)*90;chH[i*3+1]=Math.random()*40;chH[i*3+2]=c.z-98+Math.random()*112}}
const estrelas=(()=>{const n=650,a=new Float32Array(n*3);for(let i=0;i<n;i++){const y=0.07+Math.random()*0.93,r=Math.sqrt(1-y*y),v=Math.random()*6.2832;a[i*3]=Math.cos(v)*r*760;a[i*3+1]=y*760;a[i*3+2]=Math.sin(v)*r*760}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(a,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size:2.4,sizeAttenuation:false,color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false}));p.frustumCulled=false;p.visible=false;scene.add(p);return p})();
function atualizarClima(dt,R){
  const c=camera.position,tipo=R.clima||"",k=1-Math.exp(-1.2*dt);
  if(tipo!==CL.tipo){CL.alvo=0;if(CL.k<0.03){CL.tipo=tipo;climaSemear();
      if(tipo==="neve"){clMat.color.set(0xffffff);clMat.size=1.05;clMat.blending=THREE.NormalBlending}
      else if(tipo==="brasa"){clMat.color.set(0xff9a48);clMat.size=0.55;clMat.blending=THREE.AdditiveBlending}
      clMat.needsUpdate=true}}
  else CL.alvo=tipo?1:0;
  CL.k+=(CL.alvo-CL.k)*k;
  const on=CL.k>0.02&&!!CL.tipo,chuva=CL.tipo==="chuva";
  clPts.visible=on&&!chuva;chLin.visible=on&&chuva;
  if(on){
    if(chuva){chMat.opacity=CL.k*0.5;
      for(let i=0;i<CH_N;i++){const o=i*3;let x=chH[o]-7*dt,y=chH[o+1]-58*dt,z=chH[o+2]+10*dt;
        x=_wrap(x,c.x-45,90);y=_wrap(y,0,40);z=_wrap(z,c.z-98,112);chH[o]=x;chH[o+1]=y;chH[o+2]=z;
        const q=i*6;chP[q]=x;chP[q+1]=y;chP[q+2]=z;chP[q+3]=x+0.12;chP[q+4]=y+1.7;chP[q+5]=z-0.2}
      chGeo.attributes.position.needsUpdate=true}
    else{const brasa=CL.tipo==="brasa";clMat.opacity=CL.k*(brasa?0.95:0.9);
      for(let i=0;i<CL_N;i++){const o=i*3,fx=clV[o],fy=clV[o+1],ph=clV[o+2];
        let x=clP[o]+Math.sin(tempo*0.9+ph)*(brasa?2.2:1.4)*dt+(brasa?1.5:0.6)*dt,y=clP[o+1]+(brasa?(1.4+fy*3):-(2.2+fy*2.6))*dt,z=clP[o+2]+Math.cos(tempo*0.7+ph)*0.8*dt;
        clP[o]=_wrap(x,c.x-45,90);clP[o+1]=_wrap(y,0,40);clP[o+2]=_wrap(z,c.z-98,112)}
      clGeo.attributes.position.needsUpdate=true}
  }
  // raios (tempestade): clarão duplo na luz geral
  if(chuva&&CL.k>0.5){CL.proxRaio-=dt;if(CL.proxRaio<=0){CL.flash=1;CL.eco=0.16;CL.proxRaio=3+Math.random()*6}}
  if(CL.eco>0){CL.eco-=dt;if(CL.eco<=0)CL.flash=Math.max(CL.flash,0.85)}
  CL.flash=Math.max(0,CL.flash-dt*4.2);
  CL.ex+=(R.expo-CL.ex)*k;renderer.toneMappingExposure=CL.ex+CL.flash*1.1;
  hemi.color.lerp(R.hemiC,k);hemi.groundColor.lerp(R.hemiG,k);hemi.intensity=lerp(hemi.intensity,R.hemiI,k)+CL.flash*0.05;
  scene.fog.near+=(R.fogN-scene.fog.near)*k;scene.fog.far+=(R.fogF-scene.fog.far)*k;
  aguaU.raso.value.lerp(R.aguaR,k);aguaU.fundo.value.lerp(R.aguaF,k);
  CL.op=lerp(CL.op,R.nuvemO,k);nuvens.forEach(n=>{n.material.color.lerp(R.nuvemC,k);n.material.opacity=CL.op});
  const ae=estrelas.material;ae.opacity=lerp(ae.opacity,R.estrelas?0.95:0,k);estrelas.visible=ae.opacity>0.02;estrelas.position.copy(ceu.position);
}

/* ================= MODELOS ================= */
const matMetal=new THREE.MeshStandardMaterial({color:0x8c96a0,metalness:0.75,roughness:0.32});
const matEscuro=new THREE.MeshStandardMaterial({color:0x2c3138,metalness:0.6,roughness:0.4});
const matVidro=new THREE.MeshStandardMaterial({color:0x10202c,metalness:0.9,roughness:0.05,envMapIntensity:2});
function texCamo(base,c1,c2,seed){const W=512,H=256,c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
  let r=seed||7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  g.fillStyle=base;g.fillRect(0,0,W,H);
  for(const cor of[c1,c2])for(let i=0;i<9;i++){g.fillStyle=cor;const x=rnd()*W,y=rnd()*H;for(let j=0;j<14;j++){const rr=10+rnd()*26;for(const ox of[-W,0,W])for(const oy of[-H,0,H]){g.beginPath();g.ellipse(x+ox+(rnd()-0.5)*90,y+oy+(rnd()-0.5)*40,rr*1.6,rr,rnd()*3,0,6.29);g.fill()}}}
  g.strokeStyle="rgba(20,25,30,.35)";g.lineWidth=1;
  for(let x=0;x<W;x+=64){g.beginPath();g.moveTo(x+.5,0);g.lineTo(x+.5,H);g.stroke()}
  for(let y=0;y<H;y+=42){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke()}
  g.fillStyle="rgba(20,25,30,.28)";for(let x=0;x<W;x+=64)for(let y=0;y<H;y+=6)g.fillRect(x+3,y,1,1);
  for(let i=0;i<40;i++){g.fillStyle=`rgba(255,255,255,${rnd()*0.05})`;g.fillRect(rnd()*W,rnd()*H,20+rnd()*60,2+rnd()*6)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
const _matsJato={};
function matsJato(tipo){if(_matsJato[tipo])return _matsJato[tipo];
  const cam=tipo==="inimigo"?texCamo("#8c4a3c","#6e3328","#a66450",11):tipo==="parado"?texCamo("#6f7a5c","#545e45","#8a8f70",5):texCamo("#7f8a94","#626d78","#9ea8b0",3);
  const corpo=tipo==="inimigo"?new THREE.MeshStandardMaterial({map:cam,metalness:0.45,roughness:0.42,emissive:0x2a0c08}):tipo==="jogador"?matMetal:new THREE.MeshStandardMaterial({map:cam,metalness:0.4,roughness:0.5});
  if(tipo==="jogador"){matMetal.map=cam;matMetal.color.set(0xffffff);matMetal.metalness=0.45;matMetal.roughness=0.4;matMetal.needsUpdate=true}
  const asa=corpo.clone();asa.map=cam.clone();asa.map.repeat.set(0.22,0.22);asa.map.needsUpdate=true;if(tipo==="jogador")asa.userData.ehJogador=1;
  return(_matsJato[tipo]={corpo,asa,escuro:matEscuro,
    painel:new THREE.MeshStandardMaterial({color:0x3a4048,metalness:0.5,roughness:0.5}),
    radome:new THREE.MeshStandardMaterial({color:tipo==="inimigo"?0x3a2622:0x3e464e,metalness:0.2,roughness:0.6}),
    vidro:new THREE.MeshStandardMaterial({color:0x5f8aa6,metalness:0.35,roughness:0.08,transparent:true,opacity:0.26,depthWrite:false}),
    moldura:new THREE.MeshStandardMaterial({color:0x2a2f35,metalness:0.6,roughness:0.4}),
    bocal:new THREE.MeshStandardMaterial({color:0x4a4038,metalness:0.85,roughness:0.35}),
    missil:new THREE.MeshStandardMaterial({color:0xe8e8e4,metalness:0.3,roughness:0.5}),
    vermelho:new THREE.MeshStandardMaterial({color:0xc0302a,roughness:0.5}),
    luzV:new THREE.MeshBasicMaterial({color:0xff3030}),luzG:new THREE.MeshBasicMaterial({color:0x30ff60}),
    amarelo:new THREE.MeshStandardMaterial({color:0xffc53d,roughness:0.5})})}
let _geoEnt=null;function geoEntrada(){if(_geoEnt)return _geoEnt;const w=0.23,h=0.36,r=0.1,S=new THREE.Shape();
  S.moveTo(-w+r,-h);S.lineTo(w-r,-h);S.quadraticCurveTo(w,-h,w,-h+r);S.lineTo(w,h-r);S.quadraticCurveTo(w,h,w-r,h);S.lineTo(-w+r,h);S.quadraticCurveTo(-w,h,-w,h-r);S.lineTo(-w,-h+r);S.quadraticCurveTo(-w,-h,-w+r,-h);
  _geoEnt=new THREE.ExtrudeGeometry(S,{depth:2.8,bevelEnabled:true,bevelThickness:0.04,bevelSize:0.04,bevelSegments:2,curveSegments:4});return _geoEnt}
function criarJato(tipo){
  tipo=tipo||"jogador";const M=matsJato(tipo);
  const g=new THREE.Group();
  // fuselagem por torno (frente = -z)
  const perfil=[[0,-6.3],[0.12,-6.05],[0.3,-5.6],[0.44,-5],[0.54,-4.3],[0.62,-3.4],[0.7,-2.4],[0.78,-1.2],[0.8,0.4],[0.78,1.8],[0.72,2.9],[0.62,3.7],[0.56,4.1]];
  const fg=new THREE.LatheGeometry(perfil.map(p=>new THREE.Vector2(p[0],p[1])),28);fg.rotateX(Math.PI/2);fg.scale(1.18,0.86,1);
  const corpo=new THREE.Mesh(fg,M.corpo);g.add(corpo);
  // radome escuro do nariz
  const rg=new THREE.LatheGeometry(perfil.slice(0,4).map(p=>new THREE.Vector2(p[0]*1.01,p[1])),28);rg.rotateX(Math.PI/2);rg.scale(1.18,0.86,1);g.add(new THREE.Mesh(rg,M.radome));
  // tubo de pitot
  const pit=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.9,5),M.escuro);pit.rotation.x=Math.PI/2;pit.position.z=-6.7;g.add(pit);
  // espinha dorsal
  const esp=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.3,5.2),M.corpo);esp.position.set(0,0.62,0.9);g.add(esp);
  // canopy em bolha com moldura
  const can=new THREE.Mesh(new THREE.SphereGeometry(0.5,20,14,0,Math.PI*2,0,Math.PI/2),M.vidro);can.scale.set(0.95,1.5,2.9);can.position.set(0,0.52,-2.9);g.add(can);
  const arco=new THREE.Mesh(new THREE.TorusGeometry(0.47,0.045,6,20,Math.PI),M.moldura);arco.position.set(0,0.52,-3.15);arco.scale.set(1,1.55,1);g.add(arco);
  const arco2=arco.clone();arco2.position.z=-2.2;g.add(arco2);
  const ass=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.5,0.4),M.escuro);ass.position.set(0,0.62,-2.7);g.add(ass);
  // piloto: capacete, viseira dourada, máscara, macacão e braços até o manche
  {const mCap=new THREE.MeshStandardMaterial({color:0xc9cdd1,roughness:0.35,metalness:0.1}),mVis=new THREE.MeshStandardMaterial({color:0xb8862b,roughness:0.12,metalness:0.85}),
   mSuit=new THREE.MeshStandardMaterial({color:0x3f4a28,roughness:0.85}),mMask=new THREE.MeshStandardMaterial({color:0x22262a,roughness:0.6}),mCinto=new THREE.MeshStandardMaterial({color:0x2a2e26,roughness:0.9});
   const P=new THREE.Group();P.position.set(0,0.76,-2.78);P.scale.setScalar(1.1);
   const tor=new THREE.Mesh(new THREE.CapsuleGeometry(0.15,0.2,4,10),mSuit);tor.position.set(0,0.0,0.06);tor.scale.set(1.15,1,0.85);P.add(tor);
   const cinto=new THREE.Mesh(new THREE.BoxGeometry(0.33,0.05,0.26),mCinto);cinto.position.set(0,-0.05,0.04);P.add(cinto);
   const pesc=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.07,0.08,8),mSuit);pesc.position.set(0,0.19,0.02);P.add(pesc);
   const cab=new THREE.Mesh(new THREE.SphereGeometry(0.135,18,14),mCap);cab.position.set(0,0.31,0);cab.scale.set(1,1.06,1.12);P.add(cab);
   const vis=new THREE.Mesh(new THREE.SphereGeometry(0.14,18,12,Math.PI*0.62,Math.PI*0.76,Math.PI*0.3,Math.PI*0.34),mVis);vis.position.copy(cab.position);vis.scale.copy(cab.scale);vis.scale.multiplyScalar(1.03);vis.rotation.y=Math.PI;P.add(vis);
   const mas=new THREE.Mesh(new THREE.BoxGeometry(0.07,0.06,0.05),mMask);mas.position.set(0,0.27,-0.14);P.add(mas);
   for(const sx of[-1,1]){const br=new THREE.Mesh(new THREE.CapsuleGeometry(0.04,0.3,3,6),mSuit);br.position.set(sx*0.17,-0.03,-0.14);br.rotation.x=1.25;br.rotation.z=sx*0.12;P.add(br);
     const lu=new THREE.Mesh(new THREE.SphereGeometry(0.045,8,6),mCinto);lu.position.set(sx*0.15,-0.06,-0.3);P.add(lu)}
   const manche=new THREE.Mesh(new THREE.CylinderGeometry(0.015,0.015,0.2,5),M.escuro);manche.position.set(0,-0.08,-0.28);manche.rotation.x=0.3;P.add(manche);
   g.add(P);g.userData.piloto=P}
  // entradas de ar laterais
  for(const sx of[-1,1]){
    const ent=new THREE.Mesh(geoEntrada(),M.corpo);ent.position.set(sx*0.95,-0.08,-2.0);g.add(ent);
    const boca=new THREE.Mesh(new THREE.PlaneGeometry(0.36,0.6),M.escuro);boca.position.set(sx*0.95,-0.08,-2.03);boca.rotation.y=Math.PI;g.add(boca);
    const lab=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.08,0.5),M.corpo);lab.position.set(sx*0.95,0.3,-1.9);lab.rotation.x=0.25;g.add(lab);
  }
  // asas em flecha (trapezoidal) + LERX
  const asaS=new THREE.Shape();asaS.moveTo(0,1.4);asaS.lineTo(0.9,1.3);asaS.lineTo(4.7,-1.25);asaS.lineTo(4.75,-1.85);asaS.lineTo(0,-2.05);asaS.closePath();
  const asaG=new THREE.ExtrudeGeometry(asaS,{depth:0.08,bevelEnabled:true,bevelThickness:0.05,bevelSize:0.05,bevelSegments:1});asaG.rotateX(-Math.PI/2);
  for(const sx of[-1,1]){const a=new THREE.Mesh(asaG,M.asa);a.scale.x=sx;a.position.set(sx*0.55,-0.12,0.9);g.add(a);
    // aileron/flap
    const fl=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.06,0.32),M.painel);fl.position.set(sx*2.6,-0.1,2.85);g.add(fl);
    // trilho da ponta e míssil
    const tr=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.12,2),M.escuro);tr.position.set(sx*5.38,-0.12,2.3);g.add(tr);
    const mi=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,2.4,8),M.missil);mi.rotation.x=Math.PI/2;mi.position.set(sx*5.38,-0.24,2.1);g.add(mi);
    const mn=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.35,8),M.missil);mn.rotation.x=-Math.PI/2;mn.position.set(sx*5.38,-0.24,0.72);g.add(mn);
    for(const k of[0,1]){const ab=new THREE.Mesh(new THREE.BoxGeometry(0.02,0.24,0.22),M.missil);ab.position.set(sx*5.38,-0.24,3.1-k*1.6);g.add(ab)}
    // luz de navegação
    const lz=new THREE.Mesh(new THREE.SphereGeometry(0.07,6,4),sx<0?M.luzV:M.luzG);lz.position.set(sx*5.4,-0.06,2.2);g.add(lz);
    // pilone com bomba/tanque sob a asa
    const pil=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.3,1.2),M.painel);pil.position.set(sx*2.4,-0.35,1.4);g.add(pil);
    const tq=new THREE.Mesh(new THREE.CapsuleGeometry(0.22,1.6,4,10),M.corpo);tq.rotation.x=Math.PI/2;tq.position.set(sx*2.4,-0.7,1.3);g.add(tq);
  }
  const lerx=new THREE.Shape();lerx.moveTo(0.6,2.2);lerx.lineTo(0.6,0);lerx.lineTo(1.3,0);lerx.closePath();
  const lg=new THREE.ExtrudeGeometry(lerx,{depth:0.06,bevelEnabled:false});lg.rotateX(-Math.PI/2);
  for(const sx of[-1,1]){const l=new THREE.Mesh(lg,M.asa);l.scale.x=sx;l.position.set(0,0.05,-0.4);g.add(l)}
  // estabilizadores horizontais
  const estS=new THREE.Shape();estS.moveTo(0,0.7);estS.lineTo(2.2,-0.4);estS.lineTo(2.2,-0.95);estS.lineTo(0,-0.85);estS.closePath();
  const estG=new THREE.ExtrudeGeometry(estS,{depth:0.06,bevelEnabled:true,bevelThickness:0.03,bevelSize:0.03,bevelSegments:1});estG.rotateX(-Math.PI/2);
  for(const sx of[-1,1]){const e=new THREE.Mesh(estG,M.asa);e.scale.x=sx;e.position.set(sx*0.5,-0.05,3.6);g.add(e)}
  // dois lemes inclinados para fora
  const lemeS=new THREE.Shape();lemeS.moveTo(0,0);lemeS.lineTo(2.3,0);lemeS.lineTo(2.05,2.1);lemeS.lineTo(1.25,2.1);lemeS.closePath();
  const lemeG=new THREE.ExtrudeGeometry(lemeS,{depth:0.07,bevelEnabled:true,bevelThickness:0.03,bevelSize:0.03,bevelSegments:1});
  for(const sx of[-1,1]){const l=new THREE.Mesh(lemeG,M.asa);l.rotation.y=-Math.PI/2;l.rotation.z=0;const piv=new THREE.Group();piv.add(l);piv.rotation.z=-sx*0.38;piv.position.set(sx*0.62,0.45,1.75);g.add(piv);
    const ponta=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.12,0.9),M.escuro);ponta.position.set(0.04,2.12,1.65);piv.add(ponta);
    const faixa=new THREE.Mesh(new THREE.BoxGeometry(0.11,0.2,0.8),M.amarelo);faixa.position.set(0.04,1.7,1.5);piv.add(faixa)}
  // dois bocais com pétalas
  for(const sx of[-0.42,0.42]){const bo=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.36,0.9,16,1,true),M.bocal);bo.rotation.x=Math.PI/2;bo.position.set(sx,0,4.45);bo.material.side=THREE.DoubleSide;g.add(bo);
    const ani=new THREE.Mesh(new THREE.TorusGeometry(0.39,0.05,6,16),M.escuro);ani.position.set(sx,0,4.9);g.add(ani);
    const fundo=new THREE.Mesh(new THREE.CircleGeometry(0.34,16),new THREE.MeshBasicMaterial({color:0xff7a2a}));fundo.position.set(sx,0,4.3);g.add(fundo)}
  const chama=new THREE.Group();chama.rotation.x=Math.PI/2;chama.position.z=4.9;
  const matCh=new THREE.MeshBasicMaterial({color:0xffa04a,transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false});
  const matCh2=new THREE.MeshBasicMaterial({color:0x7ab8ff,transparent:true,opacity:0.7,blending:THREE.AdditiveBlending,depthWrite:false});
  for(const sx of[-0.42,0.42]){const c=new THREE.Mesh(new THREE.ConeGeometry(0.32,2.2,12),matCh);c.position.set(sx,1.1,0);chama.add(c);
    const c2=new THREE.Mesh(new THREE.ConeGeometry(0.2,1.1,10),matCh2);c2.position.set(sx,0.55,0);chama.add(c2)}
  g.add(chama);g.userData.chama=chama;
  // detalhes: antenas, insígnia, número, luz anticolisão, sonda
  const ant=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.35,0.25),M.escuro);ant.position.set(0,0.95,-0.6);ant.rotation.x=-0.3;g.add(ant);
  const ant2=ant.clone();ant2.position.set(0,-0.75,0.4);ant2.rotation.x=0.3;g.add(ant2);
  const bea=new THREE.Mesh(new THREE.SphereGeometry(0.08,6,4),M.luzV);bea.position.set(0,0.95,1.6);g.add(bea);
  const ins=new THREE.Mesh(new THREE.CircleGeometry(0.42,24),new THREE.MeshBasicMaterial({map:texInsignia(tipo==="inimigo")}));ins.rotation.x=-Math.PI/2;
  for(const sx of[-1,1]){const i2=ins.clone();i2.position.set(sx*3.3,0.04,1.9);g.add(i2)}
  const ventral=new THREE.Mesh(new THREE.BoxGeometry(0.8,0.2,3),M.painel);ventral.position.set(0,-0.72,0.6);g.add(ventral);
  g.traverse(o=>{if(o.isMesh&&o.material.blending!==THREE.AdditiveBlending){o.castShadow=true}});
  return g;
}
const _ins={};function texInsignia(ini){const k=ini?1:0;if(_ins[k])return _ins[k];const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");
  g.fillStyle=ini?"#1a1a1a":"#1b5e20";g.beginPath();g.arc(32,32,31,0,6.29);g.fill();g.fillStyle=ini?"#d8352a":"#ffd23d";g.beginPath();
  for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*0.8;g.lineTo(32+Math.cos(a)*24,32+Math.sin(a)*24)}g.fill();
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return(_ins[k]=t)}
const texEspuma=(()=>{const c=document.createElement("canvas");c.width=64;c.height=256;const g=c.getContext("2d");
  for(let i=0;i<500;i++){const y=Math.random()*256,spread=4+y*0.11,x=32+(Math.random()-0.5)*2*spread;const a=(1-y/256)*0.5;g.fillStyle=`rgba(255,255,255,${a})`;g.beginPath();g.arc(x,y,1+Math.random()*2.5,0,6.29);g.fill()}
  return new THREE.CanvasTexture(c)})();
let _numB=null;function texNumeroBarco(){if(_numB)return _numB;const c=document.createElement("canvas");c.width=128;c.height=48;const g=c.getContext("2d");g.fillStyle="#f2f2f2";g.font="bold 38px sans-serif";g.textAlign="center";g.fillText("P-21",64,40);_numB=new THREE.CanvasTexture(c);_numB.encoding=THREE.sRGBEncoding;return _numB}
/* ---------- utilitários de modelagem: seções (loft) e fusão de peças ---------- */
function loft(S,n,opt){opt=opt||{};const m=S.length,P=[],I=[];
  for(let i=0;i<m;i++){const s=S[i],cy=(s.yT+s.yB)/2,ry=(s.yT-s.yB)/2,e=2/(s.p||2.4);
    for(let j=0;j<n;j++){const a=j/n*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
      const sx=Math.sign(ca)*Math.pow(Math.abs(ca),e),sy=Math.sign(sa)*Math.pow(Math.abs(sa),e);
      P.push(sx*((sa<0&&s.rxB!==undefined)?s.rxB:s.rx)+(s.dx||0),cy+sy*ry,s.z)}}
  for(let i=0;i<m-1;i++)for(let j=0;j<n;j++){const j2=(j+1)%n,a=i*n+j,b=i*n+j2,c=(i+1)*n+j,d=(i+1)*n+j2;I.push(a,b,c,b,d,c)}
  const cap=(i,inv)=>{const s=S[i],c=P.length/3;P.push(s.dx||0,(s.yT+s.yB)/2,s.z);for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;inv?I.push(c,b,a):I.push(c,a,b)}};
  if(opt.capIni)cap(0,false);if(opt.capFim)cap(m-1,true);
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(P,3));
  const uv=[];for(let i=0;i<m;i++)for(let j=0;j<n;j++)uv.push(j/n*2,i/(m-1)*3);for(let k=P.length/3-m*n;k>0;k--)uv.push(0.5,0.5);
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();
  if(opt.cor){const N=g.attributes.normal,C=[];for(let k=0;k<P.length/3;k++){const c=opt.cor(P[k*3],P[k*3+1],P[k*3+2],N.getX(k),N.getY(k),N.getZ(k),k);C.push(c[0],c[1],c[2])}g.setAttribute("color",new THREE.Float32BufferAttribute(C,3))}
  return g}
// agrupa peças estáticas por material: poucos draw calls por modelo
function montador(){const L=new Map(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),V=new THREE.Vector3(),S=new THREE.Vector3();
  return{add(geo,mat,p,r,s){let l=L.get(mat);if(!l){l=[];L.set(mat,l)}const g=geo.index?geo.toNonIndexed():geo.clone();
      E.set((r&&r[0])||0,(r&&r[1])||0,(r&&r[2])||0);Q.setFromEuler(E);V.set(p[0],p[1],p[2]);if(typeof s==="number")S.set(s,s,s);else if(s)S.set(s[0],s[1],s[2]);else S.set(1,1,1);
      M.compose(V,Q,S);g.applyMatrix4(M);l.push(g)},
    fim(grupo){for(const[mat,l]of L){let n=0;for(const g of l)n+=g.attributes.position.count;
      const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
      for(const g of l){P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count}
      const G=new THREE.BufferGeometry();G.setAttribute("position",new THREE.BufferAttribute(P,3));G.setAttribute("normal",new THREE.BufferAttribute(N,3));G.setAttribute("uv",new THREE.BufferAttribute(U,2));
      const me=new THREE.Mesh(G,mat);me.castShadow=true;grupo.add(me)}}}}
const matVidroC=new THREE.MeshStandardMaterial({color:0x5f93ad,metalness:0.25,roughness:0.08,transparent:true,opacity:0.78});
const _hm={};function matsHeli(){if(_hm.ok)return _hm;const cam=texCamo("#5d6a4b","#434d36","#76805a",21);cam.repeat.set(1,1);
  return Object.assign(_hm,{ok:1,
    corpo:new THREE.MeshStandardMaterial({map:cam,metalness:0.3,roughness:0.5}),
    escuro:new THREE.MeshStandardMaterial({color:0x23282d,metalness:0.55,roughness:0.45}),
    cinza:new THREE.MeshStandardMaterial({color:0x6c757c,metalness:0.5,roughness:0.4}),
    branco:new THREE.MeshStandardMaterial({color:0xe9ebe6,roughness:0.5}),
    vermelho:new THREE.MeshStandardMaterial({color:0xc8372b,roughness:0.5}),
    ponta:new THREE.MeshStandardMaterial({color:0xdcdcd0,roughness:0.5}),
    borracha:new THREE.MeshStandardMaterial({color:0x15171a,roughness:0.9}),
    sensor:new THREE.MeshStandardMaterial({color:0x0e1114,metalness:0.7,roughness:0.25})})}
function criarHeli(){
  const g=new THREE.Group(),H=matsHeli(),mt=montador();
  // fuselagem: seções (frente = -z), cabine em degraus, tronco largo, cauda afinando
  const fus=loft([
    {z:-3.55,rx:0.10,yT:0.05,yB:-0.30,p:2.2},{z:-3.2,rx:0.38,yT:0.30,yB:-0.52,p:2.4},{z:-2.6,rx:0.60,yT:0.55,yB:-0.74,p:2.5},
    {z:-1.8,rx:0.66,yT:0.62,yB:-0.82,p:2.6},{z:-1.0,rx:0.62,yT:0.90,yB:-0.80,p:2.7},{z:-0.2,rx:0.68,yT:1.12,yB:-0.78,p:2.8},
    {z:0.8,rx:0.78,yT:1.22,yB:-0.74,p:3.0},{z:1.9,rx:0.74,yT:1.12,yB:-0.62,p:3.0},{z:3.0,rx:0.52,yT:0.86,yB:-0.34,p:2.8},
    {z:4.2,rx:0.30,yT:0.60,yB:-0.08,p:2.6},{z:5.6,rx:0.20,yT:0.52,yB:0.06,p:2.4},{z:7.0,rx:0.14,yT:0.50,yB:0.14,p:2.3},{z:7.35,rx:0.10,yT:0.50,yB:0.16,p:2.2}
  ],18,{capFim:true});
  const fm=new THREE.Mesh(fus,H.corpo);fm.castShadow=true;g.add(fm);
  // cúpulas de vidro (artilheiro à frente, piloto atrás e mais alto)
  mt.add(new THREE.SphereGeometry(1,16,12),matVidroC,[0,0.62,-2.55],[0.12,0,0],[0.50,0.42,0.85]);
  mt.add(new THREE.SphereGeometry(1,16,12),matVidroC,[0,0.98,-0.95],[0.06,0,0],[0.52,0.46,0.95]);
  // sensor eletro-óptico no nariz e canhão sob o queixo
  mt.add(new THREE.SphereGeometry(0.3,12,10),H.sensor,[0,0.18,-3.28]);mt.add(new THREE.CylinderGeometry(0.1,0.1,0.14,10),H.escuro,[0,0.2,-3.55],[Math.PI/2,0,0]);
  mt.add(new THREE.BoxGeometry(0.5,0.34,0.9),H.escuro,[0,-0.9,-2.35]);mt.add(new THREE.CylinderGeometry(0.055,0.055,1.5,8),H.cinza,[0,-0.92,-3.3],[Math.PI/2,0,0]);
  mt.add(new THREE.CylinderGeometry(0.075,0.075,0.22,8),H.escuro,[0,-0.92,-4.0],[Math.PI/2,0,0]);
  // motores com entradas de ar e escapamentos
  for(const sx of[-1,1]){
    mt.add(new THREE.CylinderGeometry(0.42,0.46,2.5,14),H.corpo,[sx*0.82,1.2,1.45],[Math.PI/2,0,0]);
    mt.add(new THREE.CylinderGeometry(0.36,0.36,0.1,14),H.sensor,[sx*0.82,1.2,0.16],[Math.PI/2,0,0]);
    mt.add(new THREE.CylinderGeometry(0.30,0.34,0.5,12),H.escuro,[sx*0.82,1.2,2.9],[Math.PI/2,0,0]);
    mt.add(new THREE.CylinderGeometry(0.2,0.22,0.12,12),new THREE.MeshStandardMaterial({color:0x3a1d10,roughness:0.9}),[sx*0.82,1.2,3.18],[Math.PI/2,0,0]);
    mt.add(new THREE.BoxGeometry(0.5,0.08,1.3),H.corpo,[sx*0.5,1.1,0.2]); // carenagem entre motor e fuselagem
  }
  mt.add(new THREE.BoxGeometry(1.1,0.5,1.4),H.corpo,[0,1.3,0.6]);
  // asas curtas com casulos de foguetes e mísseis
  for(const sx of[-1,1]){
    mt.add(new THREE.BoxGeometry(1.9,0.09,0.9),H.corpo,[sx*1.55,-0.12,-0.1],[0,sx*0.05,sx*-0.05]);
    mt.add(new THREE.BoxGeometry(0.08,0.35,0.7),H.corpo,[sx*2.55,0.0,-0.1]);
    for(const [px_,py_] of[[1.55,-0.5],[2.25,-0.4]]){
      mt.add(new THREE.CylinderGeometry(0.22,0.22,1.45,14),H.cinza,[sx*px_,py_,-0.15],[Math.PI/2,0,0]);
      mt.add(new THREE.CylinderGeometry(0.2,0.2,0.1,14),H.escuro,[sx*px_,py_,-0.9],[Math.PI/2,0,0]);
      for(let k=0;k<6;k++){const a=k/6*6.283;mt.add(new THREE.CylinderGeometry(0.035,0.035,0.08,5),H.ponta,[sx*px_+Math.cos(a)*0.13,py_+Math.sin(a)*0.13,-0.97],[Math.PI/2,0,0])}
      mt.add(new THREE.BoxGeometry(0.06,0.18,0.5),H.escuro,[sx*px_,py_+0.22,-0.1]);
    }
    mt.add(new THREE.CylinderGeometry(0.075,0.075,1.5,8),H.branco,[sx*2.62,-0.32,-0.1],[Math.PI/2,0,0]);
    mt.add(new THREE.ConeGeometry(0.075,0.3,8),H.vermelho,[sx*2.62,-0.32,-0.98],[-Math.PI/2,0,0]);
    mt.add(new THREE.BoxGeometry(0.28,0.02,0.22),H.escuro,[sx*2.62,-0.32,0.52]);mt.add(new THREE.BoxGeometry(0.02,0.28,0.22),H.escuro,[sx*2.62,-0.32,0.52]);
  }
  // cauda: deriva vertical com ponta vermelha, estabilizador, rotor de cauda
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(1.0,0);sh.lineTo(0.55,1.7);sh.lineTo(0.18,1.7);sh.closePath();
  const deriva=new THREE.ExtrudeGeometry(sh,{depth:0.1,bevelEnabled:true,bevelThickness:0.02,bevelSize:0.02,bevelSegments:1});deriva.rotateY(Math.PI/2);deriva.translate(-0.05,0,5.95);
  mt.add(deriva,H.corpo,[0,0.4,1.0]);mt.add(new THREE.BoxGeometry(0.11,0.36,0.5),H.vermelho,[0,2.02,7.15],[0.35,0,0]);
  mt.add(new THREE.BoxGeometry(2.3,0.07,0.65),H.corpo,[0,0.62,6.5]);for(const sx of[-1,1])mt.add(new THREE.BoxGeometry(0.06,0.35,0.65),H.corpo,[sx*1.15,0.62,6.5]);
  mt.add(new THREE.CylinderGeometry(0.2,0.2,0.4,10),H.escuro,[0.2,1.0,7.25],[0,0,Math.PI/2]);
  // trem de pouso: duas rodas principais com amortecedores e roda de cauda
  for(const sx of[-1,1]){mt.add(new THREE.CylinderGeometry(0.06,0.07,1.0,6),H.cinza,[sx*0.85,-1.1,0.5],[0,0,sx*0.22]);
    mt.add(new THREE.CylinderGeometry(0.3,0.3,0.2,14),H.borracha,[sx*1.08,-1.62,0.5],[0,0,Math.PI/2]);mt.add(new THREE.CylinderGeometry(0.13,0.13,0.24,10),H.cinza,[sx*1.08,-1.62,0.5],[0,0,Math.PI/2])}
  mt.add(new THREE.CylinderGeometry(0.04,0.04,0.7,6),H.cinza,[0,-0.15,6.6],[0.2,0,0]);mt.add(new THREE.CylinderGeometry(0.16,0.16,0.12,10),H.borracha,[0,-0.5,6.7],[0,0,Math.PI/2]);
  // antenas, tubo pitot e luzes
  mt.add(new THREE.CylinderGeometry(0.012,0.02,0.7,4),H.escuro,[0.3,0.85,3.4]);mt.add(new THREE.CylinderGeometry(0.012,0.02,0.7,4),H.escuro,[-0.25,-0.9,2.0]);
  mt.add(new THREE.CylinderGeometry(0.02,0.02,0.5,5),H.escuro,[0.45,0.15,-3.0],[Math.PI/2,0,0]);
  mt.add(new THREE.SphereGeometry(0.09,8,6),new THREE.MeshBasicMaterial({color:0x40ff60}),[1.0,0.1,-1.7]);mt.add(new THREE.SphereGeometry(0.09,8,6),new THREE.MeshBasicMaterial({color:0xff3030}),[-1.0,0.1,-1.7]);
  // faixas e marcações de alerta na fuselagem e estrela
  mt.add(new THREE.BoxGeometry(0.02,0.18,0.9),H.vermelho,[0.80,0.95,1.2]);mt.add(new THREE.BoxGeometry(0.02,0.18,0.9),H.vermelho,[-0.80,0.95,1.2]);
  mt.fim(g);
  for(const sx of[-1,1]){const ins=new THREE.Mesh(new THREE.CircleGeometry(0.34,24),new THREE.MeshBasicMaterial({map:texInsignia(true)}));ins.position.set(sx*0.715,0.34,0.15);ins.rotation.y=sx*Math.PI/2;g.add(ins)}
  // rotor principal: mastro, cubo e 4 pás com pontas claras
  const mastro=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.2,0.8,10),H.escuro);mastro.position.set(0,1.85,0.6);mastro.castShadow=true;g.add(mastro);
  const rotor=new THREE.Group();rotor.position.set(0,2.3,0.6);g.add(rotor);
  rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28,0.28,0.18,12),H.escuro));
  for(let i=0;i<4;i++){const h=new THREE.Group();h.rotation.y=i*Math.PI/2;
    const pa=new THREE.Mesh(new THREE.BoxGeometry(5.5,0.05,0.34),H.escuro);pa.position.x=3.05;pa.rotation.x=0.07;pa.castShadow=true;h.add(pa);
    const pt=new THREE.Mesh(new THREE.BoxGeometry(0.7,0.052,0.35),H.ponta);pt.position.x=5.55;pt.rotation.x=0.07;h.add(pt);
    const cb=new THREE.Mesh(new THREE.BoxGeometry(0.5,0.06,0.3),H.cinza);cb.position.x=0.55;h.add(cb);rotor.add(h)}
  const disco=new THREE.Mesh(new THREE.CircleGeometry(5.8,40),new THREE.MeshBasicMaterial({color:0x1a1c1e,transparent:true,opacity:0.13,depthWrite:false,side:THREE.DoubleSide}));disco.rotation.x=-Math.PI/2;rotor.add(disco);
  g.userData.rotor=rotor;
  const rotT=new THREE.Group();rotT.position.set(0.32,1.0,7.25);g.add(rotT);
  for(let i=0;i<2;i++){const pt=new THREE.Mesh(new THREE.BoxGeometry(0.05,1.5,0.17),H.escuro);pt.rotation.x=i*Math.PI/2;rotT.add(pt)}
  g.userData.rotT=rotT;
  const luz=new THREE.Mesh(new THREE.SphereGeometry(0.12,8,6),new THREE.MeshBasicMaterial({color:0xff2020}));luz.position.set(0,-0.9,1.6);g.add(luz);g.userData.luz=luz;
  g.scale.setScalar(0.95);return g;
}
const _bm={};function matsBarco(){if(_bm.ok)return _bm;
  const cv=document.createElement("canvas");cv.width=256;cv.height=256;const c=cv.getContext("2d");c.fillStyle="#8d8a7a";c.fillRect(0,0,256,256);
  for(let i=0;i<2200;i++){c.fillStyle=`rgba(${Math.random()<0.5?20:230},${Math.random()<0.5?20:230},${Math.random()<0.5?20:225},0.06)`;c.fillRect(Math.random()*256,Math.random()*256,3,3)}
  c.strokeStyle="rgba(25,25,25,.25)";for(let x=0;x<256;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x+16,256);c.stroke()}
  const conv=new THREE.CanvasTexture(cv);conv.wrapS=conv.wrapT=THREE.RepeatWrapping;conv.encoding=THREE.sRGBEncoding;
  return Object.assign(_bm,{ok:1,
    casco:new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.55,metalness:0.25}),
    conves:new THREE.MeshStandardMaterial({map:conv,roughness:0.9}),
    cinza:new THREE.MeshStandardMaterial({color:0x838e95,roughness:0.5,metalness:0.3}),
    cinzaE:new THREE.MeshStandardMaterial({color:0x6b757c,roughness:0.5,metalness:0.35}),
    escuro:new THREE.MeshStandardMaterial({color:0x252a2f,roughness:0.5,metalness:0.55}),
    laranja:new THREE.MeshStandardMaterial({color:0xf0701c,roughness:0.55}),
    branco:new THREE.MeshStandardMaterial({color:0xe8eae6,roughness:0.5}),
    verde:new THREE.MeshStandardMaterial({color:0x4f5d44,roughness:0.6,metalness:0.2})})}
function criarBarco(){
  const g=new THREE.Group(),B=matsBarco(),mt=montador();
  // casco em seções: proa afiada e inclinada, bordas de convés, fundo em V, popa reta
  const cc=(x,y,z,nx,ny,nz,k)=>{const h=Math.sin(k*12.9898)*43758.5453;const r=h-Math.floor(h);
    if(ny>0.82&&y>0.9)return[0.42+r*0.05,0.40+r*0.05,0.35+r*0.04]; // convés
    if(y<0.05)return[0.40+r*0.04,0.15,0.13]; // fundo (anti-incrustante)
    if(y<0.22)return[0.82,0.80,0.74]; // faixa de linha d'água
    const v=0.9+r*0.1;return[0.33*v,0.39*v,0.43*v]}; // costado cinza naval
  const cascoG=loft([
    {z:-6.3,rx:0.02,rxB:0.02,yT:1.9,yB:0.45,p:3},{z:-5.6,rx:0.30,rxB:0.14,yT:1.62,yB:0.05,p:3.2},{z:-4.5,rx:0.85,rxB:0.40,yT:1.38,yB:-0.28,p:3.4},
    {z:-3.0,rx:1.40,rxB:0.70,yT:1.2,yB:-0.42,p:3.6},{z:-1.0,rx:1.70,rxB:0.88,yT:1.14,yB:-0.46,p:3.6},{z:2.0,rx:1.76,rxB:0.92,yT:1.12,yB:-0.46,p:3.6},
    {z:4.0,rx:1.62,rxB:0.85,yT:1.10,yB:-0.36,p:3.6},{z:5.0,rx:1.45,rxB:0.78,yT:1.10,yB:-0.28,p:3.6}],28,{capFim:true,cor:cc});
  const hull=new THREE.Mesh(cascoG,B.casco);hull.castShadow=true;g.add(hull);
  // superestrutura em degraus com janelas
  mt.add(new THREE.BoxGeometry(2.7,0.95,3.6),B.cinza,[0,1.62,0.9]);
  mt.add(new THREE.BoxGeometry(2.1,0.2,2.2),B.cinzaE,[0,2.27,0.4]);
  const ponte=loft([{z:-0.95,rx:0.74,yT:2.55,yB:2.1,p:8},{z:-0.55,rx:1.0,yT:3.1,yB:2.1,p:8},{z:1.2,rx:1.02,yT:3.12,yB:2.1,p:8},{z:1.3,rx:0.98,yT:3.1,yB:2.1,p:8}],16,{capIni:true,capFim:true});
  const pm=new THREE.Mesh(ponte,B.cinza);pm.castShadow=true;g.add(pm);
  mt.add(new THREE.BoxGeometry(1.8,0.42,0.06),matVidroC,[0,2.82,-0.76],[-0.5,0,0]);
  for(const sx of[-1,1]){mt.add(new THREE.BoxGeometry(0.06,0.4,1.5),matVidroC,[sx*1.015,2.8,0.3]);for(let k=0;k<3;k++)mt.add(new THREE.BoxGeometry(0.05,0.3,0.45),matVidroC,[sx*1.385,1.75,0.0+k*1.0])}
  mt.add(new THREE.BoxGeometry(2.4,0.06,2.0),B.cinzaE,[0,3.15,0.25]);
  // chaminé, mastro com antenas, radar giratório
  mt.add(new THREE.CylinderGeometry(0.34,0.42,1.0,12),B.cinzaE,[0,3.6,2.15],[0.18,0,0]);mt.add(new THREE.CylinderGeometry(0.36,0.36,0.14,12),B.escuro,[0,4.13,2.27],[0.18,0,0]);
  mt.add(new THREE.CylinderGeometry(0.06,0.09,2.4,8),B.escuro,[0,4.5,0.55]);mt.add(new THREE.BoxGeometry(1.6,0.05,0.05),B.escuro,[0,4.1,0.55]);mt.add(new THREE.BoxGeometry(1.0,0.05,0.05),B.escuro,[0,4.75,0.55]);
  mt.add(new THREE.CylinderGeometry(0.015,0.02,1.4,4),B.escuro,[0.6,3.9,1.2]);mt.add(new THREE.CylinderGeometry(0.015,0.02,1.2,4),B.escuro,[-0.7,3.8,1.4]);
  const radar=new THREE.Group();radar.position.set(0,5.78,0.55);g.add(radar);
  const ant=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.2,0.1),B.cinzaE);ant.position.y=0.18;radar.add(ant);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,0.3,8),B.escuro);radar.add(base);g.userData.radar=radar;
  // canhão de proa facetado com cano e freio de boca
  mt.add(new THREE.CylinderGeometry(0.8,0.95,0.4,8),B.cinzaE,[0,1.35,-3.3]);
  mt.add(new THREE.BoxGeometry(1.1,0.62,1.35),B.verde,[0,1.8,-3.25],[0,0,0]);mt.add(new THREE.BoxGeometry(1.0,0.2,0.9),B.verde,[0,2.2,-3.0],[-0.4,0,0]);
  mt.add(new THREE.CylinderGeometry(0.075,0.09,2.1,8),B.escuro,[0,1.82,-4.55],[Math.PI/2+0.06,0,0]);mt.add(new THREE.CylinderGeometry(0.12,0.12,0.28,8),B.escuro,[0,1.86,-5.55],[Math.PI/2,0,0]);
  // lançadores de mísseis (4 tubos cada) e rack na popa
  for(const sx of[-1,1]){mt.add(new THREE.BoxGeometry(0.62,0.5,1.9),B.verde,[sx*0.8,1.62,3.0],[-0.28,0,0]);
    for(let a=0;a<2;a++)for(let b=0;b<2;b++)mt.add(new THREE.CylinderGeometry(0.11,0.11,0.06,10),B.escuro,[sx*0.8+(a-0.5)*0.28,1.62+0.2+(b-0.5)*0.2-0.45,3.95-0.45],[Math.PI/2-0.28,0,0])}
  // canhão rápido de popa em cúpula
  mt.add(new THREE.SphereGeometry(0.5,12,8,0,6.283,0,Math.PI/2),B.branco,[0,1.18,4.2]);mt.add(new THREE.CylinderGeometry(0.04,0.04,0.9,6),B.escuro,[0,1.45,3.7],[Math.PI/2,0,0]);
  // balsa salva-vidas, boias e escada
  for(const sx of[-1,1]){mt.add(new THREE.CylinderGeometry(0.26,0.26,1.2,12),B.laranja,[sx*1.18,2.15,1.3],[Math.PI/2,0,0]);mt.add(new THREE.TorusGeometry(0.3,0.08,6,14),B.laranja,[sx*1.4,1.62,-1.6],[0,Math.PI/2,0])}
  // guarda-corpo contínuo + balaústres
  for(const sx of[-1,1]){mt.add(new THREE.BoxGeometry(0.035,0.035,7.4),B.branco,[sx*1.58,1.85,1.4]);mt.add(new THREE.BoxGeometry(0.03,0.03,7.4),B.branco,[sx*1.58,1.55,1.4]);
    for(let z=-2.2;z<=5.0;z+=0.9)mt.add(new THREE.CylinderGeometry(0.022,0.022,0.72,4),B.branco,[sx*1.58,1.46,z])}
  // cabos, bitas, âncora e pequenas caixas
  for(const [x,z] of[[-1.1,-1.7],[1.1,-1.7],[-1.2,4.6],[1.2,4.6]])mt.add(new THREE.CylinderGeometry(0.1,0.13,0.28,8),B.escuro,[x,1.27,z]);
  mt.add(new THREE.BoxGeometry(0.14,0.5,0.4),B.escuro,[0.98,1.2,-4.5],[0,0.3,0.2]);
  for(const [x,z] of[[-0.7,4.5],[0.7,4.6]])mt.add(new THREE.BoxGeometry(0.5,0.4,0.5),B.verde,[x,1.32,z]);
  mt.fim(g);
  // convés com antiderrapante (plano com textura) e números do casco nos dois lados
  B.conves.map.repeat.set(2,6);const dk=new THREE.Mesh(new THREE.PlaneGeometry(2.6,10.5),B.conves);dk.rotation.x=-Math.PI/2;dk.position.set(0,1.135,-0.5);g.add(dk);
  for(const sx of[-1,1]){const plc=new THREE.Mesh(new THREE.PlaneGeometry(1.3,0.5),new THREE.MeshBasicMaterial({map:texNumeroBarco(),transparent:true}));plc.position.set(sx*1.74,0.7,-2.4);plc.rotation.y=sx*Math.PI/2;g.add(plc)}
  const bd=new THREE.Mesh(new THREE.PlaneGeometry(0.8,0.5),new THREE.MeshStandardMaterial({color:0x2a7a3a,side:THREE.DoubleSide}));bd.position.set(0.45,4.9,0.55);g.add(bd);
  // esteira de popa + espuma da proa (um grupo, ligado/desligado quando o barco anda)
  const est=new THREE.Group();
  const es=new THREE.Mesh(new THREE.PlaneGeometry(5,16),new THREE.MeshBasicMaterial({map:texEspuma,transparent:true,depthWrite:false,opacity:0.9}));es.rotation.x=-Math.PI/2;es.position.set(0,0.08,12.5);est.add(es);
  for(const sx of[-1,1]){const pr=new THREE.Mesh(new THREE.PlaneGeometry(2.2,7),new THREE.MeshBasicMaterial({map:texEspuma,transparent:true,depthWrite:false,opacity:0.85}));pr.rotation.x=-Math.PI/2;pr.rotation.z=sx*0.2;pr.position.set(sx*1.5,0.09,-1.6);est.add(pr)}
  g.add(est);g.userData.esteira=est;
  return g;
}
function criarCanhao(){
  const g=new THREE.Group();
  const conc=new THREE.MeshStandardMaterial({color:0x8a8578,roughness:0.95,map:texRep("concreto",3,1)});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(2.4,3.1,1.7,10),conc);base.position.y=0.85;g.add(base);
  const matSaco=new THREE.MeshStandardMaterial({color:0x7d6a45,roughness:1});
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const saco=new THREE.Mesh(new THREE.SphereGeometry(0.62,8,6),matSaco);
    saco.scale.set(1.25,0.55,0.8);saco.position.set(Math.cos(a)*2.95,0.38+(i%2)*0.34,Math.sin(a)*2.95);saco.rotation.y=-a;g.add(saco)}
  const torre=new THREE.Group();torre.position.y=1.7;g.add(torre);
  const cup=new THREE.Mesh(new THREE.SphereGeometry(1.55,16,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x55663c,roughness:0.55,metalness:0.35}));torre.add(cup);
  const anel=new THREE.Mesh(new THREE.TorusGeometry(1.55,0.13,8,20),matEscuro);anel.rotation.x=Math.PI/2;anel.position.y=0.06;torre.add(anel);
  for(const sx of[-0.42,0.42]){const cano=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.22,3.9,10),matEscuro);
    cano.rotation.x=Math.PI/2-0.32;cano.position.set(sx,0.85,-1.85);torre.add(cano);
    const freio=new THREE.Mesh(new THREE.CylinderGeometry(0.26,0.26,0.4,10),matEscuro);
    freio.rotation.x=Math.PI/2-0.32;freio.position.set(sx,1.47,-3.62);torre.add(freio)}
  const boca=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),new THREE.MeshBasicMaterial({color:0xffb04a}));boca.position.set(0,1.15,-3.3);boca.visible=false;torre.add(boca);
  g.userData.torre=torre;g.userData.boca=boca;
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
const geoProj=new THREE.SphereGeometry(0.55,10,8);
const matProj=new THREE.MeshBasicMaterial({color:0xffa23a});
const texBrilho=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"rgba(255,220,150,1)");r.addColorStop(0.3,"rgba(255,140,40,.7)");r.addColorStop(1,"rgba(255,80,0,0)");g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const matBrilho=new THREE.SpriteMaterial({map:texBrilho,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
let projs=[];
let _tt="",_td=100,_abAnt=false;
function disparar(origem,cad){
  // mira na posição futura do avião
  const V=36+difDe(pz)*2.2;let alvo=new THREE.Vector3(px,ALT,pz);let T=0;
  for(let k=0;k<3;k++){T=origem.distanceTo(alvo)/V;alvo.set(cx(pz-vel*T)+ofs,ALT,pz-vel*T)}
  const v=alvo.clone().sub(origem).normalize().multiplyScalar(V);
  const m=new THREE.Mesh(geoProj,matProj);m.position.copy(origem);const sp=new THREE.Sprite(matBrilho);sp.scale.set(4,4,1);m.add(sp);scene.add(m);
  projs.push({obj:m,v,vida:4.5});som.tiroIni(_tt,_td,clamp((origem.x-px)/35,-1,1));
}
// marcador vermelho sobre os inimigos (ajuda a identificar de longe)
const texMarca=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.fillStyle="rgba(255,60,60,.95)";g.strokeStyle="#fff";g.lineWidth=4;g.beginPath();g.moveTo(10,10);g.lineTo(54,10);g.lineTo(32,50);g.closePath();g.fill();g.stroke();return new THREE.CanvasTexture(c)})();
function marcar(obj,alt){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:texMarca,transparent:true,depthTest:false,depthWrite:false}));sp.position.y=alt;sp.scale.set(2.6,2.6,1);sp.renderOrder=10;obj.add(sp);obj.userData.marca=sp}

const texFuel=texListras();
function criarTanque(){
  const g=new THREE.Group();
  const base=new THREE.Mesh(new THREE.BoxGeometry(5,0.6,6),new THREE.MeshStandardMaterial({color:0x5b5b5b,roughness:0.8}));base.position.y=0.3;g.add(base);
  const t=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,4.2,18),new THREE.MeshStandardMaterial({map:texFuel,roughness:0.35,metalness:0.2}));t.position.y=2.7;g.add(t);
  const tampa=new THREE.Mesh(new THREE.SphereGeometry(1.4,18,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xd42a2a,roughness:0.35}));tampa.position.y=4.8;g.add(tampa);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});
  const farol=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,26,16,1,true),new THREE.MeshBasicMaterial({color:0x2fe07a,transparent:true,opacity:0.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  farol.position.y=13;g.add(farol);g.userData.farol=farol;
  const anel=new THREE.Mesh(new THREE.RingGeometry(4.2,5,32),new THREE.MeshBasicMaterial({color:0x2fe07a,transparent:true,opacity:0.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  anel.rotation.x=-Math.PI/2;anel.position.y=0.15;g.add(anel);g.userData.anel=anel;
  return g;
}
function criarJatoInimigo(){const j=criarJato("inimigo");j.scale.setScalar(0.85);return j}
const _mp={};function matsPonte(){if(_mp.ok)return _mp;Object.assign(_mp,{ok:1,
  conc:new THREE.MeshStandardMaterial({color:0xd0ccc4,roughness:0.9,map:texRep("concreto",6,1)}),
  torre:new THREE.MeshStandardMaterial({color:0xc2452d,roughness:0.55,metalness:0.35}),
  aco:new THREE.MeshStandardMaterial({color:0xb03c28,roughness:0.5,metalness:0.5}),
  cabo:new THREE.MeshStandardMaterial({color:0x3a3e44,roughness:0.4,metalness:0.8}),
  asf:new THREE.MeshStandardMaterial({color:0xbdbdbd,roughness:0.9,map:texRep("asfalto",8,1)}),
  faixa:new THREE.MeshBasicMaterial({color:0xffd23d}),branco:new THREE.MeshBasicMaterial({color:0xf0f0f0}),
  luz:new THREE.MeshBasicMaterial({color:0xfff0b0}),verm:new THREE.MeshBasicMaterial({color:0xff2a2a}),
  poste:new THREE.MeshStandardMaterial({color:0x50565c,metalness:0.6,roughness:0.4})});return _mp}
function criarPonte(z){
  const M=matsPonte();const g=new THREE.Group();const h=hw(z);const w=h*2+34,Y=7,T=h+5,TOP=Y+24;
  const add=(geo,mat,x,y,zz,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,zz);if(rx)m.rotation.x=rx;if(ry)m.rotation.y=ry;if(rz)m.rotation.z=rz;g.add(m);return m};
  // tabuleiro com viga treliçada
  add(new THREE.BoxGeometry(w,0.9,8),M.conc,0,Y,0);
  add(new THREE.BoxGeometry(w,0.08,6.4),M.asf,0,Y+0.49,0);
  for(let x=-w/2+3;x<w/2;x+=7)add(new THREE.BoxGeometry(3,0.04,0.25),M.faixa,x,Y+0.55,0);
  for(const sz of[-1,1]){add(new THREE.BoxGeometry(w,0.05,0.18),M.branco,0,Y+0.55,sz*2.9);
    add(new THREE.BoxGeometry(w,0.5,0.35),M.conc,0,Y+0.75,sz*3.6);           // mureta
    add(new THREE.BoxGeometry(w,1.6,0.25),M.aco,0,Y-1.25,sz*3.7);           // viga lateral
    add(new THREE.BoxGeometry(w,0.18,0.5),M.aco,0,Y-2,sz*3.7);
    for(let x=-w/2+2;x<w/2-1;x+=4){const d=add(new THREE.BoxGeometry(0.16,2.2,0.16),M.aco,x+1,Y-1.2,sz*3.75,0,0,0.78*(((x/4)|0)%2?1:-1))}
    for(let x=-w/2+6;x<w/2-4;x+=12){add(new THREE.CylinderGeometry(0.06,0.06,3.2,5),M.poste,x,Y+2.1,sz*3.5);add(new THREE.BoxGeometry(0.9,0.12,0.25),M.poste,x,Y+3.7,sz*3.1);add(new THREE.BoxGeometry(0.5,0.06,0.2),M.luz,x,Y+3.62,sz*2.85)}}
  for(let x=-w/2+3;x<w/2;x+=6)add(new THREE.BoxGeometry(0.2,0.2,7.4),M.aco,x,Y-1.9,0);
  // torres em portal nas margens
  for(const sx of[-1,1]){const tx=sx*T;
    for(const sz of[-1,1]){add(new THREE.BoxGeometry(1.5,TOP+4,1.5),M.torre,tx,TOP/2-2,sz*4.6);
      add(new THREE.BoxGeometry(2.6,4,2.6),M.conc,tx,-1,sz*4.6)}
    for(const yy of[Y-2.6,Y+9,Y+17,TOP-0.6])add(new THREE.BoxGeometry(1.3,yy>TOP-2?1.6:1.1,9.2),M.torre,tx,yy,0);
    for(const yy of[Y+3,Y+13]){add(new THREE.BoxGeometry(0.35,0.35,11),M.torre,tx,yy,0,0.6);add(new THREE.BoxGeometry(0.35,0.35,11),M.torre,tx,yy,0,-0.6)}
    add(new THREE.SphereGeometry(0.28,8,6),M.verm,tx,TOP+1.2,0);
    add(new THREE.BoxGeometry(1.8,0.6,10.4),M.aco,tx,TOP+0.6,0)}
  // cabos principais (parábola entre torres + estais de ancoragem)
  for(const sz of[-1,1]){const zc=sz*4.6;const pts=[];
    pts.push(new THREE.Vector3(-w/2,Y+1,zc));
    for(let i=0;i<=24;i++){const x=-T+2*T*i/24,t=x/T;pts.push(new THREE.Vector3(x,Y+2.2+(TOP-Y-2.2)*t*t,zc))}
    pts.push(new THREE.Vector3(w/2,Y+1,zc));
    const curva=new THREE.CatmullRomCurve3(pts,false,"catmullrom",0.05);
    add(new THREE.TubeGeometry(curva,90,0.22,6,false),M.cabo,0,0,0);
    for(let x=-T+3;x<T-2;x+=3){const t=x/T,yc=Y+2.2+(TOP-Y-2.2)*t*t,hh=yc-(Y+0.6);if(hh<0.4)continue;
      add(new THREE.CylinderGeometry(0.05,0.05,hh,4),M.cabo,x,Y+0.6+hh/2,zc)}}
  // alguns veículos parados
  const corV=[0xc0392b,0x2e86c1,0xe0e0e0,0x27ae60];
  for(let i=0;i<3;i++){const x=(i-1)*h*0.6+(Math.random()-0.5)*6,sz=i%2?1:-1;const c=new THREE.MeshStandardMaterial({color:corV[(Math.random()*4)|0],metalness:0.4,roughness:0.4});
    add(new THREE.BoxGeometry(3.6,0.8,1.7),c,x,Y+1,sz*1.5);add(new THREE.BoxGeometry(1.9,0.6,1.5),c,x-0.2,Y+1.65,sz*1.5);
    add(new THREE.BoxGeometry(1.95,0.45,1.52),matVidro,x-0.2,Y+1.62,sz*1.5)}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.position.set(cx(z),0,z);return g;
}

/* ================= PARTÍCULAS ================= */
const texP=texParticula();
function sistema(n,aditivo){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(n*3),3));
  geo.setAttribute("color",new THREE.BufferAttribute(new Float32Array(n*3),3));
  geo.setAttribute("size",new THREE.BufferAttribute(new Float32Array(n),1));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:aditivo?THREE.AdditiveBlending:THREE.NormalBlending,vertexColors:true,
    uniforms:{map:{value:texP},esc:{value:300},op:{value:aditivo?1.0:0.55}},
    vertexShader:"attribute float size;varying vec3 vC;varying float vA;void main(){vC=color;vA=clamp(size,0.0,1.0);vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*esc/ -mv.z*2.4;gl_Position=projectionMatrix*mv;}".replace("uniform","")
      .replace("attribute float size;","attribute float size;uniform float esc;"),
    fragmentShader:"uniform sampler2D map;uniform float op;varying vec3 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);if(t.a<0.02)discard;gl_FragColor=vec4(vC,t.a*op);}"});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);
  const p=[];for(let i=0;i<n;i++)p.push({v:new THREE.Vector3(),pos:new THREE.Vector3(0,-999,0),vida:0,max:1,tam:1,c0:new THREE.Color(),c1:new THREE.Color(),grav:0});
  return{geo,p,i:0,n};
}
const fogo=sistema(700,true),fumaca=sistema(500,false);
function emitir(S,pos,qtd,vel,vida,tam,c0,c1,grav){
  for(let k=0;k<qtd;k++){const q=S.p[S.i];S.i=(S.i+1)%S.n;
    q.pos.copy(pos);q.v.set((Math.random()-0.5),(Math.random()-0.2),(Math.random()-0.5)).normalize().multiplyScalar(vel*(0.3+Math.random()*0.7));
    q.vida=q.max=vida*(0.6+Math.random()*0.6);q.tam=tam*(0.6+Math.random()*0.8);q.c0.set(c0);q.c1.set(c1);q.grav=grav}
}
const tmpC=new THREE.Color();
function atualizarSistema(S,dt,cresce){
  const P=S.geo.attributes.position.array,C=S.geo.attributes.color.array,Z=S.geo.attributes.size.array;
  for(let i=0;i<S.n;i++){const q=S.p[i];
    if(q.vida>0){q.vida-=dt;q.v.y+=q.grav*dt;q.v.multiplyScalar(1-1.6*dt);q.pos.addScaledVector(q.v,dt);
      const t=1-q.vida/q.max;tmpC.copy(q.c0).lerp(q.c1,t);
      P[i*3]=q.pos.x;P[i*3+1]=q.pos.y;P[i*3+2]=q.pos.z;C[i*3]=tmpC.r*(1-t*0.6);C[i*3+1]=tmpC.g*(1-t*0.6);C[i*3+2]=tmpC.b*(1-t*0.6);
      Z[i]=q.tam*(cresce?(0.5+t*1.6):(1-t*0.7))*(q.vida>0?1:0)}
    else{Z[i]=0;P[i*3+1]=-999}}
  S.geo.attributes.position.needsUpdate=true;S.geo.attributes.color.needsUpdate=true;S.geo.attributes.size.needsUpdate=true;
}
const flash=new THREE.PointLight(0xffa040,0,80,2);scene.add(flash);
function explosao(pos,grande){
  const longe=Math.max(0,Math.min(1,(pz-pos.z-20)/60)); // explosões muito perto da câmera ficam menores
  const k=0.55+0.45*longe;
  emitir(fogo,pos,grande?60:32,grande?26:16,grande?0.55:0.4,(grande?2.6:1.8)*k,0xffffcc,0xff5a1a,1);
  emitir(fumaca,pos,grande?18:8,grande?7:5,grande?1.1:0.8,(grande?2.6:1.8)*k,0x4a4a4a,0x2a2a2a,3);
  flash.position.copy(pos);flash.position.y+=3;flash.intensity=grande?5:2.5;
  {const dz=Math.abs(pos.z-pz),dx=pos.x-px;som.boom(grande,clamp(dx/30,-1,1),clamp(1.2-dz/320,0.4,1.2))}tremor=Math.max(tremor,grande?0.9:0.35);
}

/* ================= SOM ================= */
const som={ac:null,motor:null,
  mudo:false,mudoSfx:load("rio3d_mudo_sfx",false),mudoMus:load("rio3d_mudo_mus",false),mus:null,musN:null,
  ctx(){try{if(!this.ac){this.ac=new (window.AudioContext||window.webkitAudioContext)();this.bus(this.ac);this.aplicarMudo()}}catch(e){}return this.ac},
  bus(a){try{const g=a.createGain();g.gain.value=2.0;const c=a.createDynamicsCompressor();c.threshold.value=-12;c.knee.value=10;c.ratio.value=4;c.attack.value=0.002;c.release.value=0.15;g.connect(c);c.connect(a.destination);this.out=g;const gm=a.createGain();gm.gain.value=1;gm.connect(a.destination);this.outMus=gm}catch(e){}},   // barramento mestre: ganho + compressor (celular toca baixo)
  musicaPara(n){const a=this.ac,bn=n;if(!a||n===this.musN||(n&&!this.buf[bn]))return;this.musN=n;const t=a.currentTime;
    if(this.mus){const m=this.mus;this.mus=null;try{m.g.gain.setTargetAtTime(0,t,0.4);m.s.stop(t+1.8)}catch(e){}}
    if(n){try{const s=a.createBufferSource(),g=a.createGain();s.buffer=this.buf[bn];s.loop=true;g.gain.value=0;if(n==='mus_intro'){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.27*(this._musEsc||1),t+7)}else g.gain.setTargetAtTime(0.2*(this._musEsc||1),t,1.5);s.connect(g);g.connect(this.outMus||this.out||a.destination);s.start();this.mus={s,g};this.musV=n==='mus_intro'?0.27:0.2}catch(e){}}},
  aplicarMudo(){try{const t=this.ac.currentTime;if(this.out)this.out.gain.setTargetAtTime(this.mudoSfx?0:2.0,t,0.03);if(this.outMus)this.outMus.gain.setTargetAtTime(this.mudoMus?0:1,t,0.03)}catch(e){}},
  alternarSfx(){this.mudoSfx=!this.mudoSfx;save("rio3d_mudo_sfx",this.mudoSfx);this.ctx();this.aplicarMudo()},
  alternarMus(){this.mudoMus=!this.mudoMus;save("rio3d_mudo_mus",this.mudoMus);this.ctx();this.aplicarMudo()},
  bip(f1,f2,d,v,tipo){const a=this.ctx();if(!a)return;try{const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=tipo||"square";o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(this.out||a.destination);o.start(t);o.stop(t+d+0.02)}catch(e){}},
  boomSint(gr){const a=this.ctx();if(!a)return;try{const n=a.sampleRate*(gr?1.1:0.5),b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.2);const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type="lowpass";f.frequency.value=gr?380:900;g.gain.value=gr?0.6:0.3;s.connect(f);f.connect(g);g.connect(this.out||a.destination);s.start()}catch(e){}},
  ligarMotorSint(){const a=this.ctx();return;if(!a||this.motor)return;try{const n=a.sampleRate*2,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const s=a.createBufferSource();s.buffer=b;s.loop=true;const f=a.createBiquadFilter();f.type="bandpass";f.frequency.value=400;f.Q.value=0.6;const g=a.createGain();g.gain.value=0.05;
    const o=a.createOscillator();o.type="sawtooth";o.frequency.value=90;const go=a.createGain();go.gain.value=0.015;
    s.connect(f);f.connect(g);g.connect(this.out||a.destination);o.connect(go);go.connect(this.out||a.destination);s.start();o.start();this.motor={f,g,o,go}}catch(e){}},
  ajustarMotorSint(vel,on){if(!this.motor)return;try{this.motor.f.frequency.value=300+vel*8;this.motor.o.frequency.value=70+vel*1.2;this.motor.g.gain.value=on?0.05:0;this.motor.go.gain.value=on?0.015:0}catch(e){}},
  buf:{},laco:null,carregando:false,
  carregar(){const a=this.ctx();if(!a||this.carregando||!window.SND)return;this.carregando=true;
    const dec=n=>new Promise(res=>{try{const src=window.SND[n];
      if(src.indexOf("data:")===0){const b64=src.split(",")[1],bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
        a.decodeAudioData(u.buffer,r=>{this.buf[n]=r;res()},()=>res())}
      else fetch(src).then(r=>r.arrayBuffer()).then(b=>a.decodeAudioData(b,r=>{this.buf[n]=r;res()},()=>res())).catch(()=>res())}catch(e){res()}});
    const sfx=Object.keys(window.SND).filter(n=>n.indexOf("mus_")!==0),mus=Object.keys(window.SND).filter(n=>n.indexOf("mus_")===0);
    (async()=>{for(const n of ["motor","vento","turbina","helice","metra"])if(window.SND[n])await dec(n);   // laços do avião primeiro: a decolagem da fase 1 já sai com som
      await Promise.all(sfx.filter(n=>!this.buf[n]).map(dec).concat(window.SND.mus_intro?[dec("mus_intro")]:[]));   // efeitos e a música da introdução juntos (o menu precisa dela logo); as das fases depois, uma por vez
      await new Promise(r=>setTimeout(r,800));for(const n of mus.filter(m=>m!=="mus_intro")){await dec(n);await new Promise(r=>setTimeout(r,150))}})()},
  tocar(n,v,r,pan){const a=this.ac,b=this.buf[n];if(!a||!b)return false;try{const s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.playbackRate.value=(r||1)*(0.95+Math.random()*0.1);g.gain.value=v;s.connect(g);if(pan&&a.createStereoPanner){const p=a.createStereoPanner();p.pan.value=Math.max(-0.9,Math.min(0.9,pan));g.connect(p);p.connect(this.out||a.destination)}else g.connect(this.out||a.destination);s.start();(this.ult=this.ult||{})[n]=s;return s}catch(e){return false}},
  parar(n){try{if(this.ult&&this.ult[n])this.ult[n].stop()}catch(e){}},
  heliVol(v){try{if(this.laco&&this.laco.h)this.laco.h.g.gain.setTargetAtTime(v,this.ac.currentTime,0.15)}catch(e){}},
  duck(q,d){try{if(!this.mus||!this.musV)return;const g=this.mus.g.gain,t=this.ac.currentTime,e=this._musEsc||1;g.cancelScheduledValues(t);g.setTargetAtTime(this.musV*e*q,t,0.02);g.setTargetAtTime(this.musV*e,t+d,0.35)}catch(e){}},
  musEsc(e){if(e===this._musEsc)return;this._musEsc=e;try{if(this.mus&&this.musV){const g=this.mus.g.gain,t=this.ac.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(this.musV*e,t,0.6)}}catch(x){}},
  boom(gr,pan,vd){const ex=["explosao","explosao2","explosao3","explosao4"].filter(n=>this.buf[n]);let ok=false;if(ex.length){let i=Math.floor(Math.random()*ex.length);if(ex.length>1&&ex[i]===this._ultEx)i=(i+1)%ex.length;this._ultEx=ex[i];ok=this.tocar(ex[i],(gr?1.0:0.75)*(vd||1),gr?1:1.15,pan)}if(ok)this.duck(gr?0.45:0.7,gr?0.5:0.2);else this.boomSint(gr)},
  tiroIni(tp,d,pan){const v=Math.max(0.3,Math.min(1,1.1-d/200));let ok;if(tp==='canhao')ok=this.tocar(['canhao1','canhao2','canhao3'][Math.floor(Math.random()*3)],0.8*v,1,pan);else ok=this.tocar(Math.random()<0.5?'rajada':'rajada2',0.6*v,1,pan);if(!ok)this.bip(220,90,0.18,0.05,'sawtooth')},
  ligarMotor(){this.ligarMotorSint();this.carregar()},
  ajustarMotor(vel,on,atira,esc,turb){esc=esc||1;this.ajustarMotorSint(vel,on);const a=this.ac;if(!a)return;
    if(!this.laco)this.laco={};const L=this.laco;
    for(const[k,n]of[["m","motor"],["v","vento"],["t","metra"],["h","helice"],["u","turbina"]])if(!L[k]&&this.buf[n]){try{const b=this.buf[n],s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.loop=true;if(n==="turbina"){s.loopStart=0.04;s.loopEnd=b.duration-0.04}g.gain.value=0;s.connect(g);g.connect(this.out||a.destination);s.start();L[k]={s,g}}catch(e){}}   // cada laço começa assim que o seu arquivo fica pronto
    try{const T=a.currentTime;if(L.m){L.m.s.playbackRate.setTargetAtTime(clamp(0.9+vel*0.003,0.9,1.15),T,0.15);L.m.g.gain.setTargetAtTime(on?0.2*esc:0,T,0.12)}if(L.v)L.v.g.gain.setTargetAtTime(on?0.07*esc:0,T,0.12);if(L.t)L.t.g.gain.setTargetAtTime(on&&atira?0.3:0,T,0.02);
      if(L.u){L.u.g.gain.setTargetAtTime(turb||0,T,0.35);L.u.s.playbackRate.setTargetAtTime(clamp(0.92+vel*0.0025,0.92,1.08),T,0.3)}
      if(this.motor){this.motor.g.gain.value=0;this.motor.go.gain.value=0}}catch(e){}}
};

/* ================= ESTADO DO JOGO ================= */
const jato=criarJato();scene.add(jato);
const escudo=new THREE.Mesh(new THREE.SphereGeometry(5.2,24,16),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{a:{value:1}},
  vertexShader:"varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
  fragmentShader:"uniform float a;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.0-abs(dot(vN,vV)),2.5);gl_FragColor=vec4(vec3(0.35,0.8,1.0)*f*a,1.0);}"}));
escudo.scale.set(1,0.55,1.3);escudo.visible=false;scene.add(escudo);
const ALT=5.2;
let _cinemaOn="";let pausado=false,congela=0,qual=Math.min(window.devicePixelRatio||1,1.5),qualMax=qual,fpsAcc=0,fpsN=0,fpsT=0;
let estado="menu",pz=0,px=0,alvoX=0,ofs=0,vel=0,comb=100,vidas=3,pontos=0,secao=0,invul=0,tremor=0,recorde=load("rio3d_recorde",0),tiroT=0,proxSpawn=-80,proxPonte=-PONTE_CADA,abastecendo=false,msgT=0;
let ents=[],balas=[];
const geoBala=new THREE.CylinderGeometry(0.09,0.09,2.4,5);geoBala.rotateX(Math.PI/2);
const matBala=new THREE.MeshBasicMaterial({color:0xfff3a0});

function aviso(txt,seg){const el=$("msg");el.textContent=txt;el.classList.add("on");msgT=seg||1.8}
function resetMundo(){
  ents.forEach(e=>scene.remove(e.obj));ents=[];projs.forEach(p=>scene.remove(p.obj));projs=[];balas.forEach(b=>scene.remove(b.obj));balas=[];
  pz=0;px=cx(0);alvoX=0;ofs=0;ultObst=1e9;proxSpawn=-90;proxPonte=-PONTE_CADA;ultComb=-60;for(const k in BOSS_FEITO)BOSS_FEITO[k]=false;limparVulcao();
  blocos.forEach((b,i)=>montarBloco(b,-i*BLOCO+BLOCO*0.5));
}
function novoJogo(k){
  k=k||0;som.parar("vitoria");som.parar("recorde");resetMundo();vel=36;comb=100;vidas=3;pontos=0;secao=FASE_INI[k];invul=0;
  $("start").classList.remove("on");$("over").classList.remove("on");$("faseConc").classList.remove("on");$("hud").classList.add("on");
  som.ligarMotor();camIni=false;snap={pontos:0,vidas:3};iniciarDecolagem(k);som.tocar("vitoria",0.55,1);
}
function comecarFase(){
  $("iniciarFase").classList.remove("on");estado="jogando";yawIni=false;vxS=0;invul=1.5;comb=100;vel=36;trem.visible=false;camIni=false;
  snap={pontos,vidas};aviso("FASE "+(faseAtual+1)+" · "+(FASES[faseAtual]-1)+" PONTES",2.2);
}
let _alT=0;let ultComb=0,ultObst=1e9;
/* ---------- obstáculos no rio: tronco, bloco de gelo, mina flutuante, pedra ---------- */
const OBST_R={tronco:5.2,gelo:3.9,mina:2.3,pedra:4.1};
const OB_M={tronco:new THREE.MeshStandardMaterial({color:0x5b4129,roughness:0.95}),gelo:new THREE.MeshStandardMaterial({color:0xd4efff,roughness:0.15,metalness:0.1,emissive:0x2a5a78,emissiveIntensity:0.35,flatShading:true}),
  mina:new THREE.MeshStandardMaterial({color:0x2b3136,metalness:0.7,roughness:0.4}),pedra:new THREE.MeshStandardMaterial({color:0x6e665c,roughness:0.95,flatShading:true}),luz:new THREE.MeshBasicMaterial({color:0xff2a1a})};
function criarObstaculo(tp){const g=new THREE.Group(),Y=new THREE.Vector3(0,1,0);
  if(tp==="tronco"){const t=new THREE.Mesh(new THREE.CylinderGeometry(0.62,0.74,7.6,10),OB_M.tronco);t.rotation.z=Math.PI/2;t.position.y=0.1;g.add(t);
    const r=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.26,2.6,6),OB_M.tronco);r.position.set(1.5,0.9,0);r.rotation.z=-0.7;g.add(r);g.rotation.y=Math.random()*Math.PI}
  else if(tp==="gelo"){const a=new THREE.Mesh(new THREE.IcosahedronGeometry(2.3,0),OB_M.gelo);a.scale.set(1.15,0.7,1);a.position.y=0.5;g.add(a);
    const b=new THREE.Mesh(new THREE.IcosahedronGeometry(1.2,0),OB_M.gelo);b.position.set(2.1,0.15,0.9);g.add(b);g.rotation.y=Math.random()*6.28}
  else if(tp==="mina"){const m=new THREE.Mesh(new THREE.SphereGeometry(1.15,14,10),OB_M.mina);m.position.y=0.9;g.add(m);
    for(let i=0;i<14;i++){const yy=1-2*(i+0.5)/14,rr=Math.sqrt(1-yy*yy),a=i*2.39996,d=new THREE.Vector3(Math.cos(a)*rr,yy,Math.sin(a)*rr);
      const c=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.75,6),OB_M.mina);c.quaternion.setFromUnitVectors(Y,d);c.position.set(0,0.9,0).addScaledVector(d,1.4);g.add(c)}
    const l=new THREE.Mesh(new THREE.SphereGeometry(0.28,8,6),OB_M.luz);l.position.y=2.35;g.add(l);g.userData.luz=l}
  else{const a=new THREE.Mesh(new THREE.DodecahedronGeometry(2.5,0),OB_M.pedra);a.scale.set(1.15,0.75,1);a.position.y=0.5;a.rotation.y=Math.random()*6.28;g.add(a)}
  g.scale.setScalar(1.35);return g}
/* ---------- inimigos novos: lancha, drone suicida, navio de guerra (e chefes) ---------- */
const _Y=new THREE.Vector3(0,1,0),_hv=new THREE.Vector3();
function cunha(W,L,H,mat){const sh=new THREE.Shape();sh.moveTo(-W/2,0);sh.lineTo(W/2,0);sh.lineTo(0,-L);sh.closePath();   // proa em cunha (triângulo no plano XZ)
  const m=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:H,bevelEnabled:false}),mat);m.rotation.x=Math.PI/2;m.position.y=H;return m}
function criarLancha(){const g=new THREE.Group(),mats=[];const mk=c=>{const m=new THREE.MeshStandardMaterial({color:c,metalness:0.35,roughness:0.5});mats.push(m);return m};
  const cas=new THREE.Mesh(new THREE.BoxGeometry(2.1,0.8,6),mk(0x3f4a54));cas.position.y=0.5;g.add(cas);
  const prow=cunha(2.1,3,0.8,mk(0x3f4a54));prow.position.set(0,0.9,-3);g.add(prow);
  const lis=new THREE.Mesh(new THREE.BoxGeometry(2.14,0.16,6.05),mk(0xc23a3a));lis.position.y=0.78;g.add(lis);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.8,1.8),mk(0x59636d));cab.position.set(0,1.2,0.6);g.add(cab);
  const mt=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,1.6,5),mk(0x222222));mt.position.set(0,2.0,1.1);g.add(mt);
  const es=new THREE.Mesh(new THREE.PlaneGeometry(2.6,9),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.45,depthWrite:false}));es.rotation.x=-Math.PI/2;es.position.set(0,0.05,7.5);g.add(es);
  g.userData.mats=mats;return g}
function criarDrone(){const g=new THREE.Group(),rot=[];
  const mc=new THREE.MeshStandardMaterial({color:0x23282d,metalness:0.6,roughness:0.4});
  const c=new THREE.Mesh(new THREE.SphereGeometry(0.7,10,8),mc);c.scale.set(1,0.6,1.3);g.add(c);g.scale.setScalar(1.35);
  const luz=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,6),new THREE.MeshBasicMaterial({color:0xff2a1a}));luz.position.set(0,0.1,-0.9);g.add(luz);g.userData.luz=luz;
  for(const [x,z] of [[1.1,1.1],[-1.1,1.1],[1.1,-1.1],[-1.1,-1.1]]){const a=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x)*1.0,0.08,0.08),mc);a.position.set(x/2,0,z/2);a.rotation.y=Math.atan2(-z,x)*0+0;g.add(a);
    const r=new THREE.Mesh(new THREE.CylinderGeometry(0.62,0.62,0.04,14),new THREE.MeshBasicMaterial({color:0xaab4be,transparent:true,opacity:0.5}));r.position.set(x,0.12,z);g.add(r);rot.push(r)}
  g.userData.rot=rot;return g}
function criarNavio(boss){const g=new THREE.Group(),mats=[];const mk=c=>{const m=new THREE.MeshStandardMaterial({color:c,metalness:0.4,roughness:0.55});mats.push(m);return m};
  const F=boss==="fortaleza",cor=F?0x4c525c:boss?0x39434d:0x5b6670,W=F?15:7,Lh=F?26:22;
  const cas=new THREE.Mesh(new THREE.BoxGeometry(W,2.8,Lh),mk(cor));cas.position.y=1.4;g.add(cas);
  const prow=cunha(W,F?7:9,2.8,mk(cor));prow.position.set(0,2.8,-Lh/2);g.add(prow);
  const lis=new THREE.Mesh(new THREE.BoxGeometry(W+0.06,0.34,Lh+0.06),mk(0x8a2a24));lis.position.y=2.5;g.add(lis);
  const conv=new THREE.Mesh(new THREE.BoxGeometry(W-0.8,0.2,Lh-1),mk(0x2f353b));conv.position.y=2.9;g.add(conv);
  const sup=new THREE.Mesh(new THREE.BoxGeometry(W*0.55,2.6,F?9:6),mk(0x6a747e));sup.position.set(0,4.3,F?0:3);g.add(sup);
  const pon=new THREE.Mesh(new THREE.BoxGeometry(W*0.4,1.5,3.2),mk(0x7a848e));pon.position.set(0,6.2,F?0:3);g.add(pon);
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.15,5,6),mk(0x20262b));mast.position.set(0,9,F?0:3);g.add(mast);
  const rad=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.2,0.5),mk(0x20262b));rad.position.set(0,10.8,F?0:3);g.add(rad);g.userData.radar=rad;
  const torres=F?[[-5.2,-8],[5.2,-8],[-5.2,8],[5.2,8],[0,-10],[0,10]]:boss?[[0,-7],[0,-2],[0,10]]:[[0,-6],[0,10]];
  for(const [x,z] of torres){const t=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.5,1.1,10),mk(0x4a545e));t.position.set(x,3.5,z);g.add(t);
    const b=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,3.6,6),mk(0x1c2125));b.rotation.x=Math.PI/2;b.position.set(x,3.7,z-2.4);g.add(b)}
  if(F){for(const [x,z] of [[-6.4,-11],[6.4,-11],[-6.4,11],[6.4,11]]){const tw=new THREE.Mesh(new THREE.BoxGeometry(2.6,7,2.6),mk(0x5a646e));tw.position.set(x,5.5,z);g.add(tw);
      const lz=new THREE.Mesh(new THREE.SphereGeometry(0.35,8,6),new THREE.MeshBasicMaterial({color:0xff2a1a}));lz.position.set(x,9.3,z);g.add(lz)}}
  const es=new THREE.Mesh(new THREE.PlaneGeometry(W+3,18),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.3,depthWrite:false}));es.rotation.x=-Math.PI/2;es.position.set(0,0.06,Lh/2+9);g.add(es);
  if(boss&&!F)g.scale.setScalar(1.35);
  g.userData.mats=mats;return g}
const geoMis=new THREE.CylinderGeometry(0.26,0.26,2.2,8),matMis=new THREE.MeshBasicMaterial({color:0xe8e8e8});
function dispararMissil(o){const V=31,d=new THREE.Vector3(px,ALT,pz).sub(o).normalize().multiplyScalar(V);
  const m=new THREE.Mesh(geoMis,matMis);m.position.copy(o);m.quaternion.setFromUnitVectors(_Y,d.clone().normalize());
  const sp=new THREE.Sprite(matBrilho);sp.scale.set(5,5,1);sp.material=sp.material.clone();sp.material.color=new THREE.Color(0xff3a2a);m.add(sp);scene.add(m);
  projs.push({obj:m,v:d,vida:7,home:true,sp:V});som.tiroIni("heli",_td||100,clamp((o.x-px)/35,-1,1))}
function spawnEm(z){
  if(ents.length>46&&!BOSS[faseDe(z)])return; // teto de entidades vivas: protege fps sem mudar a densidade percebida
  const sc=difDe(z),r=Math.random();const forcar=(ultComb-z)>300;   // posto de combustível garantido a cada ~340 m
  const pComb=0.42-Math.min(0.26,sc*0.03);
  const pCanhao=sc>=2?Math.min(0.22,0.07+(sc-2)*0.025):0;
  const pJato=sc>=1?Math.min(0.17,0.04+sc*0.015):0;
  const largura=hw(z)-4;let x=cx(z)+(Math.random()*2-1)*largura;
  const ih=ilha(z),I=ILHA(secDe(z));
  const ladoCanal=(tipo)=>{const dif=I?I.dificil:1;if(tipo==="comb")return Math.random()<0.72?-dif:dif;return Math.random()<0.8?dif:-dif};
  const mexe=p=>Math.random()<Math.min(0.92,p-0.12+sc*0.09);
  let e=null;
  const kz=faseDe(z),bt=BOSS[kz];
  if(bt&&!BOSS_FEITO[kz]&&secDe(z)-FASE_INI[kz]>=Math.floor((FASES[kz]-1)/2)&&ilha(z)<0.5&&Math.abs(z-proxPonte)>260){
    BOSS_FEITO[kz]=true;const F=bt==="fortaleza",hp=F?(kz>=24?85:70):(kz>=19?65:kz>=9?60:45);
    const eb={t:"navio",boss:bt,obj:criarNavio(bt),r:F?9.6:7.6,hl:F?17:18,hp,hpMax:hp,armado:true,missil:true,cd:2,vx:(Math.random()<0.5?-1:1)*(F?2.5:4),z:z,vivo:true,y:0,nT:0};
    eb.x=cx(z);eb.obj.rotation.y=Math.PI;eb.obj.position.set(eb.x,0,z);marcar(eb.obj,13);scene.add(eb.obj);ents.push(eb);
    aviso((F?"FORTALEZA":"ENCOURAÇADO")+" À FRENTE!",2.2);return}
  const rN=Math.random(),pLa=sc>=3?Math.min(0.13,0.03+(sc-3)*0.012):0,pDr=sc>=6?Math.min(0.11,0.03+(sc-6)*0.011):0,pNa=sc>=4?Math.min(0.08,0.02+(sc-4)*0.009):0;
  const OB=REGIOES[regiaoDe(z)].obst,pOb=OB.length?Math.min(0.24,0.07+sc*0.014):0;
  if(!forcar&&pOb&&Math.random()<pOb&&ultObst-z>45){ultObst=z;const tp=OB[(Math.random()*OB.length)|0];e={t:"obst",tp,obj:criarObstaculo(tp),r:OBST_R[tp],duro:tp!=="mina"}}
  else if(!forcar&&rN<pLa+pDr+pNa){
    if(rN<pLa)e={t:"lancha",obj:criarLancha(),r:2.4,hl:4,vx:(Math.random()<0.5?-1:1)*(5+sc*0.5),vz:24+Math.min(14,sc)};
    else if(rN<pLa+pDr)e={t:"drone",obj:criarDrone(),r:1.9,vz:20+Math.min(10,sc*0.8)};
    else e={t:"navio",obj:criarNavio(null),r:5.2,hl:12,hp:6,armado:true,cd:1.5+Math.random()*1.5,vx:3*(Math.random()<0.5?-1:1),missil:sc>=8,nT:0}}
  else if(forcar||r<pComb){ultComb=z;e={t:"comb",obj:criarTanque(),r:3.2}}
  else if(r<pComb+pCanhao){const lado=Math.random()<0.5?-1:1;e={t:"canhao",obj:criarCanhao(),r:4.2,lado,cd:1.5+Math.random()*1.5}}
  else if(r<pComb+pCanhao+pJato){const lado=Math.random()<0.5?-1:1;e={t:"jato",obj:criarJatoInimigo(),r:3,vx:-lado*(26+sc*3),lado}}
  else if(r<pComb+pCanhao+pJato+(1-pComb-pCanhao-pJato)*0.5){e={t:"barco",obj:criarBarco(),r:2.6,vx:(Math.random()<0.5?-1:1)*(3+sc*1.0)*(mexe(0.35)?1:0)}}
  else{e={t:"heli",obj:criarHeli(),r:3,vx:(Math.random()<0.5?-1:1)*(4.5+sc*1.2)*(mexe(0.4)?1:0),armado:sc>=4&&Math.random()<Math.min(0.7,0.25+(sc-4)*0.1),cd:2+Math.random()*2,missil:sc>=8&&Math.random()<0.45,nT:0}}
  e.z=z;e.vivo=true;
  if(ih>4&&e.t!=="jato"&&e.t!=="canhao"&&e.t!=="drone"){const L=ladoCanal(e.t);x=cx(z)+L*(ih+3+Math.random()*Math.max(1,hw(z)-ih-7));
    if(e.t==="obst"){const enc=Math.random()<0.5;x=cx(z)+L*(enc?ih+e.r+0.5:hw(z)-e.r-0.5)}}   // obstáculo no canal da ilha fica encostado num lado: sobra passagem de ~15 m
  else if(e.t==="obst"){const w=hw(z);if(w-e.r<18)x=cx(z)+(Math.random()<0.5?-1:1)*(w-e.r-0.5)}   // rio estreito: obstáculo encostado na margem
  if(e.t==="canhao"){e.x=cx(z)+e.lado*(hw(z)+1.8);e.y=Math.max(0.2,altura(e.x+e.lado*1.5,z))}
  else e.x=e.t==="jato"?cx(z)+e.lado*(hw(z)+60):x;
  if(e.t!=="canhao")e.y=e.t==="heli"||e.t==="drone"?ALT:e.t==="jato"?ALT+0.5:0;
  if(e.t==="jato"){e.obj.rotation.y=e.vx>0?-Math.PI/2:Math.PI/2}
  if(e.t==="barco")e.obj.rotation.y=e.vx?(e.vx>0?-Math.PI/2:Math.PI/2):(Math.random()-0.5)*0.8;
  if(e.t!=="comb")marcar(e.obj,e.t==="navio"?10:e.t==="obst"?4:e.t==="heli"?4.2:e.t==="canhao"?5:e.t==="jato"?3:5.5);
  e.obj.position.set(e.x,e.y,e.z);scene.add(e.obj);ents.push(e);
}
function pontuar(v,pos){pontos+=v;const el=$("pontos");el.textContent=pontos;el.classList.remove("pulse");void el.offsetWidth;el.classList.add("pulse")}
function bater(){
  if(invul>0||estado!=="jogando")return;
  explosao(jato.position.clone(),true);som.tocar("dano",0.9,1);congela=0.1;jato.visible=false;if(navigator.vibrate)navigator.vibrate([90,50,90]);
  vidas--;estado="morto";
  if(vidas<=0){
    if(pontos>recorde){recorde=pontos;save("rio3d_recorde",recorde)}
    som.ajustarMotor(0,false);
    setTimeout(()=>{estado="fim";if(pontos>=recorde&&pontos>0)som.tocar("recorde",0.85,1);$("final").textContent=pontos;
      $("bestTxt").textContent=(pontos>=recorde&&pontos>0?"🏆 Novo recorde! ":"Recorde: "+recorde+" · ")+"Pontes derrubadas: "+secao;
      $("over").classList.add("on");$("hud").classList.remove("on")},1600);
    return;
  }
  setTimeout(()=>{const ihR=ilha(pz);alvoX=ofs=ihR>0.5?-(ihR+hw(pz))/2:0;px=cx(pz)+ofs;comb=100;invul=2.5;jato.visible=true;yawIni=false;vxS=0;
    ents=ents.filter(e=>{if(e.t!=="ponte"&&Math.abs(e.z-pz)<160){if(e.boss)BOSS_FEITO[faseDe(e.z)]=false;scene.remove(e.obj);return false}return true});projs.forEach(p=>scene.remove(p.obj));projs=[];limparVulcao();
    estado="jogando";aviso("VIDAS: "+vidas,1.2)},1300);
}

/* ================= VULCÃO EM ERUPÇÃO (fases de clima "brasa": 10, 18 e 25) =================
   Pool fixo: 3 vulcões reaproveitados nos pontos da fase e 8 bombas de lava.
   Fora das fases do vulcão o custo é zero (tudo escondido, nada alocado por frame). */
/* (VULC_SLOTS é definido junto das regiões, no topo: o terreno usa os pontos pra abrir a clareira) */
const matVulcao=new THREE.MeshStandardMaterial({map:texRep("rocha",7,3),color:0x33261f,roughness:1,flatShading:true});
const matCratera=new THREE.MeshBasicMaterial({color:0xff7a1e});
function fluxoLava(ang,larg){ // faixa de lava descendo a encosta, do lábio da cratera até a base
  const SEG=9,pos=[],cor=[],idx=[],cTop=new THREE.Color(0xffd23e),cBase=new THREE.Color(0xb81e08),_c=new THREE.Color();
  const dx=Math.cos(ang),dz=Math.sin(ang),tx=-dz,tz=dx;
  for(let s=0;s<=SEG;s++){const t=s/SEG,r=lerp(15,49,t)+0.9,y=lerp(109,2,t)+0.6,w=larg*(0.45+t*0.9);
    pos.push(dx*r-tx*w,y,dz*r-tz*w,dx*r+tx*w,y,dz*r+tz*w);
    _c.copy(cTop).lerp(cBase,t);cor.push(_c.r,_c.g,_c.b,_c.r,_c.g,_c.b);
    if(s<SEG){const a=s*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.BufferAttribute(new Float32Array(pos),3));
  g.setAttribute("color",new THREE.BufferAttribute(new Float32Array(cor),3));
  g.setIndex(idx);g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.88,side:THREE.DoubleSide,depthWrite:false}));
}
function criarVulcao(){
  const g=new THREE.Group();
  const geo=new THREE.CylinderGeometry(17,48,110,42,7,true);geo.translate(0,55,0);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<1)continue;
    const a=Math.atan2(z,x),n=Math.sin(a*7+y*0.32)*0.5+Math.sin(a*13-y*0.21)*0.5+Math.sin(a*23+y*0.5)*0.25;
    const f=1+n*0.075*(1-y/170);p.setX(i,x*f);p.setZ(i,z*f);p.setY(i,y+Math.sin(a*9)*1.6*(y/110))}
  geo.computeVertexNormals();
  const cone=new THREE.Mesh(geo,matVulcao);cone.receiveShadow=true;g.add(cone);
  const lava=new THREE.Mesh(new THREE.CircleGeometry(16.6,28),matCratera);lava.rotation.x=-Math.PI/2;lava.position.y=108.6;g.add(lava);
  const labio=new THREE.Mesh(new THREE.TorusGeometry(17,2.6,8,36),matVulcao);labio.rotation.x=Math.PI/2;labio.position.y=109.6;g.add(labio);
  const brilho=new THREE.Sprite(matBrilho.clone());brilho.material.color=new THREE.Color(0xff6a1a);brilho.material.opacity=0.4;
  brilho.scale.set(96,62,1);brilho.position.y=114;g.add(brilho);
  for(const [a,w] of [[0.4,6.2],[1.9,4.2],[3.4,6.8],[5.1,3.8]])g.add(fluxoLava(a,w));
  g.visible=false;scene.add(g);
  return{obj:g,slot:null,crateraY:110,brilho};
}
const vulcoes=[criarVulcao(),criarVulcao(),criarVulcao()];
const luzLava=new THREE.PointLight(0xff5a14,0,190,1.6);scene.add(luzLava);
const geoBomba=new THREE.IcosahedronGeometry(1.55,0);
const matBomba=new THREE.MeshStandardMaterial({color:0x2a160c,roughness:0.9,emissive:0xff4400,emissiveIntensity:1.1,flatShading:true});
const bombas=[];
for(let i=0;i<8;i++){
  const m=new THREE.Mesh(geoBomba,matBomba);m.visible=false;
  const sp=new THREE.Sprite(matBrilho.clone());sp.material.color=new THREE.Color(0xff7a22);sp.scale.set(10,10,1);m.add(sp);scene.add(m);
  const marca=new THREE.Group();
  const anel=new THREE.Mesh(new THREE.RingGeometry(4.4,5.7,36),new THREE.MeshBasicMaterial({color:0xff4a12,transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  anel.rotation.x=-Math.PI/2;marca.add(anel);
  const disco=new THREE.Mesh(new THREE.CircleGeometry(4.4,28),new THREE.MeshBasicMaterial({color:0xff6a1a,transparent:true,opacity:0.2,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  disco.rotation.x=-Math.PI/2;marca.add(disco);
  const feixe=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.4,30,8,1,true),new THREE.MeshBasicMaterial({color:0xff7a22,transparent:true,opacity:0.32,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));
  feixe.position.y=15;marca.add(feixe);
  marca.visible=false;marca.renderOrder=6;scene.add(marca);
  bombas.push({obj:m,marca,anel,ativo:false,v:new THREE.Vector3(),alvo:new THREE.Vector3(),t:0,T:1,rot:Math.random()*6});
}
let vulcTimer=3.2,vulcFila=0,vulcFilaT=0,vulcAvisou=false,vulcFaseAvisada=-1,vulcCheckT=0,vulcFumT=0;
const _vc=new THREE.Vector3();
function limparVulcao(){
  for(const b of bombas){b.ativo=false;b.obj.visible=false;b.marca.visible=false}
  vulcFila=0;vulcTimer=3.2;vulcAvisou=false;vulcFaseAvisada=-1;luzLava.intensity=0;
}
function lancarBomba(vulc){
  const b=bombas.find(q=>!q.ativo);if(!b)return;
  const T=3.0+Math.random()*0.7,G=24;
  const tz=Math.min(pz-110,pz-vel*T+(Math.random()-0.5)*40);
  const lim=Math.max(4,hw(tz)-7);
  let offAlvo=Math.random()<0.45?ofs+(Math.random()-0.5)*16:(Math.random()*2-1)*lim;
  const ih=ilha(tz);if(ih>4&&Math.abs(offAlvo)<ih+4)offAlvo=(offAlvo<0?-1:1)*(ih+5+Math.random()*Math.max(1,lim-ih-6));
  b.alvo.set(cx(tz)+clamp(offAlvo,-lim,lim),0.4,tz);
  _vc.copy(vulc.obj.position);_vc.y+=vulc.crateraY*vulc.obj.scale.y;
  b.obj.position.copy(_vc);
  b.v.set((b.alvo.x-_vc.x)/T,(b.alvo.y-_vc.y)/T+0.5*G*T,(b.alvo.z-_vc.z)/T);
  b.t=0;b.T=T;b.ativo=true;b.obj.visible=true;
  b.marca.position.set(b.alvo.x,0.35,b.alvo.z);b.marca.visible=true;
  emitir(fogo,_vc,16,13,0.5,2.2,0xffffcc,0xff5a1a,1);
  emitir(fumaca,_vc,7,8,1.3,3.0,0x554840,0x2a2220,4);
}
function atualizarVulcao(dt){
  // posiciona o pool nos pontos próximos (só nas fases do vulcão há pontos)
  vulcCheckT-=dt;
  if(vulcCheckT<=0){vulcCheckT=0.4;
    const perto=VULC_SLOTS.filter(s=>s.z<pz+260&&s.z>pz-980);
    for(const v of vulcoes)if(v.slot&&perto.indexOf(v.slot)<0){v.slot=null;v.obj.visible=false}
    for(const s of perto){if(vulcoes.some(v=>v.slot===s))continue;
      const v=vulcoes.find(q=>!q.slot);if(!v)break;
      v.slot=s;
      v.obj.position.set(s.x,-8,s.z);v.obj.scale.setScalar(s.esc);v.obj.rotation.y=s.rot;v.obj.visible=true;   // base enterrada: os morros da margem encostam no cone, sem flutuar nem empilhar altura
    }
  }
  let ativo=null,melhor=1e9;
  for(const v of vulcoes){if(!v.slot)continue;
    const d=pz-v.slot.z; // positivo: vulcão à frente
    v.brilho.material.opacity=0.34+0.13*Math.sin(tempo*3.1+v.slot.z);
    if(d>-60&&d<650&&d<melhor){melhor=d;ativo=v}
  }
  matCratera.color.setHSL(0.055,1,0.52+0.09*Math.sin(tempo*4.3));
  if(ativo){_vc.copy(ativo.obj.position);_vc.y+=ativo.crateraY*ativo.obj.scale.y;
    luzLava.position.copy(_vc);luzLava.intensity=2.2+0.9*Math.sin(tempo*5.7);
    vulcFumT-=dt;
    if(vulcFumT<=0){vulcFumT=qual<=0.75?0.22:0.12;   // coluna de fumaça/cinzas saindo da cratera
      emitir(fumaca,_vc,3,4,3.4,7.5,0x4c4038,0x241c18,5);
      if(Math.random()<0.7)emitir(fogo,_vc,1,6,0.7,1.5,0xffcc66,0xff4400,2);}
  }else luzLava.intensity=0;
  // erupção: aviso (brilho + estrondo) ~1,2 s antes, depois a salva de bombas
  if(estado==="jogando"&&ativo){
    if(vulcFila>0){vulcFilaT-=dt;if(vulcFilaT<=0){vulcFilaT=0.38;vulcFila--;lancarBomba(ativo)}}
    else{vulcTimer-=dt;
      if(vulcTimer<=1.2&&!vulcAvisou){vulcAvisou=true;ativo.brilho.material.opacity=0.85;
        som.boom(true,clamp((ativo.obj.position.x-px)/60,-1,1),0.4);tremor=Math.max(tremor,0.22);
        if(vulcFaseAvisada!==faseAtual){vulcFaseAvisada=faseAtual;aviso("🌋 VULCÃO EM ERUPÇÃO! DESVIE DA LAVA",2.6)}}
      if(vulcTimer<=0){const f25=faseAtual>=24;
        vulcTimer=(f25?4.4:5.2)+Math.random()*2.4;vulcAvisou=false;
        vulcFila=Math.min(qual<=0.75?4:6,(f25?4:3)+((Math.random()*3)|0));vulcFilaT=0;
        _vc.copy(ativo.obj.position);_vc.y+=ativo.crateraY*ativo.obj.scale.y;
        explosao(_vc,true);}}
  }
  // bombas em voo (arco balístico) + marcador do ponto de queda
  for(const b of bombas){if(!b.ativo)continue;
    b.t+=dt;b.v.y-=24*dt;b.obj.position.addScaledVector(b.v,dt);
    b.obj.rotation.x+=dt*3.1;b.obj.rotation.z+=dt*2.3;
    if(Math.random()<(qual<=0.75?0.3:0.55))emitir(fogo,b.obj.position,1,2,0.45,1.7,0xffcc66,0xff4400,0);
    const resta=clamp(1-b.t/b.T,0,1);
    b.anel.scale.setScalar(0.75+resta*1.15);   // anel fecha conforme a bomba cai: dá pra ler o tempo de desvio
    b.anel.material.opacity=0.55+0.4*Math.sin(tempo*10);
    const p=b.obj.position;
    if(estado==="jogando"&&p.distanceTo(jato.position)<3.4){   // acerto direto: mesmo dano de míssil/mina (uma vida)
      b.ativo=false;b.obj.visible=false;b.marca.visible=false;explosao(p.clone(),false);bater();continue}
    if(p.y<=b.alvo.y+0.6||b.t>b.T+0.6){
      b.ativo=false;b.obj.visible=false;b.marca.visible=false;
      explosao(new THREE.Vector3(b.alvo.x,1.2,b.alvo.z),false);   // respingo de lava no rio/margem
      emitir(fogo,b.alvo,20,11,0.6,2.0,0xffffcc,0xff5a1a,3);
      if(estado==="jogando"&&Math.hypot(px-b.alvo.x,pz-b.alvo.z)<6)bater();   // caiu em cima: respingo acerta
    }
  }
}

/* ================= CONTROLES ================= */
let joy=0; // -1 a 1
const joyEl=$("joy"),knob=$("knob");
function joyMover(e){const r=joyEl.getBoundingClientRect();const max=r.width*0.36;const dx=clamp(e.clientX-(r.left+r.width/2),-max,max);joy=dx/max;knob.style.transform=`translate(calc(-50% + ${dx}px),-50%)`}
joyEl.addEventListener("pointerdown",e=>{e.preventDefault();try{joyEl.setPointerCapture(e.pointerId)}catch(_){}joyEl.classList.add("on");joyMover(e)});
joyEl.addEventListener("pointermove",e=>{if(joyEl.classList.contains("on"))joyMover(e)});
const joySolta=()=>{joyEl.classList.remove("on");joy=0;knob.style.transform="translate(-50%,-50%)"};
joyEl.addEventListener("pointerup",joySolta);joyEl.addEventListener("pointercancel",joySolta);
const teclas={};addEventListener("keydown",e=>{teclas[e.code]=true;if(e.code==="Space")e.preventDefault()});addEventListener("keyup",e=>teclas[e.code]=false);
// gatilho da metralhadora: só dispara enquanto o botão FOGO (ou Espaço) estiver pressionado
let gatilhoTouch=false;const fogoEl=$("fogoBtn");
fogoEl.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();try{fogoEl.setPointerCapture(e.pointerId)}catch(_){}gatilhoTouch=true;fogoEl.classList.add("on")});
const fogoSolta=()=>{gatilhoTouch=false;fogoEl.classList.remove("on")};
fogoEl.addEventListener("pointerup",fogoSolta);fogoEl.addEventListener("pointercancel",fogoSolta);fogoEl.addEventListener("lostpointercapture",fogoSolta);
addEventListener("blur",fogoSolta);
function gatilho(){return gatilhoTouch||!!teclas.Space||!!teclas.KeyZ||!!teclas.ControlLeft}
$("go").onclick=()=>novoJogo(0);// desbloqueio de áudio (iOS/Android exigem gesto de toque/clique; mantém tentando até o contexto estar "running")
const _liberar=()=>{try{const a=som.ctx();if(!a)return;som.carregar();
    if(a.state!=="running"&&!som.mudo){const r=a.resume();if(r&&r.catch)r.catch(()=>{})}
    if(!som._mudoOk){som._mudoOk=1;const b=a.createBuffer(1,1,22050),s=a.createBufferSource();s.buffer=b;s.connect(a.destination);s.start(0)}   // toca um quadro mudo: destrava o iOS
    }catch(e){}};
["pointerdown","touchend","click","keydown"].forEach(e=>addEventListener(e,_liberar,true));
setTimeout(()=>{try{som.carregar()}catch(e){}},400);   // decodifica os sons já ao abrir (não precisa de toque); o toque só libera a reprodução
document.addEventListener("visibilitychange",()=>{try{if(!document.hidden&&som.ac)som.ac.resume()}catch(e){}});
setInterval(()=>{try{const a=som.ac;if(a&&!document.hidden&&!pausado&&a.state!=="running")a.resume().catch(()=>{})}catch(e){}},1000);
document.addEventListener("pointerdown",e=>{if(e.target.closest&&e.target.closest("button")&&som.ac)som.tocar("clique",0.45,1)},true);
const mudoBtn=$("mudoBtn"),musBtn=$("musBtn");const _mb=()=>{mudoBtn.classList.toggle("off",som.mudoSfx);musBtn.classList.toggle("off",som.mudoMus)};_mb();
mudoBtn.addEventListener("pointerdown",e=>{e.stopPropagation();e.preventDefault();som.alternarSfx();_mb()});musBtn.addEventListener("pointerdown",e=>{e.stopPropagation();e.preventDefault();som.alternarMus();_mb()});
$("comoBtn").onclick=()=>$("ajuda").classList.toggle("on");$("again").onclick=()=>novoJogo(Math.min(faseAtual,load("rio3d_fase",0)));
$("iniciarBtn").onclick=comecarFase;
$("btnProx").onclick=()=>{som.parar("vitoria");$("faseConc").classList.remove("on");$("hud").classList.add("on");iniciarDecolagem(faseAtual+1)};
$("btnMaior").onclick=()=>{som.parar("vitoria");$("faseConc").classList.remove("on");$("hud").classList.add("on");iniciarDecolagem(Math.min(load("rio3d_fase",0),FASES.length-1))};
$("btnRep").onclick=()=>{som.parar("vitoria");$("faseConc").classList.remove("on");$("hud").classList.add("on");pontos=snap?snap.pontos:pontos;vidas=snap?snap.vidas:vidas;iniciarDecolagem(faseAtual)};
{const lib=load("rio3d_fase",0);if(lib>0){const b=$("continuar");b.style.display="block";b.textContent="CONTINUAR DA FASE "+(lib+1);b.onclick=()=>novoJogo(lib)}}
$("wa").onclick=()=>{const t=`Fiz ${pontos} pontos e derrubei ${secao} pontes no RIO DE FOGO ✈️🔥 Duvido você ir mais longe: ${location.href.split("#")[0]}`;window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank")};


/* ================= MAPINHA RETRÔ (visão de cima) ================= */
const mapaCv=$("mapa"),mctx=mapaCv.getContext("2d");
const MW=120,MH=170;mapaCv.width=MW*2;mapaCv.height=MH*2;mctx.scale(2,2);
const M_FRENTE=300,M_ATRAS=30,M_LARG=150; // unidades do mundo mostradas
function desenharMapa(){
  const esc=MH/(M_FRENTE+M_ATRAS),ex=MW/M_LARG,c0=cx(pz);
  const wzDe=y=>pz-M_FRENTE+y/esc; // y=0 é o topo (mais à frente)
  const sx=x=>MW/2+(x-c0)*ex;
  mctx.fillStyle="#2f6b2a";mctx.fillRect(0,0,MW,MH);
  for(let y=0;y<MH;y+=2){const z=wzDe(y);const L=sx(cx(z)-hw(z)),R=sx(cx(z)+hw(z));
    mctx.fillStyle="#d8c58e";mctx.fillRect(L-2,y,R-L+4,2);
    mctx.fillStyle="#2a62b8";mctx.fillRect(L,y,R-L,2);
    {const ih=ilha(z);if(ih>0.5){const a=sx(cx(z)-ih),b=sx(cx(z)+ih);mctx.fillStyle="#d8c58e";mctx.fillRect(a-1,y,b-a+2,2);mctx.fillStyle="#3f8a34";mctx.fillRect(a+1,y,b-a-2,2)}}
    if(((z|0)>>3)%6===0){mctx.fillStyle="#24561f";mctx.fillRect(L-14,y,6,2);mctx.fillRect(R+8,y,6,2)}}
  const yDe=z=>(z-(pz-M_FRENTE))*esc;
  for(const e of ents){if(!e.vivo)continue;const y=yDe(e.z);if(y<-6||y>MH+6)continue;const x=sx(e.x);
    if(e.t==="ponte"){mctx.fillStyle="#9a9a9a";mctx.fillRect(sx(cx(e.z)-hw(e.z)-6),y-2,(hw(e.z)*2+12)*ex,4);mctx.fillStyle="#ffd23d";mctx.fillRect(sx(cx(e.z)-hw(e.z)-6),y-0.5,(hw(e.z)*2+12)*ex,1)}
    else if(e.t==="comb"){mctx.fillStyle="#e03a3a";mctx.fillRect(x-3,y-5,6,10);mctx.fillStyle="#fff";mctx.fillRect(x-3,y-2,6,1.5);mctx.fillRect(x-3,y+1.5,6,1.5)}
    else if(e.t==="barco"){mctx.fillStyle="#1d1d1d";mctx.beginPath();mctx.moveTo(x-5,y-1.5);mctx.lineTo(x+5,y-1.5);mctx.lineTo(x+3.5,y+2);mctx.lineTo(x-3.5,y+2);mctx.fill();mctx.fillStyle="#ddd";mctx.fillRect(x-1.5,y-3,3,2)}
    else if(e.t==="heli"){mctx.fillStyle="#3a4a2a";mctx.fillRect(x-2.5,y-2,5,4);mctx.fillRect(x+2,y-0.5,4,1);mctx.fillStyle="#111";mctx.fillRect(x-5,y-2.6,10,0.9)}
    else if(e.t==="canhao"){mctx.fillStyle="#6b6b5a";mctx.fillRect(x-3,y-3,6,6);mctx.fillStyle="#ff5a3a";mctx.fillRect(x-1,y-1,2,2)}
    else if(e.t==="navio"){mctx.fillStyle=e.boss?"#ff3a3a":"#6a7480";mctx.fillRect(x-e.r*ex*0.7,y-4,e.r*ex*1.4,8);mctx.fillStyle="#fff";mctx.fillRect(x-1,y-2,2,4)}
    else if(e.t==="lancha"){mctx.fillStyle="#d24a3a";mctx.fillRect(x-1.5,y-4,3,8)}
    else if(e.t==="drone"){mctx.fillStyle="#ff3a1a";mctx.beginPath();mctx.arc(x,y,2.5,0,6.29);mctx.fill()}
    else if(e.t==="obst"){mctx.fillStyle=e.tp==="mina"?"#ff4a3a":e.tp==="gelo"?"#bfe8ff":"#8a7a62";mctx.fillRect(x-2.5,y-2.5,5,5)}
    else if(e.t==="jato"){mctx.fillStyle="#c23a3a";mctx.beginPath();mctx.moveTo(x+(e.vx>0?5:-5),y);mctx.lineTo(x-(e.vx>0?4:-4),y-3);mctx.lineTo(x-(e.vx>0?4:-4),y+3);mctx.fill()}}
  mctx.fillStyle="#ff8a2a";for(const p of projs){const y=yDe(p.obj.position.z);if(y>=0&&y<=MH){mctx.beginPath();mctx.arc(sx(p.obj.position.x),y,1.8,0,6.29);mctx.fill()}}
  mctx.fillStyle="#fff59a";for(const b of balas){const y=yDe(b.obj.position.z);if(y>=0&&y<=MH)mctx.fillRect(sx(b.obj.position.x)-0.5,y-1.5,1,3)}
  if(estado==="jogando"||estado==="morto"){const y=yDe(pz),x=sx(px);
    mctx.fillStyle=estado==="morto"?"#ff7a2e":"#ffd23d";mctx.beginPath();mctx.moveTo(x,y-6);mctx.lineTo(x+5,y+3);mctx.lineTo(x+1.5,y+2);mctx.lineTo(x,y+4);mctx.lineTo(x-1.5,y+2);mctx.lineTo(x-5,y+3);mctx.closePath();mctx.fill();
    mctx.strokeStyle="rgba(0,0,0,.6)";mctx.lineWidth=0.8;mctx.stroke()}
  // linhas de varredura para o ar retrô
  mctx.fillStyle="rgba(0,0,0,.12)";for(let y=0;y<MH;y+=3)mctx.fillRect(0,y,MW,1);
}


/* ================= BASES AÉREAS (fim/início de fase) ================= */
const BASES={};
function baseDaFase(k){ // base localizada no início da fase k (= fim da fase k-1)
  if(BASES[k])return BASES[k];const D=baseDados(k);
  return(BASES[k]={k,...D,obj:null});
}
function corrDec(x,z){for(let k=0;k<=FASES.length;k++){const zb=-FASE_INI[k]*PONTE_CADA-240;const dz=zb-z;if(dz<-(BZ+700)||dz>BZ+460)continue;if(Math.abs(dz)<BZ-40)continue;const B=baseDados(k);if(Math.abs(x-B.bx)<75)return true}return false}   // corredores de aproximação e decolagem: sem árvores nem rochas altas
function naBase(x,z){for(let k=0;k<=FASES.length;k++){const zb=-FASE_INI[k]*PONTE_CADA-240;if(Math.abs(z-zb)>BZ+6)continue;const B=baseDados(k);const u=B.lado*(x-B.bx);if(u>BX0-6&&u<BX1+6)return true}return false}
const matAsfalto=new THREE.MeshStandardMaterial({color:0xcfcfcf,roughness:0.88,map:texRep("asfalto",3,52)});
const matHangar=new THREE.MeshStandardMaterial({color:0xe4e8ec,metalness:0.55,roughness:0.42,side:THREE.DoubleSide,map:texRep("metal",7,2)});
const MB={};function matsBase(){if(MB.ok)return MB;Object.assign(MB,{ok:1,
  acost:new THREE.MeshStandardMaterial({color:0x9a9890,roughness:0.95,map:texRep("concreto",2,26)}),
  taxi:new THREE.MeshStandardMaterial({color:0xb8b8b8,roughness:0.9,map:texRep("asfalto",2,16)}),
  parede:new THREE.MeshStandardMaterial({color:0xc9c4b8,roughness:0.9,map:texRep("concreto",2,1)}),
  telhado:new THREE.MeshStandardMaterial({color:0x8e979e,metalness:0.5,roughness:0.5,map:texRep("metal",4,2),side:THREE.DoubleSide}),
  galpao:new THREE.MeshStandardMaterial({color:0xa3a888,metalness:0.4,roughness:0.55,map:texRep("metal",5,1)}),
  escuro:new THREE.MeshStandardMaterial({color:0x15181b,roughness:0.9}),
  vidro:new THREE.MeshStandardMaterial({color:0x29475a,metalness:0.9,roughness:0.08,envMapIntensity:2}),
  oliva:new THREE.MeshStandardMaterial({color:0x5a6640,roughness:0.75}),oliva2:new THREE.MeshStandardMaterial({color:0x4a5535,roughness:0.85}),
  lona:new THREE.MeshStandardMaterial({color:0x6b6a48,roughness:1,side:THREE.DoubleSide}),
  branco:new THREE.MeshStandardMaterial({color:0xeeeeea,roughness:0.6}),verm:new THREE.MeshStandardMaterial({color:0xb52a22,roughness:0.6}),
  amarelo:new THREE.MeshBasicMaterial({color:0xffc53d}),preto:new THREE.MeshBasicMaterial({color:0x111111}),
  sacos:new THREE.MeshStandardMaterial({color:0x9a8660,roughness:1}),aco:new THREE.MeshStandardMaterial({color:0x5c636a,metalness:0.6,roughness:0.45}),
  pneu:new THREE.MeshStandardMaterial({color:0x111111,roughness:0.95}),
  cerca:new THREE.MeshStandardMaterial({map:texCerca(),transparent:true,alphaTest:0.35,side:THREE.DoubleSide,roughness:0.6,metalness:0.5}),
  luzB:new THREE.MeshBasicMaterial({color:0xffffff})});return MB}
function texCerca(){const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.strokeStyle="rgba(190,195,200,1)";g.lineWidth=2;
  for(let i=-64;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.stroke();g.beginPath();g.moveTo(i+64,0);g.lineTo(i,64);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function texTexto(txt,w,h,cor,fundo,fonte){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");if(fundo){g.fillStyle=fundo;g.fillRect(0,0,w,h)}
  g.fillStyle=cor;g.font=fonte||`bold ${h*0.7|0}px sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(txt,w/2,h/2+2);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function texPista(){const c=document.createElement("canvas");c.width=128;c.height=2048;const g=c.getContext("2d");
  g.clearRect(0,0,128,2048);
  g.fillStyle="rgba(15,15,15,.45)";for(let i=0;i<70;i++){const y=(Math.random()<0.5?260+Math.random()*320:1470+Math.random()*320);g.fillRect(44+Math.random()*40,y,2+Math.random()*3,30+Math.random()*90)}
  g.fillStyle="#f2f2f2";g.fillRect(4,0,4,2048);g.fillRect(120,0,4,2048);
  for(let y=260;y<1790;y+=86)g.fillRect(62,y,4,46);
  for(const y0 of[20,1972])for(let i=0;i<8;i++)if(i!==3&&i!==4)g.fillRect(12+i*14,y0,8,56);
  g.font="bold 64px sans-serif";g.textAlign="center";g.save();g.translate(64,190);g.fillText("09",0,0);g.restore();g.save();g.translate(64,1858);g.rotate(Math.PI);g.fillText("27",0,0);g.restore();
  for(const y0 of[400,1560]){g.fillRect(24,y0,16,90);g.fillRect(88,y0,16,90)}
  for(const y0 of[300,560,1400,1660])for(const x of[22,96]){g.fillRect(x,y0,4,40);g.fillRect(x+6,y0,4,40);g.fillRect(x+12,y0,4,40)}
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t}
function texChevron(){const c=document.createElement("canvas");c.width=128;c.height=128;const g=c.getContext("2d");g.strokeStyle="#f2c230";g.lineWidth=9;
  for(let y=-20;y<160;y+=42){g.beginPath();g.moveTo(8,y);g.lineTo(64,y+40);g.lineTo(120,y);g.stroke()}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
let _texPista=null,_texChev=null;const radaresBase=[];
/* ---------- variedade dos aeroportos: cada base tem tema próprio (hangar, zona de apoio, combustível e árvores) ---------- */
const TEMAS=[
  {nome:"Alfa",hg:"arco",cor:0xe4e8ec,zA:"galpoes",comb:"cil2",arv:"pinho",fila:[20,34,48]},
  {nome:"Blindados",hg:"ret",cor:0x98a67f,zA:"blindados",comb:"cil4",arv:"pinho",fila:[24,40]},
  {nome:"Litoral",hg:"serra",cor:0xd3e2ea,zA:"esporte",comb:"esf3",arv:"palmeira",fila:[20,36,52]},
  {nome:"Logística",hg:"ret",cor:0xb7b7ae,zA:"conteineres",comb:"cil1",arv:"redonda",fila:[28,44]},
  {nome:"Administração",hg:"arco",cor:0xcaa68d,zA:"admin",comb:"esf2",arv:"cipreste",fila:[22,38,54]},
  {nome:"Acampamento",hg:"gable",cor:0xa9b595,zA:"acampamento",comb:"cil3",arv:"seca",fila:[26,42]}];
function temaBase(k){const T=k===0?TEMAS[0]:TEMAS[1+((k-1)%5)];const v=k===0?0:((k-1)/5)|0;   // 2ª volta pelos temas: outra cor de hangar e as filas trocadas
  return{...T,k,v,cor:[T.cor,0xe8d9b0,0xb9cfe0][v%3],fila:v?T.fila.map(u=>u+4):T.fila}}
function texQuadra(){const w=240,h=448,c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
  g.fillStyle="#3f8f5a";g.fillRect(0,0,w,h);g.fillStyle="#2f6fb5";g.fillRect(16,16,w-32,h-32);g.strokeStyle="#f4f4f0";g.lineWidth=4;g.strokeRect(16,16,w-32,h-32);
  g.beginPath();g.moveTo(16,h/2);g.lineTo(w-16,h/2);g.stroke();g.beginPath();g.arc(w/2,h/2,34,0,7);g.stroke();
  for(const s of[0,1]){g.save();if(s){g.translate(w,h);g.rotate(Math.PI)}g.strokeRect(w/2-48,16,96,100);g.beginPath();g.arc(w/2,116,34,0,Math.PI);g.stroke();g.beginPath();g.arc(w/2,16,150,0.62,Math.PI-0.62);g.stroke();g.restore()}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function texCampo(){const w=192,h=352,c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
  for(let i=0;i<11;i++){g.fillStyle=i%2?"#4c9a45":"#448f3e";g.fillRect(0,i*h/11,w,h/11+1)}
  g.strokeStyle="#f4f4f0";g.lineWidth=3;g.strokeRect(10,10,w-20,h-20);g.beginPath();g.moveTo(10,h/2);g.lineTo(w-10,h/2);g.stroke();g.beginPath();g.arc(w/2,h/2,26,0,7);g.stroke();
  for(const s of[0,1]){g.save();if(s){g.translate(w,h);g.rotate(Math.PI)}g.strokeRect(w/2-44,10,88,44);g.strokeRect(w/2-20,10,40,16);g.restore()}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
let _texQuadra=null,_texCampo=null;const MT={};
function matsTema(){if(MT.ok)return MT;const S=(c,r,m)=>new THREE.MeshStandardMaterial({color:c,roughness:r||0.8,metalness:m||0});
  Object.assign(MT,{ok:1,marrom:S(0x5b4330,0.95),verdeEsc:S(0x2f5a2c,0.9),verde:S(0x4a7d36,0.9),verdeClaro:S(0x6a9a45,0.9),seco:S(0x8c7d4a,0.95),palma:S(0x3f7a30,0.9),
    cont:[S(0xb5372b,0.6,0.3),S(0x2e5f9e,0.6,0.3),S(0x3f7d4a,0.6,0.3),S(0xd8a52e,0.6,0.3),S(0xdedede,0.6,0.3)],
    tenda:S(0x75794f,1),tendaB:S(0x8a8566,1),asfaltoEsc:Object.assign(S(0x3a3d40,0.95),{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),predio:S(0xe6e1d3,0.85),arquib:S(0xa7a79f,0.9),
    carros:[0xc0392b,0x2c6fbb,0xe8e8e8,0x222222,0xd4a017,0x6b7b8c].map(c=>S(c,0.5,0.4)),tela:new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.7})});return MT}
const _arvGeo={};
function arvoresBase(g,tipo,pts){const X=matsTema();if(!pts.length)return;
  const parte=(geo,mat)=>({geo,mat});let P;
  if(!_arvGeo[tipo]){const gm=(geo,y)=>{geo.translate(0,y,0);return geo};
    if(tipo==="pinho")P=[parte(gm(new THREE.CylinderGeometry(0.25,0.33,1.8,6),0.9),X.marrom),parte(gm(new THREE.ConeGeometry(2.3,4.6,8),3.9),X.verdeEsc),parte(gm(new THREE.ConeGeometry(1.7,3.8,8),6.1),X.verdeEsc)];
    else if(tipo==="redonda")P=[parte(gm(new THREE.CylinderGeometry(0.3,0.42,2.8,6),1.4),X.marrom),parte(gm(new THREE.IcosahedronGeometry(2.6,0),4.4),X.verde),parte(gm(new THREE.IcosahedronGeometry(1.8,0),6.2),X.verdeClaro)];
    else if(tipo==="cipreste")P=[parte(gm(new THREE.CylinderGeometry(0.2,0.3,1.2,6),0.6),X.marrom),parte(gm(new THREE.ConeGeometry(1.25,10,8),6.2),X.verdeEsc)];
    else if(tipo==="seca")P=[parte(gm(new THREE.CylinderGeometry(0.2,0.34,4.2,5),2.1),X.marrom),parte(gm(new THREE.IcosahedronGeometry(1.5,0),4.6),X.seco),parte(gm(new THREE.IcosahedronGeometry(1.1,0),3.3),X.seco)];
    else{P=[parte(gm(new THREE.CylinderGeometry(0.2,0.34,7.4,6),3.7),X.marrom)];   // palmeira: tronco + 5 folhas caídas
      for(let k=0;k<5;k++){const f=new THREE.ConeGeometry(0.55,3.8,4);f.rotateZ(-Math.PI/2-0.45);f.translate(1.7,0,0);f.rotateY(k*1.2566);f.translate(0,7.3,0);P.push(parte(f,X.palma))}}
    _arvGeo[tipo]=P}
  P=_arvGeo[tipo];const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new THREE.Vector3(),sc=new THREE.Vector3();
  for(const pt of P){const im=new THREE.InstancedMesh(pt.geo,pt.mat,pts.length);im.frustumCulled=false;
    pts.forEach((a,i)=>{e.set(0,a[2]||0,0);q.setFromEuler(e);const s=a[3]||1;p.set(a[0],0,a[1]);sc.set(s,s,s);m.compose(p,q,sc);im.setMatrixAt(i,m)});g.add(im)}}
function pontosArvores(B,T){const pts=[],r=(i)=>((Math.sin(i*91.7+B.k*13.1)*43758.5)%1+1)%1;let i=0;
  for(let z=-150;z<=150;z+=17){i++;if(Math.abs(z-140)<10||Math.abs(z+128)<12)continue;pts.push([70.6+r(i)*1.6,z+r(i+7)*6,r(i+3)*6.28,0.85+r(i+5)*0.5])}
  for(let z=-105;z<=100;z+=19){i++;pts.push([-14.6-r(i)*0.8,z+r(i+7)*6,r(i+3)*6.28,0.8+r(i+5)*0.5])}
  for(let u=-6;u<=66;u+=18){i++;pts.push([u+r(i)*5,-172+r(i+4)*2,r(i+3)*6.28,0.8+r(i+5)*0.5])}
  if(T.arv==="palmeira"||T.arv==="redonda")for(let z=-20;z<=20;z+=20)pts.push([40+r(z),z+60+r(z+5)*5,r(z+3)*6.28,1]);   // grupinho perto da torre
  return pts}

/* hangares alternativos (a porta fica sempre em u0, voltada para a pista, como no hangar em arco) */
function hangarTema(C,tipo,u0,z,r,len,num,MH){const {add,M,legivel}=C;
  const he=tipo==="ret"?r*1.15:r*0.85,hr=r*1.3;
  for(const sz of[-1,1])add(new THREE.BoxGeometry(len,he,0.4),MH,u0+len/2,he/2,z+sz*r);   // paredes laterais
  add(new THREE.BoxGeometry(0.4,he,2*r),MH,u0+len,he/2,z);                                 // fundo
  if(tipo==="ret"){add(new THREE.BoxGeometry(len+0.8,0.5,2*r+0.8),M.telhado,u0+len/2,he+0.25,z);add(new THREE.BoxGeometry(0.5,0.7,2*r+1.2),M.amarelo,u0-0.65,he+0.05,z,{semSombra:1})}
  else if(tipo==="gable"){const th=Math.atan((hr-he)/r),sl=Math.hypot(r,hr-he);
    for(const sz of[-1,1])add(new THREE.BoxGeometry(len+0.8,0.3,sl+0.6),M.telhado,u0+len/2,(he+hr)/2+0.1,z+sz*r/2,{rx:sz*th});
    const sh=new THREE.Shape();sh.moveTo(-r,he);sh.lineTo(r,he);sh.lineTo(0,hr);const tri=new THREE.ShapeGeometry(sh);add(tri,MH,u0+len,0,z,{ry:Math.PI/2});add(tri,MH,u0,0,z,{ry:Math.PI/2,semSombra:1})}
  else{const w=2*r/3,rise=3.4,th=Math.atan(rise/w),sl=Math.hypot(w,rise);   // dente de serra com vidro
    add(new THREE.BoxGeometry(len+0.8,0.3,2*r+0.8),M.telhado,u0+len/2,he+0.1,z,{semSombra:1});
    for(let i=0;i<3;i++){const zc=z-r+w*(i+0.5);add(new THREE.BoxGeometry(len+0.8,0.3,sl),M.telhado,u0+len/2,he+rise/2+0.15,zc,{rx:-th});add(new THREE.BoxGeometry(len+0.6,rise,0.12),M.vidro,u0+len/2,he+rise/2+0.1,zc+w/2,{semSombra:1})}}
  for(const sz of[-1,1]){add(new THREE.BoxGeometry(6,3.4,4),M.parede,u0+len*0.62,1.7,z+sz*(r+2.1));add(new THREE.BoxGeometry(6.4,0.25,4.4),M.telhado,u0+len*0.62,3.5,z+sz*(r+2.1));
    add(new THREE.BoxGeometry(4.5,0.7,0.05),M.vidro,u0+len*0.62,2.1,z+sz*(r+4.12),{semSombra:1})}
  const placa=add(new THREE.PlaneGeometry(3.2,1.8),new THREE.MeshBasicMaterial({map:texTexto(String(num),128,72,"#111","#ffc53d")}),u0-0.15,he*0.78,z,{ry:-Math.PI/2,semSombra:1});legivel(placa);
  for(let k=1;k<4;k++)add(new THREE.SphereGeometry(0.18,6,4),M.luzB,u0+len*k/4,he*0.94,z,{semSombra:1})}

/* tanque de guerra, quadra, campo, contêineres, tendas etc. */
function modulosTema(C){const {g,add,chao,sombra,M}=C,X=matsTema();
  const grupo=(u,z,ry)=>{const c=new THREE.Group();c.position.set(u,0,z);c.rotation.y=ry||0;g.add(c);return c};
  const sombrear=c=>c.traverse(m=>{if(m.isMesh)sombra.push(m)});
  const tanque=(u,z,ry,mat)=>{const c=grupo(u,z,ry),o={pai:c};
    add(new THREE.BoxGeometry(3.2,1.0,6.0),mat,0,1.2,0,o);add(new THREE.BoxGeometry(3.2,0.55,1.6),mat,0,1.05,-3.35,{pai:c,rx:0.55});   // casco e proa inclinada
    for(const sx of[-1,1]){add(new THREE.BoxGeometry(0.95,1.2,7.0),M.escuro,sx*1.95,0.72,0,o);add(new THREE.BoxGeometry(1.15,0.14,7.2),mat,sx*1.95,1.42,0,o);
      for(let k=-3;k<=3;k+=1.5)add(new THREE.CylinderGeometry(0.46,0.46,0.12,10),M.aco,sx*2.45,0.62,k,{pai:c,rz:Math.PI/2})}
    add(new THREE.CylinderGeometry(1.3,1.6,0.9,8),mat,0,2.15,0.5,o);add(new THREE.BoxGeometry(1.1,0.75,0.9),mat,0,2.2,-0.9,o);
    add(new THREE.CylinderGeometry(0.12,0.16,4.6,8),M.aco,0,2.25,-3.2,{pai:c,rx:Math.PI/2});add(new THREE.CylinderGeometry(0.3,0.3,0.7,8),M.escuro,0,1.35,-1.5,{pai:c,rx:Math.PI/2});
    add(new THREE.CylinderGeometry(0.38,0.38,0.2,8),M.escuro,0.55,2.7,1.0,o);add(new THREE.CylinderGeometry(0.05,0.05,0.9,6),M.aco,-0.5,2.9,0.9,{pai:c,rx:Math.PI/2});sombrear(c)};
  const tendaMil=(u,z,ry,mat)=>{const c=grupo(u,z,ry),o={pai:c},a=Math.atan2(2.0,1.9),sl=Math.hypot(1.9,2.0);
    add(new THREE.BoxGeometry(sl,0.08,6),mat,-0.95,1.0,0,{pai:c,rz:a});add(new THREE.BoxGeometry(sl,0.08,6),mat,0.95,1.0,0,{pai:c,rz:-a});
    const sh=new THREE.Shape();sh.moveTo(-1.9,0);sh.lineTo(1.9,0);sh.lineTo(0,2.0);const tri=new THREE.ShapeGeometry(sh);const tm=new THREE.MeshStandardMaterial({color:0x4d5035,roughness:1,side:THREE.DoubleSide});
    add(tri,tm,0,0,-3,{pai:c});add(tri,tm,0,0,3,{pai:c});sombrear(c)};
  const bunker=(u,z,ry)=>{const c=grupo(u,z,ry),o={pai:c};add(new THREE.BoxGeometry(7,2.4,5),M.acost,0,1.2,0,o);add(new THREE.BoxGeometry(7.6,0.5,5.6),M.acost,0,2.5,0,o);
    const m=new THREE.Mesh(new THREE.SphereGeometry(4.2,12,6,0,Math.PI*2,0,1.2),X.verde);m.scale.set(1.15,0.55,0.95);m.position.set(0,2.6,0);c.add(m);add(new THREE.BoxGeometry(2.4,1.6,0.2),M.escuro,0,0.9,2.55,o);sombrear(c)};
  const antena=(u,z)=>{const c=grupo(u,z,0),o={pai:c};for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]])add(new THREE.BoxGeometry(0.2,28,0.2),M.aco,a*1.2,14,b*1.2,{pai:c,rx:b*0.02,rz:-a*0.02});
    for(let y=3;y<27;y+=4.5)add(new THREE.BoxGeometry(2.6,0.1,2.6),M.aco,0,y,0,o);add(new THREE.CylinderGeometry(0.06,0.06,6),M.aco,0,31,0,o);
    add(new THREE.SphereGeometry(0.3,8,6),new THREE.MeshBasicMaterial({color:0xff2020}),0,34.2,0,{pai:c,semSombra:1});sombrear(c)};
  const container=(u,z,y,i,ry)=>{const m=add(new THREE.BoxGeometry(2.5,2.6,6.1),X.cont[i%5],u,y,z,{ry:ry||0});return m};
  const quadra=(u,z)=>{if(!_texQuadra)_texQuadra=texQuadra();
    chao(15,28,new THREE.MeshStandardMaterial({map:_texQuadra,roughness:0.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),u,z,0.06).renderOrder=1;
    for(const sz of[-1,1]){const zz=z+sz*13.2;add(new THREE.CylinderGeometry(0.1,0.1,3.4,6),M.aco,u,1.7,zz+sz*0.9);add(new THREE.BoxGeometry(1.8,1.05,0.07),M.branco,u,3.25,zz+sz*0.2,{semSombra:1});
      add(new THREE.TorusGeometry(0.23,0.025,5,14),M.verm,u,2.95,zz-sz*0.3,{rx:Math.PI/2,semSombra:1})}
    for(let i=0;i<3;i++)add(new THREE.BoxGeometry(2.0,0.6+i*0.6,16),X.arquib,u+10.5+i*1.6,(0.6+i*0.6)/2,z)};   // arquibancada
  const campo=(u,z)=>{if(!_texCampo)_texCampo=texCampo();
    chao(24,44,new THREE.MeshStandardMaterial({map:_texCampo,roughness:0.95,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),u,z,0.05).renderOrder=1;
    for(const sz of[-1,1]){const zz=z+sz*22;for(const sx of[-1,1])add(new THREE.CylinderGeometry(0.07,0.07,2.4,6),M.branco,u+sx*3.6,1.2,zz,{semSombra:1});add(new THREE.CylinderGeometry(0.07,0.07,7.2,6),M.branco,u,2.4,zz,{rz:Math.PI/2,semSombra:1})}};
  const carro=(u,z,ry,mat)=>{const c=grupo(u,z,ry),o={pai:c};add(new THREE.BoxGeometry(1.8,0.65,4.1),mat,0,0.75,0,o);add(new THREE.BoxGeometry(1.6,0.55,2.1),M.vidro,0,1.3,-0.15,o);
    for(const sx of[-0.9,0.9])for(const sz of[-1.3,1.3])add(new THREE.CylinderGeometry(0.34,0.34,0.25,8),M.pneu,sx,0.34,sz,{pai:c,rz:Math.PI/2});sombrear(c)};
  return{tanque,tendaMil,bunker,antena,container,quadra,campo,carro,grupo,sombrear}}

function zonaTema(C,T){const {add,chao,M,g}=C,X=matsTema(),Z=modulosTema(C);
  if(T.zA==="blindados"){for(const u of[53,64])for(let z=30;z<=100;z+=14)Z.tanque(u,z,0,(u+z)%28<14?M.oliva:M.oliva2);
    add(new THREE.BoxGeometry(18,0.1,86),M.taxi,58.5,0.03,65,{semSombra:1}).receiveShadow=true}
  else if(T.zA==="esporte"){Z.quadra(57,38);Z.campo(58.5,96)}
  else if(T.zA==="conteineres"){let n=0;for(const u of[51.5,54.5,62.5,65.5])for(let z=28;z<=92;z+=6.5){const alt=1+(((n*7+u)|0)%3);n++;for(let a=0;a<alt;a++)Z.container(u,z,1.3+a*2.6,n+a)}
    for(const z of[56,70]){for(const u of[48,69])add(new THREE.BoxGeometry(0.7,12.5,0.7),M.aco,u,6.25,z);add(new THREE.BoxGeometry(22,0.9,1.3),M.verm,58.5,12.6,z)}
    for(const z of[108,121]){add(new THREE.CylinderGeometry(3.2,3.2,14,16),M.branco,60,7,z);add(new THREE.ConeGeometry(3.3,2.2,16),M.aco,60,15.1,z);add(new THREE.CylinderGeometry(3.25,3.25,0.8,16),M.verm,60,4,z)}}
  else if(T.zA==="admin"){add(new THREE.BoxGeometry(11,7.5,22),X.predio,57,3.75,40);add(new THREE.BoxGeometry(11.6,0.5,22.6),M.telhado,57,7.75,40);
    for(const sy of[2.2,5.2])add(new THREE.BoxGeometry(0.06,1.3,19),M.vidro,51.45,sy,40,{semSombra:1});
    chao(24,42,X.asfaltoEsc,59,89,0.04).receiveShadow=true;let i=0;
    for(const u of[50,54,64,68])for(let z=72;z<=106;z+=5.5){Z.carro(u,z,u<58?0:Math.PI,X.carros[(i++)%6])}
    for(let z=70;z<=108;z+=3.2)chao(0.15,2.2,M.branco,59,z,0.06);Z.quadra(57,130)}
  else if(T.zA==="acampamento"){for(const u of[51,63])for(let z=30;z<=90;z+=10)Z.tendaMil(u,z,0,(u+z)%20<10?X.tenda:X.tendaB);
    Z.bunker(57,108,0);Z.bunker(66,118,0.4);Z.antena(69,46);
    for(let z=26;z<=96;z+=7)add(new THREE.CylinderGeometry(0.1,0.1,1.2,5),M.marrom||M.aco,57,0.6,z,{semSombra:1});
    add(new THREE.CylinderGeometry(1,1,0.5,10),M.verm,56,0.25,60)}   // fogueira
  else if(T.zA==="galpoes"){}}   // base 1: galpões originais

function combustivelTema(C,T){const {add,M}=C;
  const cil=(u,z,r,h)=>{add(new THREE.CylinderGeometry(r,r,h,20),M.branco,u,h/2,z);add(new THREE.CylinderGeometry(r+0.05,r+0.05,0.8,20),M.verm,u,h*0.72,z);add(new THREE.SphereGeometry(r,20,6,0,Math.PI*2,0,0.4),M.branco,u,h+r*0.2,z)};
  const esf=(u,z,r)=>{add(new THREE.SphereGeometry(r,16,12),M.branco,u,r+1.8,z);for(let k=0;k<4;k++){const a=k*Math.PI/2+0.78;add(new THREE.CylinderGeometry(0.2,0.2,2.4,6),M.aco,u+Math.cos(a)*r*0.65,1.2,z+Math.sin(a)*r*0.65)}};
  const hor=(u,z)=>{add(new THREE.CapsuleGeometry(2.2,9,4,12),M.branco,u,3.2,z,{rx:Math.PI/2});add(new THREE.BoxGeometry(0.5,2,6),M.aco,u,1,z-1)};
  if(T.comb==="cil2"){cil(54,-165,4,6);cil(66,-165,4,6)}
  else if(T.comb==="cil4"){for(const u of[58,68])for(const z of[-168,-154])cil(u,z,3,5)}
  else if(T.comb==="esf3"){for(const u of[50,60,70])esf(u,-165,4.2)}
  else if(T.comb==="cil1"){cil(60,-160,7,9)}
  else if(T.comb==="esf2"){esf(55,-165,5);esf(67,-165,5)}
  else if(T.comb==="cil3"){for(const u of[56,63,70])hor(u,-160)}}

function construirBase(B){
  const M=matsBase();const L=B.lado;const T=temaBase(B.k);
  for(let i=radaresBase.length-1;i>=0;i--){const r=radaresBase[i];if(!(r.parent&&r.parent.parent))radaresBase.splice(i,1)}
  const g=new THREE.Group();g.position.set(B.bx,B.hb,B.zb);g.scale.x=L;   // coordenadas locais: u (para longe do rio), y, z
  const sombra=[];
  const add=(geo,mat,u,y,z,o)=>{const m=new THREE.Mesh(geo,mat);m.position.set(u,y,z);if(o){if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;if(o.rz)m.rotation.z=o.rz;if(o.pai){o.pai.add(m);return m}}g.add(m);if(!o||!o.semSombra)sombra.push(m);return m};
  const chao=(w,d,mat,u,z,y)=>{const m=add(new THREE.PlaneGeometry(w,d),mat,u,y,z,{rx:-Math.PI/2,semSombra:1});m.receiveShadow=true;return m};
  const legivel=m=>{m.scale.x*=L;return m};
  // ---- pista ----
  if(!_texPista){_texPista=texPista();_texChev=texChevron()}
  chao(22,300,M.acost,0,0,0.02);chao(16,290,matAsfalto,0,0,0.04);
  legivel(chao(16,290,new THREE.MeshStandardMaterial({map:_texPista,transparent:true,roughness:0.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,0,0.07));
  for(const sz of[-1,1]){const cv=chao(16,14,new THREE.MeshStandardMaterial({color:0x6a6a6a,map:_texChev,roughness:0.9}),0,sz*153,0.04);cv.rotation.z=sz>0?0:Math.PI}
  // pistas de taxiamento e pátio
  chao(46,140,M.taxi,33,-60,0.03);
  chao(8,150,M.taxi,15,85,0.03);chao(15.5,19,M.taxi,7,128,0.03);chao(12,8,M.taxi,7,150,0.03);chao(12,8,M.taxi,7,20,0.03);
  for(let z=16;z<158;z+=4)chao(0.25,2,M.amarelo,15,z,0.06);
  for(let u=2;u<15;u+=3){chao(2,0.25,M.amarelo,u,150,0.06);chao(2,0.25,M.amarelo,u,20,0.06)}
  for(const z of[-80,-45,-10]){for(let u=2;u<19;u+=3)chao(2,0.25,M.amarelo,u,z,0.06)}
  chao(0.3,140,M.amarelo,11,-60,0.06);
  // ---- hangares em arco ----
  const MHc=matHangar.clone();MHc.color.setHex(T.cor);if(T.hg!=="arco"){MHc.map=matHangar.map.clone();MHc.map.repeat.set(1.2,0.7);MHc.map.needsUpdate=true;MHc.map.anisotropy=8}
  const hangar=(u0,z,r,len,num)=>{
    if(T.hg!=="arco"){hangarTema({add,M,legivel},T.hg,u0,z,r,len,num,MHc);return}
    const sh=new THREE.CylinderGeometry(r,r,len,36,1,true,0,Math.PI);sh.rotateZ(Math.PI/2);add(sh,MHc,u0+len/2,0,z);
    const fundo=new THREE.CircleGeometry(r,36,0,Math.PI);add(fundo,MHc,u0+len,0,z,{ry:Math.PI/2});
    add(new THREE.CircleGeometry(r-0.15,36,0,Math.PI),M.escuro,u0+1.2,0.01,z,{ry:-Math.PI/2,semSombra:1});
    for(let k=0;k<=len;k+=len/5)add(new THREE.TorusGeometry(r+0.06,0.13,5,30,Math.PI),M.aco,u0+k,0,z,{ry:Math.PI/2});
    add(new THREE.TorusGeometry(r+0.1,0.3,6,30,Math.PI),M.amarelo,u0+0.05,0,z,{ry:Math.PI/2,semSombra:1});
    for(const sz of[-1,1]){add(new THREE.BoxGeometry(len,0.8,0.5),M.parede,u0+len/2,0.4,z+sz*(r+0.1));
      add(new THREE.BoxGeometry(6,3.4,4),M.parede,u0+len*0.62,1.7,z+sz*(r+2.1));add(new THREE.BoxGeometry(6.4,0.25,4.4),M.telhado,u0+len*0.62,3.5,z+sz*(r+2.1));
      add(new THREE.BoxGeometry(4.5,0.7,0.05),M.vidro,u0+len*0.62,2.1,z+sz*(r+4.12),{semSombra:1})}
    const placa=add(new THREE.PlaneGeometry(3.2,1.8),new THREE.MeshBasicMaterial({map:texTexto(String(num),128,72,"#111","#ffc53d")}),u0-0.15,r*0.72,z,{ry:-Math.PI/2,semSombra:1});legivel(placa);
    for(let k=1;k<4;k++)add(new THREE.SphereGeometry(0.18,6,4),M.luzB,u0+len*k/4,r*0.92,z,{semSombra:1});
  };
  hangar(19,-45,9,22,1);hangar(19,-80,8.5,20,2);hangar(19,-10,8.5,20,3);
  // ---- aviões estacionados (fictícios) ----
  const aviaoParado=(u,z,ry,s)=>{const j=criarJato("parado");j.userData.chama.visible=false;const t=trem.clone();t.visible=true;j.add(t);j.position.set(u,1.45*(s||1),z);j.rotation.y=ry;j.scale.setScalar(s||1);g.add(j);j.traverse(o=>{if(o.isMesh)sombra.push(o)});return j};
  aviaoParado(13,-80,Math.PI/2,0.95);
  for(const u of T.fila)aviaoParado(u,-122,0,0.95);
  // ---- veículos ----
  const roda=new THREE.CylinderGeometry(0.5,0.5,0.4,10);roda.rotateZ(Math.PI/2);
  const caminhao=(u,z,ry,tipo)=>{const c=new THREE.Group();c.position.set(u,0,z);c.rotation.y=ry;g.add(c);
    const o={pai:c};add(new THREE.BoxGeometry(2.4,1.7,2),tipo==="comb"?M.branco:M.oliva,0,1.45,-3.4,o);add(new THREE.BoxGeometry(2.2,0.6,0.05),M.vidro,0,1.85,-4.42,o);
    add(new THREE.BoxGeometry(2.5,0.35,7.6),M.aco,0,0.75,-0.2,o);
    if(tipo==="comb"){add(new THREE.CapsuleGeometry(1.1,3.6,4,14),M.branco,0,2.0,0.6,{pai:c,rx:Math.PI/2});add(new THREE.BoxGeometry(2.25,0.3,0.6),M.verm,0,2.0,0.6,o)}
    else{add(new THREE.BoxGeometry(2.4,0.8,5),M.oliva2,0,1.3,0.6,o);const lona=new THREE.CylinderGeometry(1.2,1.2,5,12,1,true,0,Math.PI);lona.rotateZ(Math.PI/2);lona.rotateY(Math.PI/2);add(lona,M.lona,0,1.7,0.6,o)}
    for(const x of[-1.2,1.2])for(const zz of[-3.2,0.4,2])add(roda,M.pneu,x,0.5,zz,o);
    c.traverse(m=>{if(m.isMesh)sombra.push(m)})};
  caminhao(13,-62,0,"comb");caminhao(50,-25,Math.PI/2.2,"tropa");caminhao(50,-35,Math.PI/2.2,"tropa");caminhao(56,-98,0.3,"comb");
  const jipe=(u,z,ry)=>{const c=new THREE.Group();c.position.set(u,0,z);c.rotation.y=ry;g.add(c);const o={pai:c};
    add(new THREE.BoxGeometry(1.8,0.9,3.6),M.oliva,0,0.95,0,o);add(new THREE.BoxGeometry(1.7,0.6,0.06),M.vidro,0,1.7,-0.5,o);
    for(const x of[-0.9,0.9])for(const zz of[-1.2,1.2])add(new THREE.CylinderGeometry(0.42,0.42,0.35,10),M.pneu,x,0.42,zz,{pai:c,rz:Math.PI/2});c.traverse(m=>{if(m.isMesh)sombra.push(m)})};
  jipe(27,-100,0.5);jipe(30,52,1.2);jipe(-8,-140,0);
  // tambores e caixotes
  const tamb=new THREE.CylinderGeometry(0.6,0.6,1.3,10);
  for(let i=0;i<8;i++)add(tamb,[M.verm,M.oliva,M.aco][i%3],27+(i%4)*1.4,0.65,-29+((i/4)|0)*1.4);
  for(let i=0;i<6;i++)add(new THREE.BoxGeometry(1.6,1.2,1.6),M.oliva2,52+(i%3)*1.8,0.6+((i/3)|0)*1.2,-112);
  // ---- galpões ----
  const galpao=(u,z,w,d,h)=>{add(new THREE.BoxGeometry(w,h,d),M.galpao,u,h/2,z);
    const tg=new THREE.CylinderGeometry(w*0.6,w*0.6,d+0.6,3,1,false);tg.rotateX(-Math.PI/2);const t=add(tg,M.telhado,u,h+w*0.114,z);t.scale.set(1,0.38,1);
    add(new THREE.BoxGeometry(0.1,h*0.7,d*0.35),M.escuro,u-w/2-0.05,h*0.35,z,{semSombra:1});
    for(const sz of[-1,1])for(let k=-2;k<=2;k++)add(new THREE.BoxGeometry(1.6,0.8,0.05),M.vidro,u+k*w/6,h*0.72,z+sz*(d/2+0.03),{semSombra:1})};
  if(T.zA==="galpoes"){galpao(63,32,14,22,7);galpao(63,62,14,22,7);galpao(63,92,14,22,7)}galpao(46,-150,12,16,6);
  {const C={g,add,chao,sombra,M,legivel};zonaTema(C,T)}   // sem as árvores feitas por código dentro da base (a de cabeceira quase encostava no avião); a vegetação de fotos fica em volta
  // ---- torre de controle ----
  {const tu=26,tz=40;add(new THREE.BoxGeometry(9,4,7),M.parede,tu+3,2,tz);add(new THREE.BoxGeometry(9.4,0.3,7.4),M.telhado,tu+3,4.1,tz);
   add(new THREE.BoxGeometry(8.8,1,0.05),M.vidro,tu+3,2.4,tz-3.52,{semSombra:1});
   add(new THREE.CylinderGeometry(2.4,2.8,16,8),M.parede,tu,8,tz);
   for(let y=4;y<15;y+=3.5)add(new THREE.CylinderGeometry(2.45,2.45,0.6,8),M.vidro,tu,y,tz,{semSombra:1});
   add(new THREE.CylinderGeometry(4.6,4.6,0.4,8),M.parede,tu,16.2,tz);
   add(new THREE.CylinderGeometry(4.3,3.6,3.2,8),M.vidro,tu,18,tz);
   for(let k=0;k<8;k++){const a=k*Math.PI/4+Math.PI/8;add(new THREE.BoxGeometry(0.18,3.2,0.18),M.aco,tu+Math.cos(a)*3.95,18,tz+Math.sin(a)*3.95)}
   add(new THREE.CylinderGeometry(4.8,4.6,0.5,8),M.parede,tu,19.8,tz);
   add(new THREE.CylinderGeometry(0.08,0.08,5),M.aco,tu+1,22.5,tz);add(new THREE.CylinderGeometry(0.08,0.08,3.5),M.aco,tu-1.5,21.8,tz+1);
   add(new THREE.SphereGeometry(0.28,8,6),new THREE.MeshBasicMaterial({color:0xff2020}),tu+1,25.1,tz,{semSombra:1});
   const bal=add(new THREE.TorusGeometry(4.7,0.06,4,8),M.aco,tu,17.2,tz,{rx:Math.PI/2,semSombra:1});bal.rotation.z=Math.PI/8;}
  // placa da base
  {const p=add(new THREE.BoxGeometry(0.3,2.6,9),M.parede,36,1.9,58);const pl=add(new THREE.PlaneGeometry(8.6,2.2),new THREE.MeshBasicMaterial({map:texTexto("BASE AÉREA "+(B.k+1),512,128,"#ffd23d","#1d3a20","bold 60px sans-serif")}),35.8,2,58,{ry:-Math.PI/2,semSombra:1});legivel(pl);
   for(const zz of[54,62])add(new THREE.CylinderGeometry(0.15,0.15,1.2),M.aco,36,0.3,zz)}
  // mastro com bandeira
  {add(new THREE.CylinderGeometry(0.1,0.12,12,6),M.branco,32,6,48);const bd=add(new THREE.PlaneGeometry(3,2),new THREE.MeshStandardMaterial({map:texInsignia(false),side:THREE.DoubleSide}),32,11,49.6,{ry:Math.PI/2,semSombra:1})}
  // ---- radar giratório ----
  {const ru=44,rz=125;for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]])add(new THREE.BoxGeometry(0.25,10,0.25),M.aco,ru+a*1.5,5,rz+b*1.5,{rx:b*0.06,rz:-a*0.06});
   for(let y=2;y<10;y+=2.5)add(new THREE.BoxGeometry(3.2,0.15,3.2),M.aco,ru,y,rz);
   add(new THREE.BoxGeometry(3,1.8,3),M.branco,ru,10.6,rz);
   const rad=new THREE.Group();rad.position.set(ru,11.8,rz);g.add(rad);const pr=new THREE.SphereGeometry(3.4,18,8,0,Math.PI*2,0,0.75);pr.scale(1.5,0.55,1);
   add(pr,M.branco,0,1.2,0.6,{pai:rad,rx:-1.35});add(new THREE.CylinderGeometry(0.15,0.15,2.4),M.aco,0,0.6,0,{pai:rad});radaresBase.push(rad)}
  // ---- tanques de combustível ----
  combustivelTema({add,M},T);
  // ---- heliponto ----
  {const hp=chao(16,16,new THREE.MeshStandardMaterial({map:texTexto("H",128,128,"#f2f2f2","#3d4a3a","bold 96px sans-serif"),roughness:0.9}),48,160,0.05);legivel(hp);
   const hl=criarHeli();hl.position.set(48,1.75,160);hl.rotation.y=0.6;hl.scale.setScalar(0.9);g.add(hl);hl.traverse(o=>{if(o.isMesh)sombra.push(o)})}
  // ---- defesa antiaérea ----
  const antiAereo=(u,z,ry)=>{const c=new THREE.Group();c.position.set(u,0,z);g.add(c);const o={pai:c};
    add(new THREE.TorusGeometry(3.4,0.6,6,14),M.sacos,0,0.45,0,{pai:c,rx:Math.PI/2});add(new THREE.TorusGeometry(3.4,0.55,6,14),M.sacos,0,1.2,0,{pai:c,rx:Math.PI/2});
    add(new THREE.CylinderGeometry(2.4,2.6,0.6,12),M.parede,0,0.3,0,o);
    const t=new THREE.Group();t.position.y=0.6;t.rotation.y=ry;c.add(t);
    add(new THREE.CylinderGeometry(1.2,1.4,0.9,10),M.oliva,0,0.45,0,{pai:t});add(new THREE.BoxGeometry(2,1.3,1.8),M.oliva,0,1.4,0,{pai:t});
    for(const x of[-0.45,0.45])add(new THREE.CylinderGeometry(0.1,0.12,4.2,8),M.aco,x,2.6,-1.5,{pai:t,rx:-0.75});
    add(new THREE.BoxGeometry(0.9,0.6,0.1),M.aco,0,2.4,0.9,{pai:t,rx:0.3});
    c.traverse(m=>{if(m.isMesh)sombra.push(m)})};
  antiAereo(-12.5,-130,0.5);antiAereo(-12.5,130,-0.4);antiAereo(66,-128,2.2);antiAereo(70,140,-2.4);
  // ---- torres de vigia nos cantos ----
  const vigia=(u,z)=>{for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]])add(new THREE.BoxGeometry(0.22,8,0.22),M.oliva2,u+a*1.3,4,z+b*1.3);
    add(new THREE.BoxGeometry(3.6,0.25,3.6),M.oliva2,u,8,z);add(new THREE.BoxGeometry(3.4,1.1,3.4),M.oliva,u,8.7,z);
    add(new THREE.ConeGeometry(2.9,1.4,4),M.telhado,u,10.9,z,{ry:Math.PI/4});for(const [a,b] of[[-1,-1],[1,-1],[1,1],[-1,1]])add(new THREE.BoxGeometry(0.12,1.4,0.12),M.oliva2,u+a*1.6,9.9,z+b*1.6);
    add(new THREE.CylinderGeometry(0.25,0.2,0.4,8),M.aco,u-1.6,9.6,z,{rz:Math.PI/2})};
  vigia(-14,-174);vigia(-14,174);vigia(72,-174);vigia(72,174);
  // ---- cerca do perímetro ----
  {const P=[[-16,-178],[74,-178],[74,178],[-16,178],[-16,-178]];
   const postes=[];for(let i=0;i<4;i++){const [u1,z1]=P[i],[u2,z2]=P[i+1];const len=Math.hypot(u2-u1,z2-z1),n=Math.round(len/5);
     for(let k=0;k<n;k++)postes.push([u1+(u2-u1)*k/n,z1+(z2-z1)*k/n]);
     const f=add(new THREE.PlaneGeometry(len,2),M.cerca,(u1+u2)/2,1.1,(z1+z2)/2,{ry:u1===u2?Math.PI/2:0,semSombra:1});f.material=M.cerca.clone();f.material.map=M.cerca.map.clone();f.material.map.repeat.set(len/2,1);f.material.map.needsUpdate=true}
   const im=new THREE.InstancedMesh(new THREE.BoxGeometry(0.14,2.4,0.14),M.aco,postes.length);postes.forEach((p,i)=>{tmpM.makeTranslation(p[0],1.2,p[1]);im.setMatrixAt(i,tmpM)});g.add(im)}
  // ---- luzes: borda da pista, aproximação, PAPI e taxiamento ----
  {const pts=[];for(let z=-140;z<=140;z+=10)for(const sx of[-1,1])pts.push([sx*8.6,z,0xfff2b0]);
   for(const sz of[-1,1]){for(let k=-3;k<=3;k++)pts.push([k*1.8,sz*146,sz>0?0x3dff6a:0xff3d3d]);for(let z=160;z<=176;z+=4)for(let k=-2;k<=2;k++)pts.push([k*1.4,sz*z,0xfff2b0])}
   for(let k=0;k<4;k++)pts.push([-11-k*1.4,112,k<2?0xff3030:0xffffff]);
   for(let z=-128;z<=8;z+=8)pts.push([10.6,z,0x3a6cff]);for(let z=18;z<=158;z+=8)for(const sx of[-1,1])pts.push([15+sx*4.4,z,0x3a6cff]);
   const im=new THREE.InstancedMesh(new THREE.SphereGeometry(0.28,6,4),new THREE.MeshBasicMaterial({color:0xffffff}),pts.length);
   pts.forEach((p,i)=>{tmpM.makeTranslation(p[0],0.3,p[1]);im.setMatrixAt(i,tmpM);im.setColorAt(i,new THREE.Color(p[2]))});g.add(im)}
  // biruta
  {add(new THREE.CylinderGeometry(0.1,0.1,6),M.aco,-13,3,118);const bir=add(new THREE.ConeGeometry(0.7,3,10,1,true),new THREE.MeshStandardMaterial({color:0xff7a1a,side:THREE.DoubleSide}),-11.5,6,118,{rz:Math.PI/2})}
  sombra.forEach(m=>m.castShadow=true);
  B.hx=B.bx+L*26;B.hz=B.zb-45;
  scene.add(g);B.obj=g;
}
function atualizarBases(){
  for(const r of radaresBase)if(r.parent&&r.parent.parent)r.rotation.y+=0.025;
  const k=faseDe(pz);for(const kk of[k,k+1]){if(kk>FASES.length)continue;const B=baseDaFase(kk);if(!B.obj&&Math.abs(B.zb-pz)<1700)construirBase(B)}
  for(const kk in BASES){const B=BASES[kk];if(B.obj&&B.zb>pz+600){scene.remove(B.obj);B.obj=null}}
}

/* ================= CENAS AUTOMÁTICAS (pouso e decolagem) ================= */
let cena=null;
const trem=new THREE.Group();{const m=matEscuro;for(const [x,z] of[[0,-3.2],[-1.6,0.8],[1.6,0.8]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,1.1,6),m);p.position.set(x,-0.75,z);trem.add(p);const r=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.32,0.22,12),new THREE.MeshStandardMaterial({color:0x111111,roughness:0.9}));r.rotation.z=Math.PI/2;r.position.set(x,-1.3,z);trem.add(r)}}
trem.visible=false;jato.add(trem);
function montarCena(pontos,toque,dur,tipo,fim){
  for(const p of pontos){if(!naBase(p.x,p.z)&&p.y>ALT+2)p.y=Math.max(p.y,altura(p.x,p.z)+16)}
  const curva=new THREE.CatmullRomCurve3(pontos,false,"centripetal",0.5);
  const L=curva.getLength();let sToque=L;
  if(toque){let best=1e9;for(let i=0;i<=400;i++){const p=curva.getPointAt(i/400);const d=p.distanceTo(toque);if(d<best){best=d;sToque=L*i/400}}}
  cena={tipo,curva,L,s:0,v:tipo==="pouso"?vel:2,sToque,fim,t:0,rolar:0,dirAnt:null,parado:false};
}
function iniciarPouso(){ // aproximação de ~900 m: curva suave até o eixo da pista, rampa de 3,5°, arredondamento, frenagem e táxi até o hangar 1
  estado="cena";const k=faseAtual+1;const B=baseDaFase(k);atualizarBases();if(!B.obj)construirBase(B);
  projs.forEach(p=>scene.remove(p.obj));projs=[];
  ents=ents.filter(e=>{if(e.t!=="ponte"){scene.remove(e.obj);return false}return true});
  const L=B.lado,hb=B.hb,zb=B.zb,bx=B.bx,YG=hb+1.5,R=Math.PI/180;
  const zT=zb+185,zA=zb+960-B.Lr,zS=pz,px0=px;   // a rampa aponta para zb+185; o arredondamento faz tocar perto de zb+110
  const ss=u=>u*u*(3-2*u),gl=Math.tan(3.5*R);
  const xN=z=>xAprox(B,z);
  const yG=z=>YG+Math.max(0,z-zT)*gl;const y0=jato.position.y,zS0=pz,yP=z=>Math.min(yG(z),y0+(zS0-z)*Math.tan(7*R));   // sobe a 7° saindo da altitude em que o jogador estava e encontra a rampa por baixo   // rampa de planeio
  const yC=z=>{if(z<=zb+185)return -1e9;let h=0;const x=xN(z);for(let d=-25;d<=25;d+=12.5)h=Math.max(h,altura(x+d,z));return h+(z<zb+300?3:7)};   // piso de segurança sobre o terreno (asas incluídas)
  // trajeto no solo: eixo da pista até z=-33 e curva de 90° (r=12) para a porta do hangar 1
  const G=[];const pt=(u,z,du,dz)=>G.push({x:bx+L*u,z:zb+z,psi:Math.atan2(L*du,dz)});
  for(let z=125;z>=-33;z-=1)pt(0,z,0,-1);
  const iArc0=G.length-1;
  for(let t=0;t<=Math.PI/2+1e-6;t+=Math.PI/48)pt(12-12*Math.cos(t),-33-12*Math.sin(t),Math.sin(t),-Math.cos(t));
  for(let u=13;u<=14;u+=0.5)pt(u,-45,1,0);
  const cum=[0];for(let i=1;i<G.length;i++)cum.push(cum[i-1]+Math.hypot(G[i].x-G[i-1].x,G[i].z-G[i-1].z));
  cena={ini:{x:px,z:pz,y:jato.position.y,v:vel},tipo:"pouso",G,cum,iArc0,fase:"voo",x:px,y:jato.position.y,z:pz,psi:Math.PI,gamma:0,theta:0,v:Math.max(vel,44),roll:0,w:0,s:0,t:0,zb,YG,zT,zA,xN,yG,yP,yC,esp:0,parado:false,
    fim:()=>faseConcluida(k)};
  camPos.copy(camera.position);   // a câmera continua de onde estava e só vai se afastando devagar: sem corte
  aviso("FASE "+k+" CONCLUÍDA! PILOTO AUTOMÁTICO",2.5);invul=0;
}
function fisicaPouso(c,dt){
  const R=Math.PI/180,G=c.G,cum=c.cum;
  if(c.fase==="voo"){
    const vAlvo=c.z>c.zA?46:40;c.v+=clamp(vAlvo-c.v,-3*dt,2*dt);
    const Dl2=Math.max(80,c.v*2.2),psiT=Math.atan2(c.xN(c.z-Dl2)-c.x,-Dl2);let e=psiT-c.psi;e=Math.atan2(Math.sin(e),Math.cos(e));   // persegue o ponto do eixo 2,2 s à frente
    const w=clamp(e*1.8,-0.12,0.12);c.psi+=w*dt;
    if(c.z<c.zA-20){const q=1-Math.exp(-0.7*dt);c.x+=(c.xN(c.z)-c.x)*q;c.psi+=Math.atan2(Math.sin(Math.PI-c.psi),Math.cos(Math.PI-c.psi))*q}   // reta final: trava no eixo da pista
    c.w=lerp(c.w,w,1-Math.exp(-3*dt));c.roll=Math.atan(c.v*c.w/9.81);
    const h=c.y-c.YG;const Dl=c.v*4;let gc=c.z<c.zA+60?-3.5*R-Math.atan2(c.y-c.yG(c.z),c.v*2.5):Math.atan2(c.yP(c.z-Dl)-c.y,Dl);   // na final: segue a rampa de 3,5° corrigindo o desvio; antes: persegue o ponto 4 s à frente
    for(let d=40;d<=640;d+=40)gc=Math.max(gc,Math.atan2(Math.max(c.yC(c.z-d)+(c.z-d>c.zb+450?4:0),ALT)-c.y,d));gc=clamp(gc,-6.5*R,11*R);   // segue a rampa olhando 5 s à frente e respeita o terreno até 420 m
    if(h<4&&c.z<c.zb+200)gc=h<1.5?-1.0*R:-1.7*R;      // arredondamento: afunda ~1 m/s no toque
    c.gamma+=clamp((gc-c.gamma)*1.4,-3.2*R,(c.z>c.zb+500?8:4)*R)*dt;
    c.x+=Math.sin(c.psi)*c.v*Math.cos(c.gamma)*dt;c.z+=Math.cos(c.psi)*c.v*Math.cos(c.gamma)*dt;c.y+=c.v*Math.sin(c.gamma)*dt;
    const th=c.gamma+(h<4&&c.z<c.zb+200?8:5)*R;c.theta+=clamp((th-c.theta)*2,-3*R,5*R)*dt;
    if(c.y<=c.YG&&c.z<c.zb+175){c.y=c.YG;c.fase="roda";let i=0;while(i<G.length-1&&G[i].z>c.z)i++;c.s=cum[i];c.gamma=0;c.roll=0;c.tToque=c.t;som.tocar("boom",0.25,1.6)}
  }else{
    const sA0=cum[c.iArc0],sEnd=cum[G.length-1];let vt;
    if(c.s<sA0)vt=Math.sqrt(36+2*5.2*(sA0-c.s));else if(c.s<sEnd-12)vt=6;else vt=Math.max(0,Math.sqrt(2*2.2*Math.max(0,sEnd-c.s)));
    c.v+=clamp(vt-c.v,-6*dt,2*dt);if(c.s>sEnd-14&&c.v<0.6)c.v=0.6*(sEnd-c.s)/14;
    c.s=Math.min(sEnd,c.s+c.v*dt);
    let i=1;while(i<G.length-1&&cum[i]<c.s)i++;
    const f=clamp((c.s-cum[i-1])/Math.max(cum[i]-cum[i-1],1e-6),0,1);
    c.x=lerp(c.x,lerp(G[i-1].x,G[i].x,f),Math.min(1,dt*2));c.z=lerp(G[i-1].z,G[i].z,f);c.y=c.YG;
    let dp=G[i].psi-G[i-1].psi;dp=Math.atan2(Math.sin(dp),Math.cos(dp));const pg=G[i-1].psi+dp*f;let dd=pg-c.psi;dd=Math.atan2(Math.sin(dd),Math.cos(dd));c.psi+=clamp(dd*Math.min(1,dt*3),-0.5*dt,0.5*dt);
    c.theta+=(0-c.theta)*(1-Math.exp(-1.4*dt));
    if(c.s>=sEnd-0.3&&c.v<0.7)c.esp+=dt;
  }
}
/* colisão com o terreno nas cenas automáticas: nariz, pontas das asas, cauda e barriga */
function colideTerreno(){jato.updateMatrixWorld(true);const P=[[0,0,-4.5],[3.2,0,0],[-3.2,0,0],[0,0,3.5],[0,-0.6,0]],v=new THREE.Vector3();let mn=1e9;for(const p of P){v.set(p[0],p[1],p[2]);jato.localToWorld(v);mn=Math.min(mn,v.y-altura(v.x,v.z))}return mn}
function cenaExplode(c,reiniciar){if(c.explodiu)return;c.explodiu=true;explosao(jato.position.clone(),true);som.tocar("dano",0.9,1);tremor=1;jato.visible=false;aviso("COLISÃO! TENTE DE NOVO",1.8);setTimeout(()=>{jato.visible=true;reiniciar()},2200)}
function passoPouso(dt){
  const c=cena;c.t+=dt;dt=Math.min(dt,0.05);
  if(c.explodiu)return;
  fisicaPouso(c,dt);
  jato.position.set(c.x,c.y,c.z);
  const d=new THREE.Vector3(Math.sin(c.psi)*Math.cos(c.theta),Math.sin(c.theta),Math.cos(c.psi)*Math.cos(c.theta));
  jato.lookAt(jato.position.clone().sub(d));jato.rotateZ(c.fase==="voo"?c.roll:0);
  pz=c.z;px=c.x;trem.visible=c.z<c.zA+380||c.fase==="roda";
  if(c.fase==="voo"&&c.z>c.zb+215&&colideTerreno()<0.5)cenaExplode(c,()=>{if(c.retry){const f=c.fim;cena=null;f&&f();return}cena=null;px=c.ini.x;pz=c.ini.z;vel=c.ini.v;jato.position.set(c.ini.x,c.ini.y,c.ini.z);iniciarPouso();if(cena)cena.retry=true});   // pouso: tenta de novo uma vez; se bater de novo, conclui a fase (nunca fica em laço)
  jato.userData.chama.scale.set(1,0.5+c.v*0.02,1);
  const atras=new THREE.Vector3(-Math.sin(c.psi),0,-Math.cos(c.psi));
  const alvoCam=new THREE.Vector3(c.x,c.y,c.z).addScaledVector(atras,17).add(new THREE.Vector3(0,6.5,0));
  camPos.lerp(alvoCam,1-Math.exp(-(c.fase==="voo"?lerp(0.9,5,clamp(c.t/5,0,1)):3)*dt));camera.position.copy(camPos);camera.lookAt(c.x,c.y+1,c.z);
  som.ajustarMotor(c.v,true,false,0.6,c.parado?0:c.fase==="voo"?0.75:0.3+0.45*clamp(c.v/30,0,1));
  if(c.esp>1.3&&!c.parado){c.parado=true;setTimeout(()=>{const f=c.fim;cena=null;f&&f()},300)}
}
function iniciarDecolagem(k){jato.visible=true;   // após game over o avião estava escondido (explosão) e a decolagem saía sem avião
 // taxia pela pista de táxi livre, retorno em semicírculo, corrida com aceleração constante, rotação, subida com ângulo de trajetória suavizado
  som.tocar("foguete",0.7,1);
  const B=baseDaFase(k);
  ents.forEach(e=>scene.remove(e.obj));ents=[];projs.forEach(p=>scene.remove(p.obj));projs=[];balas.forEach(b=>scene.remove(b.obj));balas=[];
  const z0=-FASE_INI[k]*PONTE_CADA-40;
  const L=B.lado,hb=B.hb,zb=B.zb,bx=B.bx,YG=hb+1.5;
  ultComb=z0-60;pz=zb+60;ofs=0;alvoX=0;proxSpawn=z0-90;BOSS_FEITO[k]=false;proxPonte=-(FASE_INI[k]+1)*PONTE_CADA;
  blocos.forEach((b,i)=>montarBloco(b,zb+50-i*BLOCO));
  if(B.obj){scene.remove(B.obj);B.obj=null}construirBase(B);
  estado="cena";
  // trajeto no solo (coordenadas locais u,z): pátio em frente ao hangar 3 → pista de táxi u=15 → semicírculo r=7,5 → eixo da pista, apontado para o rio (-z)
  const uT=14,zIni=40,zU=122,rU=7,G=[];
  const pt=(u,z,du,dz)=>G.push({x:bx+L*u,z:zb+z,psi:Math.atan2(L*du,dz)});
  for(let z=zIni;z<zU;z+=1){const q=clamp((z-14)/30,0,1),w=q*q*(3-2*q),dw=q>0&&q<1?6*q*(1-q)/30:0;pt(lerp(10.5,uT,w),z,(uT-10.5)*dw,1)}   // sai rente ao eixo do pátio (longe do hangar) e abre para a pista de táxi
  const iArc0=G.length;
  for(let t=0;t<=Math.PI+1e-6;t+=Math.PI/48)pt(rU+rU*Math.cos(t),zU+rU*Math.sin(t),-Math.sin(t),Math.cos(t));
  const iArc1=G.length-1;
  for(let z=zU-1;z>=-140;z-=1)pt(0,z,0,-1);
  const cum=[0];for(let i=1;i<G.length;i++)cum.push(cum[i-1]+Math.hypot(G[i].x-G[i-1].x,G[i].z-G[i-1].z));
  // caminho lateral nominal depois da decolagem: junta o eixo da pista ao eixo do rio com curva suave
  const zFim=zb-520,zC0=zb-190;
  const xNom=z=>xDec(B,z);   // mesma curva do corredor sem morro (planalto)
  const clr=(x,z)=>altura(x,z)+22;
  let Hc=hb+28;for(let z=zb-60;z>=zFim-100;z-=8)for(let d=-35;d<=35;d+=10)Hc=Math.max(Hc,clr(xNom(z)+d,z));
  // ângulo de subida constante: a menor rampa (a partir do ponto de decolagem) que passa 16 m acima de todo o terreno do trajeto, +15% de margem, no máximo 22°
  let sMax=0.14;for(let z=zb-110;z>=zFim-300;z-=6)sMax=Math.max(sMax,(clr(xNom(z),z)-YG)/(zb-80-z));
  const gSub=Math.min(Math.atan(sMax*1.15),22*Math.PI/180);
  cena={kk:k,tipo:"decolagem",zb,G,cum,iArc0,iArc1,xNom,clr,Hc,gSub,zFim,s:0,v:0,fase:"solo",theta:0,gamma:0,psi:G[0].psi,roll:0,x:G[0].x,y:YG,z:G[0].z,t:0,pular:false,parado:false,YG,
    fim:()=>{
      pz=z0;px=cx(pz);ofs=0;alvoX=0;camIni=false;vel=0;
      blocos.forEach((b,i)=>montarBloco(b,pz+130-i*BLOCO+BLOCO*0.5+160));
      estado="pronto";$("iniciarFase").classList.add("on");$("faseTxt").textContent="FASE "+(k+1)+" · "+REGIOES[regDeFase(k)].nome}};
  // ensaio: roda a mesma física sem desenhar e escolhe a menor rampa de subida (10°–24°) que mantém ≥ 12 m de folga sobre o terreno (asas incluídas)
  for(let gs=10;gs<=24;gs++){
    const t=Object.assign({},cena,{gSub:gs*Math.PI/180,pular:false});let mn=1e9;
    for(let n=0;n<4000&&t.z>zFim;n++){fisicaDecolagem(t,0.05);if(t.fase==="ar"&&t.y>t.YG+6){const h=Math.max(altura(t.x,t.z),altura(t.x-6,t.z),altura(t.x+6,t.z),altura(t.x,t.z-12));mn=Math.min(mn,t.y-h)}}
    cena.gSub=t.gSub;cena.folga=mn;if(mn>=20)break}
  camPos.set(G[0].x,YG+6.5,G[0].z-17);
  faseAtual=k;aviso("TOQUE PARA PULAR",2.2);
}
let faseAtual=0,snap=null;
addEventListener("pointerdown",e=>{if(e.target.tagName==="BUTTON")return;if(estado==="cena"&&cena&&cena.tipo==="decolagem"&&cena.t>2.5)cena.pular=true});
function fisicaDecolagem(c,dt){
  const G=c.G,cum=c.cum,G2=9.81,R=Math.PI/180;
  if(c.fase==="solo"){
    const sArc0=cum[c.iArc0],sArc1=cum[c.iArc1];
    if(c.s<sArc0){const perm=Math.sqrt(36+2*3*(sArc0-c.s));c.v=Math.min(c.v+5*dt,18,perm)}
    else if(c.s<sArc1)c.v=lerp(c.v,6,1-Math.exp(-4*dt));
    else{c.v+=10.5*dt;if(c.v>=50)c.rot=true;if(c.rot)c.theta=Math.min(10*R,c.theta+6*R*dt);
      if(c.rot&&c.theta>=8*R){c.fase="ar";c.gamma=0;c.tAr=0;c.roll=0}}
    c.s+=c.v*dt;
    let i=1;while(i<G.length-1&&cum[i]<c.s)i++;
    const f=clamp((c.s-cum[i-1])/Math.max(cum[i]-cum[i-1],1e-6),0,1);
    c.x=lerp(G[i-1].x,G[i].x,f);c.z=lerp(G[i-1].z,G[i].z,f);c.y=c.YG;
    let dp=G[i].psi-G[i-1].psi;dp=Math.atan2(Math.sin(dp),Math.cos(dp));c.psi=G[i-1].psi+dp*f;
    if(c.s>=cum[G.length-1]-1){c.fase="ar";c.gamma=0;c.tAr=0}
  }
  if(c.fase==="ar"){
    c.tAr+=dt;
    if(c.v<70)c.v+=3*dt;
    // comando de trajetória: aproxima a altitude de cruzeiro (sem passar dela) e respeita o terreno à frente
    let gc=clamp((c.Hc-c.y)/(c.v*1.3),0,c.gSub);
    for(let d=30;d<=360;d+=30){const q=clamp((c.clr(c.x+Math.sin(c.psi)*d,c.z+Math.cos(c.psi)*d)-c.y)/d,0,0.35);gc=Math.max(gc,q)}
    const dg=clamp((gc-c.gamma)*1.3,-4*R,6*R)*dt;c.gamma=Math.max(0,c.gamma+dg);
    // lateral: persegue o ponto nominal 70 m à frente, giro máximo 0,09 rad/s (≈ 30° de inclinação)
    const zt=c.z-70,xt=c.xNom(zt);
    const psid=Math.atan2(xt-c.x,zt-c.z);let e=psid-c.psi;e=Math.atan2(Math.sin(e),Math.cos(e));
    const w=clamp(e*1.2,-0.09,0.09)*clamp((c.y-c.YG-20)/12,0,1)*(c.z<c.zb-185?1:0);c.psi+=w*dt;
    c.x+=Math.sin(c.psi)*c.v*Math.cos(c.gamma)*dt;c.z+=Math.cos(c.psi)*c.v*Math.cos(c.gamma)*dt;c.y+=c.v*Math.sin(c.gamma)*dt;
    c.w=lerp(c.w||0,w,1-Math.exp(-3*dt));c.roll=Math.atan(c.v*c.w/G2);
    const al=lerp(7,3,clamp((c.v-56)/14,0,1))*R;
    const th=c.gamma+al;c.theta+=clamp((th-c.theta)*2.5,-4*R,8*R)*dt;
  }
}
function passoDecolagem(dt){
  const c=cena;c.t+=dt;
  dt=Math.min(dt,0.05);
  if(c.explodiu)return;
  fisicaDecolagem(c,dt);
  jato.position.set(c.x,c.y,c.z);
  const d=new THREE.Vector3(Math.sin(c.psi)*Math.cos(c.theta),Math.sin(c.theta),Math.cos(c.psi)*Math.cos(c.theta));
  jato.lookAt(jato.position.clone().sub(d));jato.rotateZ(c.fase==="ar"?c.roll:0);
  pz=c.z;px=c.x;
  if(!c.armado&&c.fase==="ar"&&c.y-altura(c.x,c.z)>6)c.armado=true;
  if(c.armado&&colideTerreno()<0.5)cenaExplode(c,()=>{const f=c.fim;cena=null;f&&f()});   // decolagem automática não repete: segue para o início da fase
  trem.visible=c.y<baseDaFase(faseAtual).hb+7;
  jato.userData.chama.scale.set(1,0.5+c.v*0.02,1);
  const atras=new THREE.Vector3(-Math.sin(c.psi),0,-Math.cos(c.psi));
  const alvoCam=new THREE.Vector3(c.x,c.y,c.z).addScaledVector(atras,17).add(new THREE.Vector3(0,6.5,0));
  camPos.lerp(alvoCam,1-Math.exp(-(c.fase==="ar"?5:3)*dt));camera.position.copy(camPos);camera.lookAt(c.x,c.y+1,c.z);
  const r=c.z-c.zFim;$("fade").style.opacity=r<40?clamp(1-r/40,0,1).toFixed(2):0;
  som.ajustarMotor(c.v,true,false,0.35*clamp(c.v/25,0,1),c.parado?0:0.35+0.4*clamp(c.v/50,0,1));
  if((r<=0||c.pular)&&!c.parado){c.parado=true;setTimeout(()=>{const f=c.fim;cena=null;f&&f()},100)}
}
function passoCena(dt){
  const c=cena;if(!c)return;
  if(c.tipo==="pouso"){passoPouso(dt);return}
  c.t+=dt;
  if(c.tipo==="decolagem"){cena.t-=dt;passoDecolagem(dt);return}
  if(c.tipo==="pouso"){if(c.s<c.sToque-25)c.v=lerp(c.v,46,dt);else if(c.s<c.sToque)c.v=lerp(c.v,32,dt*1.5);else c.v=Math.max(c.s>c.L-28?5:20,c.v-14*dt)}
  else{ // táxi suave, quase parando no retorno, aceleração constante na corrida, cruzeiro após decolar
    if(c.s<c.sU-32)c.v=Math.min(26,c.v+11*dt);
    else if(c.s<c.sCorrida){c.v=lerp(c.v,7,1-Math.exp(-3*dt))}
    else if(c.s<c.sDec+60)c.v=Math.min(58,c.v+16*dt);
    else c.v=lerp(c.v,50,1-Math.exp(-0.8*dt))}
  c.s=Math.min(c.L,c.s+c.v*dt);const u=c.s/c.L;
  const p=c.curva.getPointAt(u),tg=c.curva.getTangentAt(u);
  jato.position.copy(p);jato.lookAt(p.clone().sub(tg));if(c.tipo==="decolagem")pz=p.z;
  const dir=Math.atan2(tg.x,tg.z);if(c.dirAnt!==null){let dd=dir-c.dirAnt;dd=Math.atan2(Math.sin(dd),Math.cos(dd));c.rolar=lerp(c.rolar,clamp(dd/Math.max(dt,1e-3)*0.5,-0.9,0.9),1-Math.exp(-4*dt))}c.dirAnt=dir;
  const noChao=c.tipo==="pouso"?p.y<BASES[faseDe(pz)+1].hb+2.2:p.y<baseDaFase(faseAtual).hb+2.6;
  jato.rotateZ(noChao?0:c.rolar);
  trem.visible=c.tipo==="pouso"?c.s>c.sToque-160:p.y<baseDaFase(faseAtual).hb+6;
  jato.userData.chama.scale.set(1,0.5+c.v*0.02,1);
  px=p.x;
  // câmera de cinema
  const atras=tg.clone().setY(0).normalize();
  const alvoCam=p.clone().addScaledVector(atras,-17).add(new THREE.Vector3(0,6.5,0));
  if(c.tipo==="pouso"&&c.s>c.L-40){const Bp=baseDaFase(faseAtual+1),a=-Bp.lado*Math.PI/2+Math.sin(c.t*0.3)*1.0;alvoCam.set(p.x+Math.sin(a)*18,p.y+6,p.z+Math.cos(a)*18)}
  camPos.lerp(alvoCam,1-Math.exp(-3*dt));camera.position.copy(camPos);camera.lookAt(p.x,p.y+1,p.z);
  if(c.tipo==="decolagem"){const r=c.L-c.s;$("fade").style.opacity=r<26?(1-r/26).toFixed(2):0}
  som.ajustarMotor(c.v,true);
  if(c.s>=c.L&&!c.parado){c.parado=true;setTimeout(()=>{const f=c.fim;cena=null;f&&f()},c.tipo==="pouso"?900:100)}
}
function faseConcluida(k){
  estado="fimFase";som.ajustarMotor(0,false);trem.visible=true;
  const bonus=Math.round(comb)*5+vidas*100;pontos+=bonus;
  if(pontos>recorde){recorde=pontos;save("rio3d_recorde",recorde)}
  const lib=load("rio3d_fase",0);if(k>lib)save("rio3d_fase",Math.min(k,FASES.length-1));
  const ultima=k>=FASES.length;
  $("fcTit").textContent=ultima?"🏆 TODAS AS FASES CONCLUÍDAS!":"FASE "+k+" CONCLUÍDA!";
  $("fcInfo").innerHTML=`Bônus combustível + vidas: <b>+${bonus}</b><br>Pontuação: <b>${pontos}</b>`;
  $("btnProx").style.display=ultima?"none":"block";
  {const lib2=load("rio3d_fase",0),bM=$("btnMaior");if(!ultima&&lib2>k){bM.style.display="block";bM.textContent="⏭ IR PARA A FASE "+(lib2+1)+" (SEU PROGRESSO)"}else bM.style.display="none"}
  $("faseConc").classList.add("on");$("hud").classList.remove("on");som.tocar("vitoria",0.85,1);
}

/* ================= CABINE ================= */
let cabine=false,_cabAuto=false;const _ol=new THREE.Vector3();
const cabEl=$("cabine"),camBtn=$("camBtn"),slotMapa=$("slotMapa"),casaMapa=$("mapa").parentNode;
function trocarCamera(){cabine=!cabine;document.body.classList.toggle("modoCabine",cabine);camBtn.textContent=cabine?"🎥 VER DE FORA":"🛩️ CABINE";
  if(cabine)slotMapa.appendChild($("mapa"));else casaMapa.appendChild($("mapa"));
  camera.near=cabine?0.1:0.5;camera.updateProjectionMatrix();som.bip(800,1200,0.06,0.04)}
camBtn.addEventListener("pointerdown",e=>{e.stopPropagation();e.preventDefault();trocarCamera()});
addEventListener("keydown",e=>{if(e.code==="KeyC")trocarCamera()});
/* ---- painel da cabine: mostradores analógicos, ADI e HUD com fitas ---- */
const DIAIS={
  Vel:{id:"Vel",min:0,max:900,major:100,sub:5,a0:-135,a1:135,lab:v=>v/100,nome:"KM/H ×100",zonas:[[800,900,"#e5372b"]]},
  Alt:{id:"Alt",min:0,max:360,major:60,sub:5,a0:-135,a1:135,lab:v=>v,nome:"ALT  M",zonas:[]},
  Comb:{id:"Comb",min:0,max:100,major:25,sub:5,a0:-100,a1:100,lab:(v,i)=>["E","¼","½","¾","F"][i],nome:"COMBUSTÍVEL",zonas:[[0,20,"#e5372b"],[20,100,"#2e9e63"]]}
};
function dialHTML(o){
  const R=Math.PI/180,pt=(a,r)=>[(50+Math.sin(a*R)*r).toFixed(2),(50-Math.cos(a*R)*r).toFixed(2)],ang=v=>o.a0+(v-o.min)/(o.max-o.min)*(o.a1-o.a0);
  let s=`<svg viewBox="0 0 100 100"><defs><radialGradient id="f${o.id}" cx=".5" cy=".36" r=".75"><stop offset="0" stop-color="#242a31"/><stop offset="1" stop-color="#040506"/></radialGradient><linearGradient id="b${o.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a4adb7"/><stop offset=".5" stop-color="#3b4249"/><stop offset="1" stop-color="#14171a"/></linearGradient><radialGradient id="h${o.id}" cx=".35" cy=".3"><stop offset="0" stop-color="#c4ccd4"/><stop offset="1" stop-color="#3c434a"/></radialGradient></defs>`;
  s+=`<circle cx="50" cy="50" r="49.5" fill="url(#b${o.id})"/><circle cx="50" cy="50" r="46" fill="#08090b"/><circle cx="50" cy="50" r="44.5" fill="url(#f${o.id})"/>`;
  for(const z of o.zonas){const a=ang(z[0]),b=ang(z[1]),p=pt(a,41.5),q=pt(b,41.5);s+=`<path d="M${p[0]} ${p[1]} A41.5 41.5 0 ${b-a>180?1:0} 1 ${q[0]} ${q[1]}" stroke="${z[2]}" stroke-width="2.6" fill="none" opacity=".95"/>`}
  const nM=Math.round((o.max-o.min)/o.major);
  for(let i=0;i<=nM*o.sub;i++){const v=o.min+i*o.major/o.sub,a=ang(v),big=i%o.sub===0,p=pt(a,39.5),q=pt(a,big?31.5:35.5);
    s+=`<line x1="${p[0]}" y1="${p[1]}" x2="${q[0]}" y2="${q[1]}" stroke="#e9eef3" stroke-width="${big?1.7:.8}"/>`;
    if(big){const t=pt(a,24.5);s+=`<text x="${t[0]}" y="${t[1]}" dy=".35em" font-size="8" font-family="system-ui,sans-serif" font-weight="700" fill="#e9eef3" text-anchor="middle">${o.lab(v,i/o.sub)}</text>`}}
  s+=`<text x="50" y="78" font-size="5.2" font-family="system-ui,sans-serif" font-weight="700" fill="#8f99a4" text-anchor="middle" letter-spacing=".4">${o.nome}</text>`;
  s+=`<rect x="34" y="59" width="32" height="10" rx="2" fill="#030504" stroke="#3a4148" stroke-width=".8"/><text id="t${o.id}" x="50" y="66.4" font-size="7.4" font-family="ui-monospace,monospace" font-weight="700" fill="#9dffb0" text-anchor="middle">0</text>`;
  s+=`<g id="n${o.id}" transform="rotate(${o.a0} 50 50)"><polygon points="48.7,58 51.3,58 50.5,13 49.5,13" fill="#ff9a3a" stroke="#2a1500" stroke-width=".35"/><rect x="48.9" y="50" width="2.2" height="14" fill="#c9701d"/></g>`;
  s+=`<circle cx="50" cy="50" r="4.6" fill="url(#h${o.id})" stroke="#111" stroke-width=".5"/><circle cx="50" cy="50" r="1.3" fill="#222"/>`;
  s+=`<path d="M13 38 A40 40 0 0 1 62 10 L50 50 Z" fill="#fff" opacity=".055"/></svg>`;
  return s}
function adiHTML(){
  let t="";for(const d of[-60,-45,-30,-20,-10,10,20,30,45,60]){const a=d*Math.PI/180,x1=50+Math.sin(a)*43,y1=50-Math.cos(a)*43,x2=50+Math.sin(a)*(Math.abs(d)%30===0?36:39),y2=50-Math.cos(a)*(Math.abs(d)%30===0?36:39);t+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#fff" stroke-width="1.3"/>`}
  return `<svg viewBox="0 0 100 100"><defs><clipPath id="cAdi"><circle cx="50" cy="50" r="44.5"/></clipPath><linearGradient id="bAdi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a4adb7"/><stop offset=".5" stop-color="#3b4249"/><stop offset="1" stop-color="#14171a"/></linearGradient><linearGradient id="sAdi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4c86"/><stop offset="1" stop-color="#7db4e2"/></linearGradient><linearGradient id="gAdi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6238"/><stop offset="1" stop-color="#3f2a14"/></linearGradient></defs>
  <circle cx="50" cy="50" r="49.5" fill="url(#bAdi)"/><circle cx="50" cy="50" r="46" fill="#08090b"/>
  <g clip-path="url(#cAdi)"><g id="adiG"><rect x="-60" y="-80" width="220" height="130" fill="url(#sAdi)"/><rect x="-60" y="50" width="220" height="130" fill="url(#gAdi)"/><line x1="-60" y1="50" x2="160" y2="50" stroke="#fff" stroke-width="1.4"/>
  <g stroke="#fff" stroke-width="1"><line x1="40" y1="40" x2="60" y2="40"/><line x1="44" y1="45" x2="56" y2="45"/><line x1="44" y1="55" x2="56" y2="55"/><line x1="40" y1="60" x2="60" y2="60"/><line x1="36" y1="30" x2="64" y2="30"/><line x1="36" y1="70" x2="64" y2="70"/></g>
  <polygon points="50,8 46,16 54,16" fill="#ffb02e"/></g></g>
  ${t}<path d="M24 52 H40 L44 58 M76 52 H60 L56 58" stroke="#ffb02e" stroke-width="2.4" fill="none" stroke-linejoin="round"/><circle cx="50" cy="52" r="2" fill="#ffb02e"/>
  <text x="50" y="86" font-size="5.2" font-family="system-ui,sans-serif" font-weight="700" fill="#8f99a4" text-anchor="middle" letter-spacing=".4">ADI</text><path d="M13 38 A40 40 0 0 1 62 10 L50 50 Z" fill="#fff" opacity=".07"/></svg>`}
(function construirPainel(){
  $("iVel").innerHTML=dialHTML(DIAIS.Vel);$("iAlt").innerHTML=dialHTML(DIAIS.Alt);$("iComb").innerHTML=dialHTML(DIAIS.Comb);$("iAdi").innerHTML=adiHTML();
  // fitas do HUD
  let v="",al="",r="";
  for(let k=0;k<=1000;k+=20){const y=-k*0.5,big=k%100===0;v+=`<line x1="${big?96:101}" y1="${y}" x2="108" y2="${y}"/>`;if(big)v+=`<text x="92" y="${y+3}" text-anchor="end" stroke="none">${k}</text>`}
  for(let k=0;k<=600;k+=10){const y=-k*0.8,big=k%50===0;al+=`<line x1="292" y1="${y}" x2="${big?299:296}" y2="${y}"/>`;if(big)al+=`<text x="304" y="${y+3}" stroke="none">${k}</text>`}
  for(let k=0;k<=720;k+=5){const x=k*2,big=k%10===0,d=k%360;r+=`<line x1="${x}" y1="${big?201:203}" x2="${x}" y2="207"/>`;if(big){const n=d===0?"N":d===90?"E":d===180?"S":d===270?"O":String(d/10).padStart(2,"0");r+=`<text x="${x}" y="198" stroke="none">${n}</text>`}}
  $("fVel").innerHTML=v;$("fAlt").innerHTML=al;$("fRum").innerHTML=r;
  // rebites ao longo dos montantes
  let rb="";for(let i=0;i<9;i++){const t=i/8,yy=50+t*430;const xl=64-(yy/520)*52+4,xr=400-xl;rb+=`<circle cx="${xl.toFixed(1)}" cy="${yy.toFixed(1)}" r="1.9"/><circle cx="${xr.toFixed(1)}" cy="${yy.toFixed(1)}" r="1.9"/>`}
  $("rebites").innerHTML=rb;
})();
function agulha(o,val){const el=$("n"+o.id);if(el){const a=o.a0+clamp((val-o.min)/(o.max-o.min),0,1)*(o.a1-o.a0);el.setAttribute("transform",`rotate(${a.toFixed(1)} 50 50)`)}}
let _pn={kmh:null,alt:null,rum:null,rol:0,txt:{}};
function _txt(id,v){if(_pn.txt[id]!==v){_pn.txt[id]=v;$(id).textContent=v}}
function atualizarPainel(){
  // valores suavizados e arredondados: nada de números tremendo nem faixas balançando
  const ca=(estado==="cena"&&cena&&cena.v!==undefined)?cena:null;   // nas cenas automáticas o painel lê o estado do avião
  const rolEf=ca?ca.roll:Math.sign(rolagem)*Math.max(0,Math.abs(rolagem)-0.05);   // folga: pequenas inclinações das curvas do rio não inclinam o HUD
  const kmhA=(ca?ca.v:vel)*9,altA=ca?Math.max(0,(jato.position.y-(ca.YG||0))*30):ALT*30,rolA=rolEf*57.3*0.85;
  if(_pn.kmh===null){_pn.kmh=kmhA;_pn.alt=altA;_pn.rum=null}
  _pn.kmh=lerp(_pn.kmh,kmhA,0.1);_pn.alt=lerp(_pn.alt,altA,0.1);_pn.rol=lerp(_pn.rol,rolA,0.25);
  const kmh=Math.round(_pn.kmh),altm=Math.round(_pn.alt),rolG=Math.round(_pn.rol*2)/2;
  agulha(DIAIS.Vel,kmh);agulha(DIAIS.Alt,altm);agulha(DIAIS.Comb,comb);
  _txt("tVel",String(kmh));_txt("tAlt",String(altm));_txt("tComb",Math.round(comb)+"%");
  $("adiG").setAttribute("transform",`rotate(${rolG.toFixed(1)} 50 50)`);
  $("horizonte").setAttribute("transform",`rotate(${rolG.toFixed(1)} 200 300)`);
  const rumA=ca&&ca.psi!==undefined?(ca.psi-Math.PI)*57.3:-Math.atan2(cx(pz-6)-cx(pz),6)*57.3;
  if(_pn.rum===null)_pn.rum=rumA;else{let d=rumA-_pn.rum;d=((d+540)%360)-180;_pn.rum+=d*0.08}
  const rumoGraus=((Math.round(_pn.rum)%360)+360)%360;
  _txt("rumoTxt",String(rumoGraus).padStart(3,"0")+"°");
  $("fRum").setAttribute("transform",`translate(${(200-(rumoGraus+360)*2).toFixed(1)} 0)`);
  $("fVel").setAttribute("transform",`translate(0 ${(300+kmh*0.5).toFixed(1)})`);$("fAlt").setAttribute("transform",`translate(0 ${(300+altm*0.8).toFixed(1)})`);
  _txt("hVel",String(kmh));_txt("hAlt",String(altm));
  _txt("hMach","M "+(kmh/1225).toFixed(2));_txt("hComb","COMB "+Math.round(comb));
  const baixo=comb<25,pisca=Math.floor(tempo*3)%2===0;
  $("luzComb").classList.toggle("on",baixo&&pisca);$("luzMaster").classList.toggle("on",baixo&&pisca);$("luzEscudo").classList.toggle("on",invul>0);
}

/* ================= LOOP ================= */
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);canvas.style.width=w+"px";canvas.style.height=h+"px";camera.aspect=w/h;camera.fov=w<h?68:55;camera.updateProjectionMatrix()}
addEventListener("resize",resize);resize();

const camPos=new THREE.Vector3(),camAlvo=new THREE.Vector3(),olhar=new THREE.Vector3();
let vtAt=0,ultVento=-9;let ultimo=performance.now(),tempo=0,rolagem=0,camIni=false,vxS=0,yawS=0,yawIni=false;
for(let k=0;k<=FASES.length;k++)baseDaFase(k);
resetMundo();
camera.position.set(cx(0),16,28);

/* ================= FILME DE ABERTURA (tela inicial) ================= */
const cine={t:0,z0:0,objs:[],bal:[],heli:null,barco:null,f:{},ativo:false,dur:40,camD:null,acc:0};
const _cv=new THREE.Vector3(),_cv2=new THREE.Vector3();
function cineLimpar(){cine.objs.forEach(o=>scene.remove(o.obj));cine.objs=[];cine.bal.forEach(b=>scene.remove(b.m));cine.bal=[];cine.heli=cine.barco=null;cine.ativo=false;cine.camD=null}
function cineIniciar(){cineLimpar();cine.expP=null;cine.hp=null;cine.camD=null;cine.ativo=true;cine.t=0;cine.z0=pz;cine.f={};cine.acc=0;
  const zH=pz-398,zB=pz-430;
  const h=criarHeli();h.position.set(cx(zH)+4,ALT+1.2,zH);h.rotation.y=Math.PI;scene.add(h);cine.heli={obj:h,vivo:true};cine.objs.push(cine.heli);
  const b=criarBarco();b.position.set(cx(zB)-7,0,zB);scene.add(b);cine.barco={obj:b,vivo:true,z:zB};cine.objs.push(cine.barco)}
function cineTiro(alvo){for(const s of[-1,1]){const m=new THREE.Mesh(geoBala,matBala);m.scale.set(1.6,1.6,2.2);m.position.set(jato.position.x+s*1.1,ALT-0.15,jato.position.z-3);
  _cv.copy(alvo).add(_cv2.set((Math.random()-0.5)*1.5,(Math.random()-0.5)*1.2,0));const d=_cv.clone().sub(m.position);const L=d.length();m.lookAt(_cv);scene.add(m);cine.bal.push({m,v:d.normalize().multiplyScalar(150),vida:L/150})}}
function cineAtualizar(dt){
  if(!cine.ativo||cine.t>=cine.dur)cineIniciar();
  cine.t+=dt;const t=cine.t,h=cine.heli,b=cine.barco;
  // helicóptero patrulhando; cai em chamas quando atingido
  if(h&&h.vivo){const o=h.obj;o.userData.rotor.rotation.y+=dt*28;o.userData.rotT.rotation.x+=dt*40;o.userData.luz.visible=Math.floor(t*2)%2===0;
    if(h.queda){h.vy-=20*dt;o.position.y+=h.vy*dt;o.rotation.z+=4*dt;o.rotation.x+=1.2*dt;emitir(fumaca,o.position,2,2,0.9,2.2,0x666666,0x222222,2);emitir(fogo,o.position,1,3,0.4,1.5,0xffcc66,0xff4400,1);
      if(o.position.y<0.4){explosao(o.position.clone(),true);scene.remove(o);h.vivo=false}}
    else{o.position.y=ALT+1.2+Math.sin(t*1.3)*0.25;o.rotation.z=Math.sin(t*0.9)*0.04}}
  if(b&&b.vivo){const o=b.obj;b.z-=7*dt;const rumo=Math.atan2(cx(b.z-6)-cx(b.z),6);o.position.set(cx(b.z)-7,Math.sin(t*1.5)*0.08,b.z);o.rotation.y=-rumo;o.rotation.x=Math.sin(t*1.2)*0.02;o.userData.radar.rotation.y+=dt*3;o.userData.esteira.visible=true}
  // rajadas do caça e impactos
  cine.acc-=dt;
  if(h&&h.vivo&&!h.queda&&t>=14&&t<14.9&&cine.acc<=0){cine.acc=0.11;cineTiro(h.obj.position)}
  if(h&&h.vivo&&!h.queda&&t>=14.9){cine.hp=h.obj.position.clone();explosao(h.obj.position.clone(),true);h.queda=true;h.vy=1}
  if(b&&b.vivo&&t>=22.1&&t<22.9&&cine.acc<=0){cine.acc=0.11;_cv2.copy(b.obj.position);_cv2.y=1.6;cineTiro(_cv2.clone())}
  if(b&&b.vivo&&t>=22.9){const p=b.obj.position.clone();p.y=1.8;explosao(p,true);cine.expP=p.clone();p.x+=1.5;p.z+=2;explosao(p,false);scene.remove(b.obj);b.vivo=false}
  for(let i=cine.bal.length-1;i>=0;i--){const q=cine.bal[i];q.m.position.addScaledVector(q.v,dt);q.vida-=dt;if(q.vida<=0){scene.remove(q.m);cine.bal.splice(i,1)}}
  // câmera de cinema: 5 planos
  const J=jato.position,port=innerWidth<innerHeight,fb=port?18:0;let fov=45;
  const u=x=>x*x*(3-2*x);
  if(t<6){const k=t/6;const zA=cine.z0-60;camera.position.set(cx(zA)+13,2.0+k*2.2,zA);olhar.copy(J);fov=42+fb}
  else if(t<14){const k=(t-6)/8,a=lerp(2.3,0.55,u(k)),r=lerp(14,18,k);camera.position.set(J.x+Math.sin(a)*r,J.y+1.2+k*1.8,J.z+Math.cos(a)*r);olhar.set(J.x,J.y+0.5,J.z-6);fov=40+fb}
  else if(t<20){const k=(t-14)/6;camera.position.set(J.x-5+k*3,J.y+3.2-k*0.8,J.z+11);
    if(h&&h.vivo)olhar.copy(J).lerp(h.obj.position,0.55+0.3*k);else olhar.copy(cine.hp||J).setY(2.5);fov=40+fb-k*4}
  else if(t<27){if(!cine.camD&&b){cine.camD=new THREE.Vector3(cx(b.z)+6,2.2,b.z-30)}
    if(cine.camD){camera.position.copy(cine.camD)}else camera.position.set(J.x+10,3,J.z-60);
    if(b&&b.vivo)olhar.copy(b.obj.position).setY(1.8);
    else{const P=cine.expP||olhar;olhar.copy(P).setY(2.6+clamp((t-22.9),0,3)*0.5);const kk=u(clamp((t-25.6)/1.4,0,1));if(kk>0)olhar.lerp(J,kk)}
    fov=36+fb}
  else{const k=(t-27)/13;camera.position.set(J.x+Math.sin(t*0.5)*5,J.y+3+k*9,J.z+14+k*18);olhar.set(J.x,J.y,J.z-12);fov=lerp(52,36,k)+fb}
  camera.position.y=Math.max(camera.position.y,altura(camera.position.x,camera.position.z)+1.4,0.9);
  camera.position.x+=Math.sin(t*1.7)*0.04;camera.position.y+=Math.sin(t*2.3)*0.03;
  if(tremor>0){camera.position.x+=(Math.random()-0.5)*tremor*1.4;camera.position.y+=(Math.random()-0.5)*tremor*1.4;tremor=Math.max(0,tremor-dt*2.2)}
  camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(olhar);camera.rotation.z+=Math.sin(t*0.4)*0.015;
  // fusão para preto nas emendas do loop
  const fe=$("fade");const al=t<0.8?1-t/0.8:t>cine.dur-0.9?(t-(cine.dur-0.9))/0.9:0;fe.style.opacity=al.toFixed(2);
}
function passo(dt){
  tempo+=dt;
  const ativo=estado==="jogando";
  if(estado!==_cinemaOn){_cinemaOn=estado;document.body.classList.toggle("cinema",estado==="menu");if(estado!=="menu"){cineLimpar();$("fade").style.opacity=0;resize()}}
  if(estado==="jogando"||estado==="morto"){
    const v=estado==="morto"?vel*0.15:vel;pz-=v*dt;
  }else if(estado==="menu"){pz-=22*dt;alvoX=0;}
  const auto=estado==="cena"||estado==="fimFase";document.body.classList.toggle("auto",auto||estado==="pronto");
  atualizarBases();aguaU.estU.value=estreita(pz);
  if(estado==="cena")passoCena(dt);
  let rumo=0;
  if(!auto){
  // controle: o avião acompanha sozinho o curso do rio; o dedo só desloca para os lados (alvoX = deslocamento do centro)
  let j=joy;if(teclas.ArrowLeft)j=-1;if(teclas.ArrowRight)j=1;
  if(ativo){const curva=Math.sign(j)*Math.pow(Math.abs(j),1.12);if(j!==0)alvoX+=curva*34*dt;else alvoX=lerp(alvoX,ofs,1-Math.exp(-10*dt))}
  const lim=Math.max(2,hw(pz)-2.6);
  alvoX=clamp(alvoX,-lim,lim);
  const ofsAntes=ofs;
  ofs+=clamp((alvoX-ofs)*(1-Math.exp(-7*dt)),-34*dt,34*dt);
  {const Wv=ativo?REGIOES[regiaoDe(pz)].vento:0;const vt=Wv*Math.sin(tempo*0.5)*(0.65+0.35*Math.sin(tempo*0.13+1));vtAt+=(vt-vtAt)*(1-Math.exp(-2*dt));ofs+=vtAt*dt;
   if(Math.abs(vtAt)>Wv*0.55&&Wv>=6&&msgT<=0&&tempo-ultVento>5){ultVento=tempo;aviso("RAJADA DE VENTO "+(vtAt>0?"▶":"◀"),1.1)}}
  ofs=clamp(ofs,-lim,lim);
  px=cx(pz)+ofs;
  const vx=(ofs-ofsAntes)/Math.max(dt,1e-4);
  rumo=Math.atan2(cx(pz-6)-cx(pz),6); // direção do rio
  vxS=lerp(vxS,clamp(vx,-40,40),1-Math.exp(-11*dt));   // velocidade lateral suavizada rápido: o bico acompanha a trajetória real sem tremedeira
  const yawAlvo=-(rumo+Math.atan2(vxS,Math.max(vel,24))+ (ativo?j*0.10:0)); // yaw = rumo do rio + ângulo do vetor velocidade (frente+lateral) + leve antecipação do dedo
  if(!yawIni){yawS=yawAlvo;yawIni=true}else yawS=lerp(yawS,yawAlvo,1-Math.exp(-13*dt));
  rolagem=lerp(rolagem,clamp(-vxS*0.021-rumo*0.9-(ativo?j*0.10:0),-0.55,0.55),1-Math.exp(-6.5*dt)); // bank entra com a curva e sai ao soltar
  jato.position.set(px,ALT+Math.sin(tempo*2.1)*0.15,pz);
  jato.rotation.set(0.04+Math.sin(tempo*1.7)*0.02+Math.abs(vxS)*0.0008,yawS,rolagem);
  jato.userData.chama.scale.set(1,0.8+Math.random()*0.4+vel*0.006,1);
  if(invul>0){invul-=dt}
  if(estado==="jogando"||estado==="pronto")jato.visible=true;
  }
  if(estado==="fimFase"){const B=BASES[faseAtual+1];if(B){const a=-B.lado*Math.PI/2+Math.sin(tempo*0.3)*1.1,p=jato.position;camera.position.set(p.x+Math.sin(a)*20,p.y+7,p.z+Math.cos(a)*20);camera.lookAt(p.x,p.y+1,p.z)}}
  escudo.visible=invul>0&&estado==="jogando";if(escudo.visible){escudo.position.copy(jato.position);escudo.material.uniforms.a.value=Math.min(1,invul)*0.9;escudo.rotation.y+=dt}

  if(ativo){
    // velocidade e combustível
    {const d=difDe(pz);vel=lerp(vel,Math.min(78,36+d*4.2),dt*0.4);comb-=(3.4+d*0.38)*dt*(d>3?0.82:1);}
    // colisão com margens
    const d=distMargem(px,pz);
    {const I=ILHA(secDe(pz-200));if(I&&!I.avisada&&pz-I.zc>0&&pz-I.zc<I.L+230){I.avisada=true;aviso("ILHA À FRENTE! ESCOLHA UM LADO",2.6)}}
    if(d>0.3)bater();
    if(secDe(pz+20)>=FASE_INI[faseAtual+1]-1&&estado==="jogando"){iniciarPouso();return}
    // tiros
    const atirando=gatilho();tiroT-=dt;if(!atirando)tiroT=Math.min(tiroT,0);else if(tiroT<=0){tiroT=0.11;
      for(const s of[-1,1]){const m=new THREE.Mesh(geoBala,matBala);const sy=Math.sin(yawS),cy=Math.cos(yawS);   // a bala sai do bico na direção em que o avião aponta e segue reta
        m.position.set(px+s*1.1*cy-3*sy,ALT-0.15,pz+s*1.1*sy-3*cy);m.rotation.y=yawS;scene.add(m);balas.push({obj:m,vida:1.1,vx:-150*sy,vz:-150*cy})}
      if(!(som.laco&&som.laco.t))som.bip(1500,500,0.045,0.018)}
    if(comb<=0){comb=0;bater()}
  }
  // geração de entidades e pontes
  while(proxSpawn>pz-560&&secDe(proxSpawn)<FASE_INI[faseAtual+1]){const z=proxSpawn;proxSpawn-=(62+Math.random()*58-Math.min(40,difDe(z)*4.5))*(ilha(z)>4?0.65:1);
    const pertoPonte=Math.abs(z-proxPonte)<70;if(!pertoPonte&&z<-120&&estado!=="menu")spawnEm(z)}
  while(proxPonte>pz-600&&secDe(proxPonte+5)<FASE_INI[faseAtual+1]-1){const z=proxPonte;proxPonte-=PONTE_CADA;const p={t:"ponte",obj:criarPonte(z),x:cx(z),y:7,z,r:0,vivo:true};scene.add(p.obj);ents.push(p)}
  // blocos de terreno
  if((estado!=="cena"||(cena&&(cena.tipo==="decolagem"||cena.tipo==="pouso")))&&!(cena&&cena.tipo==="pouso"&&((cena.fase==="voo"&&cena.z-cena.zb<340)||(cena.fase==="roda"&&cena.t-cena.tToque<5))))blocos.forEach(   /* sem reciclar terreno nos últimos 340 m do pouso: evita a travada no toque */b=>{if(b.z0-BLOCO*0.5>pz+90){const minZ=Math.min(...blocos.map(q=>q.z0));montarBloco(b,minZ-BLOCO)}});
  // entidades
  abastecendo=false;let _hd=1e9;
  for(const e of ents){
    if(!e.vivo)continue;
    const perto=e.z>pz-200;
    if(e.t==="barco"&&e.vx&&perto){e.x+=e.vx*dt;const [A,B]=limCanal(e.x,e.z,3.5);if(e.x<A||e.x>B){e.vx*=-1;e.x=clamp(e.x,A,B);e.obj.rotation.y=e.vx>0?-Math.PI/2:Math.PI/2}
      e.obj.position.y=Math.sin(tempo*2+e.z)*0.12;e.obj.rotation.z=Math.sin(tempo*1.6+e.z)*0.04}
    if(e.t==="barco"){e.obj.userData.radar.rotation.y+=dt*3;e.obj.userData.esteira.visible=!!e.vx;if(!e.vx){e.obj.position.y=Math.sin(tempo*1.5+e.z)*0.1;e.obj.rotation.x=Math.sin(tempo*1.2+e.z)*0.03}}
    if(e.hitT>0){e.hitT-=dt;const on=e.hitT>0;if(e.obj.userData.mats)e.obj.userData.mats.forEach(m=>m.emissive.setHex(on?0xaa3a14:0))}
    if(e.t==="lancha"&&perto){e.z+=e.vz*dt;e.x+=e.vx*dt;const [A,B]=limCanal(e.x,e.z,3);if(e.x<A||e.x>B){e.vx*=-1;e.x=clamp(e.x,A,B)}
      e.obj.position.set(e.x,Math.sin(tempo*5+e.z)*0.08,e.z);e.obj.rotation.set(0,Math.atan2(-e.vx,-e.vz),Math.sin(tempo*3+e.z)*0.05)}
    if(e.t==="drone"&&perto){const dx=px-e.x;e.x+=clamp(dx*1.5,-15,15)*dt;e.z+=e.vz*dt;e.obj.position.set(e.x,ALT+Math.sin(tempo*8+e.z)*0.2,e.z);e.obj.rotation.z=clamp(dx*0.02,-0.4,0.4);e.obj.userData.rot.forEach(r=>r.rotation.y+=dt*60);e.obj.userData.luz.visible=Math.floor(tempo*6+e.z)%2===0}
    if(e.t==="navio"&&perto){e.x+=e.vx*dt;const [A,B]=limCanal(e.x,e.z,e.r+(e.boss?3:1.5));if(e.x<A||e.x>B){e.vx*=-1;e.x=clamp(e.x,A,B)}
      e.obj.position.y=Math.sin(tempo*1.1+e.z)*0.1;e.obj.rotation.set(Math.sin(tempo*0.9+e.z)*0.015,Math.PI,Math.sin(tempo*0.7+e.z)*0.02);e.obj.userData.radar.rotation.y+=dt*2.5}
    if(e.t==="obst"&&perto){e.obj.position.y=Math.sin(tempo*1.7+e.z)*0.14+(e.tp==="mina"?0.2:0);e.obj.rotation.z=Math.sin(tempo*1.2+e.z)*0.05;if(e.obj.userData.luz)e.obj.userData.luz.visible=Math.floor(tempo*2.5+e.z)%2===0}
    if(e.t==="heli"){_hd=Math.min(_hd,Math.hypot(e.z-pz,e.x-px));e.obj.userData.rotor.rotation.y+=dt*28;e.obj.userData.rotT.rotation.x+=dt*40;e.obj.userData.luz.visible=Math.floor(tempo*2+e.z)%2===0;
      if(e.vx&&perto){e.x+=e.vx*dt;const [A,B]=limCanal(e.x,e.z,3);if(e.x<A||e.x>B){e.vx*=-1;e.x=clamp(e.x,A,B)}}
      e.obj.rotation.y=e.vx?(e.vx>0?-Math.PI/2:Math.PI/2):0;e.obj.rotation.z=e.vx?Math.sign(e.vx)*-0.15:0;e.obj.position.y=ALT+Math.sin(tempo*2.4+e.z)*0.3}
    if(e.t==="jato"&&e.z>pz-200){e.x+=e.vx*dt;if(!e.som&&ativo&&e.z>pz-150){e.som=1;som.tocar("jato",0.25,1,clamp((e.x-px)/30,-1,1));som.tocar("aviso",0.35,1)}}
    if(e.obj.userData.marca){const d=pz-e.z;const m=e.obj.userData.marca;m.visible=d>35&&d<520;const k=clamp(d/120,0.6,2.4);m.scale.set(2.6*k,2.6*k,1)}
    if((e.t==="canhao"||e.armado)&&ativo){const d=pz-e.z;
      if(e.t==="canhao"){const tr=e.obj.userData.torre;const dx=px-e.x,dz=pz-e.z;tr.rotation.y=Math.atan2(-dx,-dz)+Math.PI;}
      if(d>28&&d<175){e.cd-=dt;if(e.cd<=0){const o=e.obj.position.clone();o.y+=e.t==="canhao"?2.8:e.t==="navio"?(e.boss?8:5):-0.5;_tt=e.t==="navio"?"canhao":e.t;_td=d;e.nT=(e.nT||0)+1;
        if(e.missil&&(e.boss?e.nT%3===0:e.nT%2===0))dispararMissil(o);else disparar(o);
        e.cd=e.t==="canhao"?Math.max(1.1,2.8-difDe(e.z)*0.18):e.t==="navio"?(e.boss?1.05:Math.max(1.5,2.7-difDe(e.z)*0.12)):Math.max(1.6,3.4-difDe(e.z)*0.15);
        if(e.t==="canhao"){e.obj.userData.boca.visible=true;setTimeout(()=>{e.obj.userData.boca.visible=false},90)}}}}
    e.obj.position.x=e.x;
    // colisão com o jogador
    if(ativo){
      const dz=Math.abs(e.z-pz);
      if(e.t==="ponte"){if(dz<4)bater()}
      else if(e.t==="comb"){if(dz<11&&Math.abs(e.x-px)<7.5){comb=Math.min(100,comb+420*dt);abastecendo=true;e.obj.userData.farol.material.color.setHex(0xffffff)}}
      else if(e.t==="navio"){if(dz<e.hl&&Math.abs(e.x-px)<e.r+0.6)bater()}
      else if(e.t!=="canhao"&&dz<3&&Math.abs(e.x-px)<e.r+0.6){e.vivo=false;scene.remove(e.obj);if(invul<=0)explosao(e.obj.position.clone(),false);bater()}
    }
  }
  for(const e of ents)if(e.t==="comb"&&e.obj.userData.farol){const perto=clamp((pz-e.z-12)/45,0,1);const p=(0.18+0.1*Math.sin(tempo*6))*perto;e.obj.userData.farol.material.opacity=p;e.obj.userData.farol.visible=perto>0.01;e.obj.userData.anel.scale.setScalar(1+0.12*Math.sin(tempo*6))}
  {const bs=ents.find(e=>e.boss&&e.vivo&&e.z>pz-300&&e.z<pz+30),bb=$("bossBar");
   if(bs){if(bb.style.display!=="block")bb.style.display="block";$("bossFill").style.width=(100*bs.hp/bs.hpMax).toFixed(1)+"%";if(bb.dataset.n!==bs.boss){bb.dataset.n=bs.boss;$("bossNome").textContent=bs.boss==="fortaleza"?"FORTALEZA":"ENCOURAÇADO"}}
   else if(bb.style.display!=="none")bb.style.display="none"}
  $("abast").style.opacity=abastecendo?1:0;
  if(abastecendo&&!_abAnt){som.tocar("coleta",0.7,1);som.tocar("succao",0.6,1)}if(estado==="jogando"&&comb<25&&!pausado&&(_alT-=dt)<=0){_alT=1.6;som.tocar("alarme",0.5,1)}if(comb>=25)_alT=0;if(!abastecendo&&_abAnt&&comb>=99)som.tocar("apito",0.6,1);_abAnt=abastecendo;
  som.musicaPara(estado==="menu"||(estado==="cena"&&cena&&cena.tipo==="decolagem")?"mus_intro":(faseAtual%2?"mus_b":"mus_a"));som.musEsc((estado==="cena"&&cena&&cena.tipo==="pouso")||estado==="fimFase"?0.4:1);
  som.heliVol(ativo?clamp(1-_hd/170,0,1)*0.9:0);
  if(abastecendo&&!som.buf.succao&&Math.random()<0.2)som.bip(500,950,0.06,0.03,"triangle");
  // projéteis inimigos
  for(const p of projs){
    if(p.home&&estado==="jogando"){_hv.copy(jato.position).sub(p.obj.position);const dd=_hv.length();if(dd>1){_hv.multiplyScalar(p.sp/dd);p.v.lerp(_hv,Math.min(1,dt*1.4));p.v.setLength(p.sp);p.obj.quaternion.setFromUnitVectors(_Y,_hv.copy(p.v).normalize())}
      if(Math.random()<0.6)emitir(fumaca,p.obj.position,1,1,0.5,1.1,0xe0e0e0,0x707070,0)}
    p.obj.position.addScaledVector(p.v,dt);p.vida-=dt;
    if(p.obj.position.y<-0.3){p.vida=0;emitir(fumaca,p.obj.position,6,6,0.6,1.6,0xdfe8ee,0x9fb0bb,3)}
    if(estado==="jogando"&&p.vida>0&&p.obj.position.distanceTo(jato.position)<2.2){p.vida=0;bater()}
    for(const b of balas){if(p.vida>0&&b.vida>0&&b.obj.position.distanceTo(p.obj.position)<2.4){p.vida=0;b.vida=0;pontuar(10);emitir(fogo,p.obj.position,14,10,0.3,1.4,0xffffcc,0xff8a2a,0)}}
    if(p.vida<=0)scene.remove(p.obj)}
  projs=projs.filter(p=>p.vida>0);
  // balas
  for(const b of balas){b.obj.position.z+=b.vz*dt;b.obj.position.x+=b.vx*dt;b.vida-=dt;
    const bx=b.obj.position.x,bz=b.obj.position.z;
    if(distMargem(bx,bz)>0.5&&b.vida>0){b.vida=0;emitir(fumaca,b.obj.position,3,4,0.5,1.5,0x7a6a55,0x3a3a3a,2)}
    for(const e of ents){if(!e.vivo||b.vida<=0||e.t==="comb")continue;
      const dz=Math.abs(e.z-bz),hit=e.t==="ponte"?dz<4:(dz<Math.max(4,e.hl||0)&&Math.abs(e.x-bx)<e.r+1.2);
      if(hit&&e.duro){b.vida=0;emitir(fumaca,b.obj.position,3,4,0.5,1.5,0xffffff,0x9a9a9a,2);som.tocar("dano",0.18,1.6);break}
      if(hit&&e.hp>1){b.vida=0;e.hp--;e.hitT=0.1;emitir(fogo,b.obj.position,4,6,0.25,1,0xffffcc,0xff8a2a,0);som.tocar("dano",0.12,1.9);pontuar(e.boss?2:5);break}
      if(hit){b.vida=0;e.vivo=false;
        const val={ponte:500,comb:80,barco:30,heli:60,jato:100,canhao:150,obst:25,lancha:50,drone:40,navio:300}[e.t];pontuar(val);
        const p=new THREE.Vector3(e.x,e.t==="ponte"?7:e.y+1.5,e.z);
        if(e.t==="ponte"){for(let k=-2;k<=2;k++)explosao(p.clone().add(new THREE.Vector3(k*hw(e.z)*0.45,0,0)),true);
          secao=secDe(e.z-5);const kf=faseDe(e.z+5);const resta=FASE_INI[kf+1]-1-secao;if(resta<=0){setTimeout(()=>{if(estado==="jogando")iniciarPouso()},700);aviso("ÚLTIMA PONTE! 🎉",1.5)}else aviso("PONTE DERRUBADA! FALTAM "+resta,2.2);if(navigator.vibrate)navigator.vibrate(60)}
        else explosao(p,e.t!=="barco"&&e.t!=="lancha");
        if(e.boss){const F=e.boss==="fortaleza",pt=F?3000:1500;pontuar(pt);comb=Math.min(100,comb+35);
          for(let q=0;q<8;q++)setTimeout(()=>{explosao(p.clone().add(new THREE.Vector3((Math.random()-0.5)*16,Math.random()*5,(Math.random()-0.5)*22)),true)},q*130);
          aviso((F?"FORTALEZA":"ENCOURAÇADO")+" DESTRUÍDO! +"+pt,2.6)}
        scene.remove(e.obj)}}
    if(b.vida<=0)scene.remove(b.obj)}
  balas=balas.filter(b=>b.vida>0);
  atualizarVulcao(dt);
  ents=ents.filter(e=>{if(!e.vivo)return false;if(e.z>pz+40||(e.t==="jato"&&Math.abs(e.x-cx(e.z))>hw(e.z)+120)){scene.remove(e.obj);return false}return true});
  // fumaça do rastro e partículas
  atualizarSistema(fogo,dt,false);atualizarSistema(fumaca,dt,true);
  flash.intensity=Math.max(0,flash.intensity-dt*18);
  // água acompanha
  agua.position.set(cx(pz),-0.05,pz-250);aguaU.t.value=tempo;
  {const s0=secDe(pz);for(let k=0;k<4;k++){const I=ILHA(s0-1+k);const v=aguaU.ilhas.value[k];if(I)v.set(I.zc,I.L,I.max,0);else v.set(1e9,0,0,0)}}
  // sol e sombra seguem o jogador
  sol.position.set(px+55,62,pz-110);sol.target.position.set(px,0,pz-30);
  ceu.position.set(px,0,pz);
  {const R=PAL[regiaoDe(pz)],k=1-Math.exp(-0.8*dt);const u=ceu.material.uniforms;u.top.value.lerp(R.top,k);u.hor.value.lerp(R.hor,k);u.uT.value=tempo;
   scene.fog.color.copy(u.hor.value);aguaU.ceuTop.value.copy(u.top.value);aguaU.ceuHor.value.copy(u.hor.value);sol.color.lerp(R.sol,k);sol.intensity=lerp(sol.intensity,R.solI*1.18,k);atualizarClima(dt,R);
   {const kf=estado==="menu"?0:faseAtual;const pf=Math.min(FASES[kf]-1,Math.max(1,secDe(pz)-FASE_INI[kf]+1));$("regiao").textContent="Fase "+(kf+1)+"/"+FASES.length+" · "+REGIOES[regDeFase(kf)].nome+" · Ponte "+pf+"/"+(FASES[kf]-1)}}
  nuvens.forEach(n=>{let z=n.userData.oz+((pz*0.15)%700);n.position.set(px+n.userData.ox,n.userData.y,pz+((n.userData.oz-pz*0.85)%700+700)%700-650)});
  // câmera
  if(auto){if(cabine&&cena&&(cena.tipo==="pouso"||cena.tipo==="decolagem")&&!cena.explodiu){   // cabine nas cenas automáticas: olho do piloto no avião, acompanhando atitude, rente ao chão
    jato.updateMatrixWorld(true);_ol.set(0,0.95,-1.4).applyQuaternion(jato.quaternion).add(jato.position);camera.position.copy(_ol);camera.quaternion.copy(jato.quaternion);jato.visible=false;_cabAuto=true;camIni=false;atualizarPainel()}}
  else if(estado==="menu"){cineAtualizar(dt)}
  else if(cabine&&estado!=="menu"){
    const cz=pz-1.2;camera.position.set(px,ALT+0.95,cz);
    if(tremor>0){camera.position.x+=(Math.random()-0.5)*tremor*0.6;camera.position.y+=(Math.random()-0.5)*tremor*0.6;tremor=Math.max(0,tremor-dt*2.2)}
    olhar.set(cx(pz-55)+ofs,ALT-1.2,pz-55);camera.lookAt(olhar);camera.rotation.z+=Math.sign(rolagem)*Math.max(0,Math.abs(rolagem)-0.05)*0.85;
    camIni=false;
  }else{
  const czc=pz+20,cxc=cx(czc)+ofs*0.88;
  let cyc=ALT+13;for(const ox of[-3,0,3])cyc=Math.max(cyc,altura(cxc+ox,czc)+6.5);
  camAlvo.set(cxc,cyc,czc);
  if(!camIni){camPos.copy(camAlvo);camIni=true}
  camPos.lerp(camAlvo,1-Math.exp(-5*dt));
  camera.position.copy(camPos);
  if(tremor>0){camera.position.x+=(Math.random()-0.5)*tremor;camera.position.y+=(Math.random()-0.5)*tremor;tremor=Math.max(0,tremor-dt*2.2)}
  olhar.set(cx(pz-75)+ofs*0.75,ALT-2,pz-75);camera.lookAt(olhar);camera.rotation.z+=rolagem*0.05;
  }
  if(_cabAuto&&(!auto||!cabine||!cena||cena.explodiu)){_cabAuto=false;if(!cena||!cena.explodiu)jato.visible=true}
  if(cabine&&estado!=="menu"&&!auto){jato.visible=false;escudo.visible=false;atualizarPainel()}
  // som
  if(estado!=="cena")som.ajustarMotor(vel,estado==="jogando"||estado==="menu",estado==="jogando"&&gatilho(),estado==="menu"?0:0.8);{const dc=$("somDica");if(dc)dc.style.display=(estado==="menu"&&!(som.ac&&som.ac.state==="running"))?"block":"none"}
  // HUD
  if(estado!=="menu"){
    $("pontos").textContent=pontos;$("recorde").textContent="👑 "+Math.max(recorde,pontos);
    $("vidas").textContent="✈️".repeat(Math.max(0,vidas));
    const f=$("combBar");f.style.width=comb+"%";f.style.background=comb<25?"#ff4d4d":comb<50?"#ffc53d":"#3dd68c";
    $("combBaixo").style.opacity=comb<25&&estado==="jogando"&&Math.floor(tempo*3)%2?1:0;
    $("vel").textContent=Math.round(vel*9)+" km/h";
  }
  if(estado!=="menu")desenharMapa();
  if(msgT>0){msgT-=dt;if(msgT<=0)$("msg").classList.remove("on")}
}
const pausaBtn=$("pausaBtn"),pausaEl=$("pausa");let _pbVis=false;
function pausar(on){if(on===pausado)return;if(on&&!(estado==="jogando"||estado==="cena"||estado==="fimFase"||estado==="pronto"))return;pausado=on;pausaEl.classList.toggle("on",on);
  try{if(som.ac)(on||som.mudo)?som.ac.suspend():som.ac.resume()}catch(e){}}
pausaBtn.addEventListener("pointerdown",e=>{e.stopPropagation();e.preventDefault();pausar(true)});
$("retomar").addEventListener("click",()=>pausar(false));
document.addEventListener("visibilitychange",()=>{if(document.hidden)pausar(true)});
addEventListener("blur",()=>pausar(true));
addEventListener("keydown",e=>{if(e.code==="KeyP"||e.code==="Escape")pausar(!pausado)});
function ajustarQualidade(dt){ // mantém a fluidez em celulares fracos (fases tardias: vulcão/boss/muitas entidades)
  fpsAcc+=dt;fpsN++;fpsT+=dt;
  if(fpsT>=1.2){const fps=fpsN/Math.max(fpsAcc,0.001);fpsAcc=0;fpsN=0;fpsT=0;
    if(fps<45&&qual>0.6){qual=Math.max(0.6,qual-0.3);renderer.setPixelRatio(qual);resize();
      if(qual<=0.95&&sol.shadow.mapSize.x>512){sol.shadow.mapSize.set(512,512);if(sol.shadow.map){sol.shadow.map.dispose();sol.shadow.map=null}}
      if(qual<=0.65)sol.castShadow=false;}
    else if(fps>58&&qual<qualMax){qual=Math.min(qualMax,qual+0.15);renderer.setPixelRatio(qual);resize();if(qual>0.8)sol.castShadow=true;}}
}
function quadro(t){
  const dtReal=Math.min(0.25,(t-ultimo)/1000);
  let dt=Math.min(0.05,dtReal);ultimo=t;
  if(!pausado){
    if(congela>0){congela-=dt;dt*=0.08}
    uVT.value=t/1000;
    const mostrar=estado==="jogando"||estado==="cena";if(mostrar!==_pbVis){_pbVis=mostrar;pausaBtn.style.display=mostrar?"block":"none"}
    try{passo(dt)}catch(err){console.error(err)}
    if(estado==="jogando"||estado==="cena")ajustarQualidade(dtReal);
  }
  ceu.position.copy(camera.position);
  renderer.render(scene,camera);requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
window.__jogo={bot(){joy=0;const f=ents.find(e=>e.t!=='ponte'&&e.t!=='comb'&&e.z<pz&&e.z>pz-60&&Math.abs(e.x-px)<6);alvoX=f?(f.x>px?-10:10):0},get vidas(){return vidas},get balas(){return balas.length},get atirando(){return gatilho()},get comb(){return comb},get estado(){return estado},novoJogo,get pontos(){return pontos},get pz(){return pz}};
})();
