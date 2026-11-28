/* RIO EM CHAMAS 3D — protótipo */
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
// 10 fases: nº de pontes (comprimento) cresce junto com a dificuldade
const FASES=[2,2,3,3,4,4,5,5,6,7];
const FASE_INI=[0];for(const n of FASES)FASE_INI.push(FASE_INI[FASE_INI.length-1]+n);
function faseDe(z){const sc=secDe(z);for(let k=0;k<FASES.length;k++)if(sc<FASE_INI[k+1])return k;return FASES.length-1}
function difDe(z){const k=faseDe(z),sc=secDe(z);return k+clamp((sc-FASE_INI[k])/FASES[k],0,1)*0.7}
let estreitaFase=1;
function estreita(z){return Math.max(0.72,1-faseDe(z)*0.03)}
function hw(z){
  let w=(30+7*Math.sin(z*0.0067+2)+3*Math.sin(z*0.019))*estreita(z);
  const dPonte=Math.abs(((-z)%PONTE_CADA+PONTE_CADA)%PONTE_CADA-PONTE_CADA/2); // distância à ponte
  const perto=PONTE_CADA/2-dPonte; // 0 na ponte
  if(perto<60) w=lerp(22*Math.max(0.85,estreita(z)),w,perto/60);
  return w+ilha(z)*0.85;
}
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
 {nome:"VALE VERDE",grama:0x56803a,grama2:0x3b6427,seca:0x8a8a4a,rocha:0x787068,rocha2:0x5d5852,areia:0xb9a57a,top:0x2f6fb8,hor:0xbcd6ea,sol:0xffe2b8,solI:1.9,morro:1},
 {nome:"CÂNION VERMELHO",grama:0x8a7a3a,grama2:0x6e6230,seca:0xa8864a,rocha:0xa8603e,rocha2:0x7e4630,areia:0xd2a46e,top:0x3a78c0,hor:0xe3c9a6,sol:0xffd29a,solI:2.1,morro:1.45},
 {nome:"ENTARDECER",grama:0x5a7034,grama2:0x3e5428,seca:0x8a7a44,rocha:0x7a6a62,rocha2:0x5a4c48,areia:0xc29a70,top:0x3b3f86,hor:0xf2a36a,sol:0xff9a5a,solI:1.7,morro:1.1},
 {nome:"MATA FECHADA",grama:0x2f6a2a,grama2:0x1f4e20,seca:0x4f6a2e,rocha:0x5e665e,rocha2:0x474e48,areia:0x8f8462,top:0x56789a,hor:0xb7c8c4,sol:0xf2f0dc,solI:1.5,morro:0.9}
];
function regiaoDe(z){return faseDe(z)%REGIOES.length}
function ruido(x,z){return Math.sin(x*0.045+z*0.013)*Math.cos(z*0.037-x*0.011)*5+Math.sin(x*0.13+z*0.09)*1.6+Math.sin(z*0.21+x*0.05)*0.8}
function distMargem(x,z){const a=Math.abs(x-cx(z)),ih=ilha(z);if(ih>0&&a<ih)return ih-a;const dOut=a-hw(z);if(ih>0)return Math.max(dOut,ih-a);return dOut}
function limCanal(x,z,m){const cs=canais(z);let c=cs[0];for(const k of cs)if(x>=k[0]-2&&x<=k[1]+2)c=k;return[c[0]+m,c[1]-m]}
function canais(z){const c=cx(z),w=hw(z),ih=ilha(z);if(ih>0.5)return[[c-w,c-ih],[c+ih,c+w]];return[[c-w,c+w]]}
function altura(x,z){
  const ih=ilha(z),a=Math.abs(x-cx(z));
  if(ih>0&&a<ih){const di=ih-a;return Math.min(1,di/3)*1.8+Math.min(4,di*0.25)+ruido(x*1.3,z*1.3)*0.25*Math.min(1,di/6)}
  const d=a-hw(z);
  if(d<0) return -2.5+d*0.02;
  const margem=Math.min(1,d/5)*2.2;
  const fm=REGIOES[regiaoDe(z)].morro;const morro=Math.pow(Math.max(0,d-4),1.15)*0.42*fm;
  return margem+Math.min(46*fm,morro)+ruido(x,z)*Math.min(1,d/18);
}

/* ================= RENDER ================= */
const canvas=$("c");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
const COR_NEBLINA=new THREE.Color(0xbcd6ea);
scene.fog=new THREE.Fog(COR_NEBLINA,170,640);
const camera=new THREE.PerspectiveCamera(62,1,0.5,1100);

// céu em degradê
const ceu=new THREE.Mesh(new THREE.SphereGeometry(800,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color(0x2f6fb8)},hor:{value:new THREE.Color(0xbcd6ea)},sol:{value:new THREE.Vector3(0.45,0.28,-0.85).normalize()}},
  vertexShader:"varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader:"uniform vec3 top;uniform vec3 hor;uniform vec3 sol;varying vec3 vP;void main(){float h=clamp(vP.y*1.6,0.0,1.0);vec3 c=mix(hor,top,pow(h,0.7));float s=max(dot(vP,sol),0.0);c+=vec3(1.0,0.85,0.6)*pow(s,180.0)*2.0+vec3(1.0,0.8,0.5)*pow(s,8.0)*0.25;gl_FragColor=vec4(c,1.0);}"}));
scene.add(ceu);

scene.add(new THREE.HemisphereLight(0xd6e6ff,0x6a7048,1.0));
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
  g+=onda(p,normalize(vec2(0.3,1.0)),0.18,2.1,0.55);
  g+=onda(p,normalize(vec2(-0.7,0.6)),0.31,2.7,0.32);
  g+=onda(p,normalize(vec2(0.9,0.2)),0.57,3.4,0.18);
  g+=onda(p,normalize(vec2(-0.2,-1.0)),1.13,4.2,0.08);
  g+=onda(p,normalize(vec2(0.6,-0.8)),2.1,5.5,0.04);
  vec3 N=normalize(vec3(-g.x*0.55,1.0,-g.y*0.55));
  vec3 V=normalize(cameraPosition-vW);
  vec3 R=reflect(-V,N);
  vec3 ceu=mix(ceuHor,ceuTop,pow(clamp(R.y,0.0,1.0),0.6));
  float fres=0.03+0.97*pow(1.0-max(dot(N,V),0.0),5.0);
  float aa=abs(vW.x-cx(vW.z));float ihh=ilhaX(vW.z);float d=hw(vW.z)-aa;if(ihh>0.5)d=min(d,aa-ihh);
  vec3 agua=mix(raso,fundo,smoothstep(0.0,14.0,d));
  vec3 col=mix(agua,ceu*0.9,clamp(fres,0.0,0.85));
  float spec=pow(max(dot(R,sunDir),0.0),260.0)*6.0+pow(max(dot(R,sunDir),0.0),40.0)*0.25;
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
const BLOCO=220,LARG=300,SX=130,SZ=96;
function texDetalhe(){const S=512,c=document.createElement("canvas");c.width=c.height=S;const g=c.getContext("2d");
  g.fillStyle="#d8d8d8";g.fillRect(0,0,S,S);
  for(let i=0;i<260;i++){const x=Math.random()*S,y=Math.random()*S,r=8+Math.random()*40,v=200+Math.random()*55|0;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${v},${v},${v},.5)`);gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<9000;i++){const x=Math.random()*S,y=Math.random()*S,v=150+Math.random()*105|0;g.strokeStyle=`rgba(${v},${v},${v},.55)`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(Math.random()-0.5)*3,y-2-Math.random()*5);g.stroke()}
  for(let i=0;i<1500;i++){const v=110+Math.random()*60|0;g.fillStyle=`rgba(${v},${v},${v},.6)`;g.fillRect(Math.random()*S,Math.random()*S,2,2)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(26,20);t.anisotropy=renderer.capabilities.getMaxAnisotropy?Math.min(8,renderer.capabilities.getMaxAnisotropy()):4;t.encoding=THREE.sRGBEncoding;return t}
const matTerra=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.95,metalness:0,map:texDetalhe()});
const cAreia=new THREE.Color(0xb9a57a),cLama=new THREE.Color(0x6b5a3e),cGrama=new THREE.Color(0x56803a),cGrama2=new THREE.Color(0x3b6427),cSeca=new THREE.Color(0x8a8a4a),cRocha=new THREE.Color(0x787068),cRocha2=new THREE.Color(0x5d5852),cFundo=new THREE.Color(0x2e2a20);const _c=new THREE.Color();
const PAL=REGIOES.map(r=>({grama:new THREE.Color(r.grama),grama2:new THREE.Color(r.grama2),seca:new THREE.Color(r.seca),rocha:new THREE.Color(r.rocha),rocha2:new THREE.Color(r.rocha2),areia:new THREE.Color(r.areia),top:new THREE.Color(r.top),hor:new THREE.Color(r.hor),sol:new THREE.Color(r.sol),solI:r.solI,morro:r.morro}));
const blocos=[];
// árvores instanciadas (pinheiros em duas camadas + árvores redondas) e pedras
const ARV_POR_BLOCO=300,PEDRA_POR_BLOCO=110;
const geoCopa=new THREE.ConeGeometry(2.6,6,8);geoCopa.translate(0,5.2,0);
const geoCopa2=new THREE.ConeGeometry(1.8,4.6,8);geoCopa2.translate(0,8.6,0);
const geoTronco=new THREE.CylinderGeometry(0.3,0.45,3,6);geoTronco.translate(0,1.5,0);
const geoRedonda=new THREE.IcosahedronGeometry(2.8,1);geoRedonda.translate(0,5.2,0);
const geoPedra=new THREE.DodecahedronGeometry(1.2,0);
const matFolha=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.85,flatShading:true});
const N4=ARV_POR_BLOCO*4;
const copas=new THREE.InstancedMesh(geoCopa,matFolha,N4),copas2=new THREE.InstancedMesh(geoCopa2,matFolha,N4),redondas=new THREE.InstancedMesh(geoRedonda,matFolha,N4);
const troncos=new THREE.InstancedMesh(geoTronco,new THREE.MeshStandardMaterial({color:0x4e3520,roughness:1}),N4);
const pedras=new THREE.InstancedMesh(geoPedra,new THREE.MeshStandardMaterial({color:0x8a847a,roughness:0.9,flatShading:true}),PEDRA_POR_BLOCO*4);
[copas,copas2,redondas,pedras].forEach(m=>{m.castShadow=true;scene.add(m)});scene.add(troncos);
const ZERO=new THREE.Matrix4().makeScale(0,0,0);
const CASA_POR_BLOCO=10,ARB_POR_BLOCO=220;
const geoParede=new THREE.BoxGeometry(4,2.6,5);geoParede.translate(0,1.3,0);
const geoTelhado=new THREE.ConeGeometry(3.9,1.8,4);geoTelhado.rotateY(Math.PI/4);geoTelhado.scale(1,1,1.25);geoTelhado.translate(0,3.5,0);
const geoDeck=new THREE.BoxGeometry(2,0.25,9);geoDeck.translate(0,0.5,0);
const paredes=new THREE.InstancedMesh(geoParede,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9}),CASA_POR_BLOCO*4);
const telhados=new THREE.InstancedMesh(geoTelhado,new THREE.MeshStandardMaterial({color:0x9c3b26,roughness:0.75,flatShading:true}),CASA_POR_BLOCO*4);
const decks=new THREE.InstancedMesh(geoDeck,new THREE.MeshStandardMaterial({color:0x6e5236,roughness:1}),CASA_POR_BLOCO*4);
const arbustos=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9,flatShading:true}),ARB_POR_BLOCO*4);
[paredes,telhados,decks,arbustos].forEach(m=>{m.castShadow=true;m.receiveShadow=true;scene.add(m)});
const JUNCO_POR_BLOCO=420,TRONCO_POR_BLOCO=14,POSTE_POR_BLOCO=40;
const geoJunco=new THREE.ConeGeometry(0.12,1.8,4);geoJunco.translate(0,0.9,0);
const juncos=new THREE.InstancedMesh(geoJunco,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9}),JUNCO_POR_BLOCO*4);
const geoTora=new THREE.CylinderGeometry(0.35,0.4,5,7);geoTora.rotateZ(Math.PI/2);
const toras=new THREE.InstancedMesh(geoTora,new THREE.MeshStandardMaterial({color:0x5c432c,roughness:1}),TRONCO_POR_BLOCO*4);
const geoPoste=new THREE.CylinderGeometry(0.1,0.12,1.4,5);geoPoste.translate(0,0.7,0);
const postes=new THREE.InstancedMesh(geoPoste,new THREE.MeshStandardMaterial({color:0x6b5038,roughness:1}),POSTE_POR_BLOCO*4);
[juncos,toras,postes].forEach(m=>{m.castShadow=true;scene.add(m)});
const ESTRADA=17;
const coresParede=[0xe9e2d0,0xd8c9a8,0xf2efe6,0xc9d8d0,0xe7d2b8].map(c=>new THREE.Color(c));
const coresFolha=[0x2f5e24,0x3a6b2a,0x26501f,0x4a7a30,0x56702c,0x3d5f2e].map(c=>new THREE.Color(c));
const tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpS=new THREE.Vector3(),tmpP=new THREE.Vector3(),eixoY=new THREE.Vector3(0,1,0);

function montarBloco(b,z0){
  b.z0=z0;
  const pos=b.mesh.geometry.attributes.position,col=b.mesh.geometry.attributes.color;
  for(let i=0;i<pos.count;i++){
    const lx=pos.getX(i),lz=pos.getZ(i);const wz=z0+lz;const wx=lx+cx(wz)*0.6;
    pos.setX(i,lx);const y=altura(wx,wz);pos.setY(i,y);b.wx[i]=wx;
    const d=distMargem(wx,wz);
    const incl=Math.hypot(altura(wx+1,wz)-altura(wx-1,wz),altura(wx,wz+1)-altura(wx,wz-1))/2;
    const n=ruido(wx*2.3,wz*2.3)/7.4,n2=ruido(wx*0.6+50,wz*0.6)/7.4;
    if(d<0)_c.copy(cFundo);
    else if(d<1.2)_c.copy(cLama);
    else if(d<4)_c.copy(PAL[regiaoDe(wz)].areia).lerp(cLama,0.25+0.2*n);
    else if(Math.abs(d-ESTRADA)<1.6&&incl<0.6)_c.copy(cLama).lerp(cAreia,0.45+0.2*n);
    else{const R=PAL[regiaoDe(wz)];_c.copy(R.grama).lerp(R.grama2,0.5+0.5*n);_c.lerp(R.seca,clamp(n2*0.6+0.1,0,0.45));
      const rocha=clamp((incl-0.55)*2.2,0,1)+clamp((y-24*R.morro)/10,0,1);if(rocha>0)_c.lerp(n>0?R.rocha:R.rocha2,clamp(rocha,0,1));
      const estr=Math.sin(y*1.7+n*2)*0.5+0.5;if(rocha>0.6&&R.morro>1.2)_c.lerp(R.areia,estr*0.25);}
    const v=0.92+((i*9301+49297)%233280)/233280*0.14;
    col.setXYZ(i,_c.r*v,_c.g*v,_c.b*v);
  }
  // reposiciona x real (deslocamento segue o rio para ter terreno dos dois lados)
  for(let i=0;i<pos.count;i++)pos.setX(i,b.wx[i]);
  pos.needsUpdate=true;col.needsUpdate=true;b.mesh.geometry.computeVertexNormals();b.mesh.geometry.computeBoundingSphere();
  b.mesh.position.z=z0;
  // árvores
  for(let k=0;k<ARV_POR_BLOCO;k++){
    const idx=b.i*ARV_POR_BLOCO+k;
    const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const ihA=ilha(wz);const naIlha=ihA>7&&Math.random()<0.5;
    const dist=naIlha?Math.random()*(ihA-4):hw(wz)+6+Math.pow(Math.random(),0.8)*90;const wx=cx(wz)+lado*dist;const y=altura(wx,wz);
    const s=0.6+Math.random()*0.9;
    tmpQ.setFromAxisAngle(eixoY,Math.random()*6.28);tmpP.set(wx,y-0.3,wz);tmpS.set(s,s*(0.85+Math.random()*0.5),s);tmpM.compose(tmpP,tmpQ,tmpS);
    const pinheiro=Math.random()<0.65;
    if(y>32||naBase(wx,wz)){copas.setMatrixAt(idx,ZERO);copas2.setMatrixAt(idx,ZERO);redondas.setMatrixAt(idx,ZERO);troncos.setMatrixAt(idx,ZERO)}
    else{troncos.setMatrixAt(idx,tmpM);
      if(pinheiro){copas.setMatrixAt(idx,tmpM);copas2.setMatrixAt(idx,tmpM);redondas.setMatrixAt(idx,ZERO)}
      else{redondas.setMatrixAt(idx,tmpM);copas.setMatrixAt(idx,ZERO);copas2.setMatrixAt(idx,ZERO)}}
    const cor=coresFolha[(Math.random()*coresFolha.length)|0].clone().multiplyScalar(0.85+Math.random()*0.3);
    copas.setColorAt(idx,cor);copas2.setColorAt(idx,cor.clone().multiplyScalar(1.08));redondas.setColorAt(idx,cor.clone().lerp(new THREE.Color(0x6b8a2a),0.3));
  }
  for(let k=0;k<PEDRA_POR_BLOCO;k++){
    const idx=b.i*PEDRA_POR_BLOCO+k;const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const grande=k%4===0;const dist=hw(wz)+(grande?8+Math.random()*40:0.5+Math.random()*12);const wx=cx(wz)+lado*dist;const y=altura(wx,wz);const s=grande?2.5+Math.random()*3.5:0.5+Math.random()*1.6;
    tmpQ.setFromEuler(new THREE.Euler(Math.random()*3,Math.random()*3,Math.random()*3));tmpP.set(wx,y-0.2,wz);tmpS.set(s*1.3,s*0.7,s);tmpM.compose(tmpP,tmpQ,tmpS);pedras.setMatrixAt(idx,naBase(wx,wz)?ZERO:tmpM);
  }
  for(let k=0;k<CASA_POR_BLOCO;k++){
    const idx=b.i*CASA_POR_BLOCO+k;const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const dist=hw(wz)+7+Math.random()*10;const wx=cx(wz)+lado*dist;const y=altura(wx,wz);
    const inc=Math.abs(altura(wx+3,wz)-altura(wx-3,wz));
    if(inc>3.5||Math.random()<0.35||naBase(wx,wz)){paredes.setMatrixAt(idx,ZERO);telhados.setMatrixAt(idx,ZERO);decks.setMatrixAt(idx,ZERO);continue}
    const ang=lado>0?Math.PI/2:-Math.PI/2;tmpQ.setFromAxisAngle(eixoY,ang+(Math.random()-0.5)*0.3);tmpP.set(wx,y-0.4,wz);tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ,tmpS);
    paredes.setMatrixAt(idx,tmpM);telhados.setMatrixAt(idx,tmpM);paredes.setColorAt(idx,coresParede[(Math.random()*coresParede.length)|0]);
    const dx=cx(wz)+lado*(hw(wz)-1.5);tmpQ.setFromAxisAngle(eixoY,Math.PI/2);tmpP.set(dx,-0.2,wz);tmpM.compose(tmpP,tmpQ,tmpS);decks.setMatrixAt(idx,tmpM);
  }
  for(let k=0;k<ARB_POR_BLOCO;k++){
    const idx=b.i*ARB_POR_BLOCO+k;const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const dist=hw(wz)+3+Math.random()*40;const wx=cx(wz)+lado*dist;const y=altura(wx,wz);const s=0.6+Math.random()*1.1;
    tmpQ.setFromAxisAngle(eixoY,Math.random()*6.28);tmpP.set(wx,y+s*0.4,wz);tmpS.set(s*1.3,s*0.8,s*1.2);tmpM.compose(tmpP,tmpQ,tmpS);
    arbustos.setMatrixAt(idx,y>30||naBase(wx,wz)?ZERO:tmpM);arbustos.setColorAt(idx,coresFolha[(Math.random()*coresFolha.length)|0].clone().multiplyScalar(1.05+Math.random()*0.25));
  }
  for(let k=0;k<JUNCO_POR_BLOCO;k++){const idx=b.i*JUNCO_POR_BLOCO+k;const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const dist=hw(wz)-0.8+Math.random()*3.2;const wx=cx(wz)+lado*dist;const y=Math.max(-0.4,altura(wx,wz));const s=0.6+Math.random()*0.9;
    tmpQ.setFromEuler(new THREE.Euler((Math.random()-0.5)*0.5,Math.random()*6,(Math.random()-0.5)*0.5));tmpP.set(wx,y,wz);tmpS.set(s,s*(0.8+Math.random()*0.8),s);tmpM.compose(tmpP,tmpQ,tmpS);
    juncos.setMatrixAt(idx,tmpM);juncos.setColorAt(idx,new THREE.Color().setHSL(0.18+Math.random()*0.08,0.45,0.32+Math.random()*0.15))}
  for(let k=0;k<TRONCO_POR_BLOCO;k++){const idx=b.i*TRONCO_POR_BLOCO+k;const lz=(Math.random()-0.5)*BLOCO,wz=z0+lz,lado=Math.random()<0.5?-1:1;
    const dist=hw(wz)+1+Math.random()*4;const wx=cx(wz)+lado*dist;const y=altura(wx,wz);
    tmpQ.setFromEuler(new THREE.Euler(0,Math.random()*6,(Math.random()-0.5)*0.2));tmpP.set(wx,y+0.2,wz);tmpS.set(0.6+Math.random()*0.6,1,1);tmpM.compose(tmpP,tmpQ,tmpS);toras.setMatrixAt(idx,tmpM)}
  for(let k=0;k<POSTE_POR_BLOCO;k++){const idx=b.i*POSTE_POR_BLOCO+k;const wz=z0-BLOCO/2+k*(BLOCO/POSTE_POR_BLOCO);const lado=b.i%2?1:-1;
    const wx=cx(wz)+lado*(hw(wz)+ESTRADA+3.2);const y=altura(wx,wz);tmpQ.identity();tmpP.set(wx,y,wz);tmpS.set(1,1,1);tmpM.compose(tmpP,tmpQ,tmpS);postes.setMatrixAt(idx,y>28||naBase(wx,wz)?ZERO:tmpM)}
  [juncos,toras,postes].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});
  [copas,copas2,redondas,troncos,pedras,paredes,telhados,decks,arbustos].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});
}
for(let i=0;i<4;i++){
  const g=new THREE.PlaneGeometry(LARG,BLOCO,SX,SZ);g.rotateX(-Math.PI/2);
  g.setAttribute("color",new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3));
  const m=new THREE.Mesh(g,matTerra);m.receiveShadow=true;m.castShadow=false;scene.add(m);
  const b={mesh:m,i,z0:0,wx:new Float32Array(g.attributes.position.count)};blocos.push(b);
}

/* ---------- nuvens ---------- */
function texNuvem(){const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("2d");
  for(let i=0;i<18;i++){const x=34+Math.random()*60,y=50+Math.random()*28,r=10+Math.random()*16;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,"rgba(255,255,255,.55)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,128,128)}
  g.globalCompositeOperation="destination-in";const m=g.createRadialGradient(64,64,10,64,64,62);m.addColorStop(0,"rgba(0,0,0,1)");m.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=m;g.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c)}
const tNuvem=texNuvem(),nuvens=[];
for(let i=0;i<14;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tNuvem,transparent:true,depthWrite:false,opacity:0.85,fog:false}));
  sp.scale.set(120+Math.random()*90,50+Math.random()*30,1);sp.userData={ox:(Math.random()-0.5)*500,oz:-Math.random()*700,y:95+Math.random()*50};scene.add(sp);nuvens.push(sp)}

/* ================= MODELOS ================= */
const matMetal=new THREE.MeshStandardMaterial({color:0x8c96a0,metalness:0.75,roughness:0.32});
const matEscuro=new THREE.MeshStandardMaterial({color:0x2c3138,metalness:0.6,roughness:0.4});
const matVidro=new THREE.MeshStandardMaterial({color:0x10202c,metalness:0.9,roughness:0.05,envMapIntensity:2});
function criarJato(){
  const g=new THREE.Group();
  const corpo=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.75,7,14),matMetal);corpo.rotation.x=Math.PI/2;g.add(corpo);
  const bico=new THREE.Mesh(new THREE.ConeGeometry(0.55,2.6,14),matMetal);bico.rotation.x=-Math.PI/2;bico.position.z=-4.8;g.add(bico);
  const cabine=new THREE.Mesh(new THREE.SphereGeometry(0.55,12,10,0,Math.PI*2,0,Math.PI/2),matVidro);cabine.scale.set(0.9,0.8,2.2);cabine.position.set(0,0.35,-2.2);g.add(cabine);
  const asaS=new THREE.Shape();asaS.moveTo(0,1.6);asaS.lineTo(4.6,-1.2);asaS.lineTo(4.6,-2);asaS.lineTo(0,-1.8);asaS.closePath();
  const asaG=new THREE.ExtrudeGeometry(asaS,{depth:0.14,bevelEnabled:false});asaG.rotateX(Math.PI/2);
  const a1=new THREE.Mesh(asaG,matMetal);a1.position.y=-0.05;g.add(a1);const a2=a1.clone();a2.scale.x=-1;g.add(a2);
  const estS=new THREE.Shape();estS.moveTo(0,0.6);estS.lineTo(1.8,-0.5);estS.lineTo(1.8,-0.9);estS.lineTo(0,-0.8);estS.closePath();
  const estG=new THREE.ExtrudeGeometry(estS,{depth:0.1,bevelEnabled:false});estG.rotateX(Math.PI/2);
  const e1=new THREE.Mesh(estG,matMetal);e1.position.set(0,0,3);g.add(e1);const e2=e1.clone();e2.scale.x=-1;g.add(e2);
  const lemeS=new THREE.Shape();lemeS.moveTo(0,0);lemeS.lineTo(1.9,0);lemeS.lineTo(1.4,1.9);lemeS.lineTo(0.9,1.9);lemeS.closePath();
  const leme=new THREE.Mesh(new THREE.ExtrudeGeometry(lemeS,{depth:0.1,bevelEnabled:false}),matEscuro);leme.rotation.y=-Math.PI/2;leme.position.set(0.05,0.3,1.8);g.add(leme);
  const bocal=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.5,0.6,14),matEscuro);bocal.rotation.x=Math.PI/2;bocal.position.z=3.7;g.add(bocal);
  const chama=new THREE.Mesh(new THREE.ConeGeometry(0.42,2.2,12),new THREE.MeshBasicMaterial({color:0xffa04a,transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false}));
  chama.rotation.x=Math.PI/2;chama.position.z=4.9;g.add(chama);g.userData.chama=chama;
  const faixa=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.02,2.2),new THREE.MeshStandardMaterial({color:0xffc53d,roughness:0.5}));faixa.position.set(0,0.56,0.5);g.add(faixa);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true}});
  return g;
}
const texEspuma=(()=>{const c=document.createElement("canvas");c.width=64;c.height=256;const g=c.getContext("2d");
  for(let i=0;i<500;i++){const y=Math.random()*256,spread=4+y*0.11,x=32+(Math.random()-0.5)*2*spread;const a=(1-y/256)*0.5;g.fillStyle=`rgba(255,255,255,${a})`;g.beginPath();g.arc(x,y,1+Math.random()*2.5,0,6.29);g.fill()}
  return new THREE.CanvasTexture(c)})();
function criarBarco(){
  const g=new THREE.Group();
  // casco com proa afinada e fundo em V (frente = -z)
  const hg=new THREE.BoxGeometry(3.2,1.5,10,8,4,20);const P=hg.attributes.position;
  for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);
    const f=clamp((-z-1)/4,0,1);x*=1-Math.pow(f,1.6)*0.92;
    if(y<0)y-=(1-Math.abs(x)/1.6)*0.55;y+=f*f*0.45*(y>0?1:0.4);
    if(z>4.5)x*=0.95;P.setXYZ(i,x,y,z)}
  hg.computeVertexNormals();
  const casco=new THREE.Mesh(hg,new THREE.MeshStandardMaterial({color:0x7e8b96,roughness:0.45,metalness:0.3,emissive:0x101418}));casco.position.y=0.35;g.add(casco);
  const linha=new THREE.Mesh(new THREE.BoxGeometry(3.25,0.18,8.4),new THREE.MeshStandardMaterial({color:0x8e2a22,roughness:0.6}));linha.position.set(0,-0.05,0.6);g.add(linha);
  const conves=new THREE.Mesh(new THREE.BoxGeometry(2.9,0.12,8.6),new THREE.MeshStandardMaterial({color:0x9a8366,roughness:0.85}));conves.position.set(0,1.12,0.4);g.add(conves);
  // cabine com para-brisa inclinado
  const cab=new THREE.Mesh(new THREE.BoxGeometry(2.2,1.3,2.8),new THREE.MeshStandardMaterial({color:0xd9dde0,roughness:0.5,metalness:0.1}));cab.position.set(0,1.8,1.2);g.add(cab);
  const teto=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.15,3.1),new THREE.MeshStandardMaterial({color:0x9aa3aa,roughness:0.5}));teto.position.set(0,2.5,1.2);g.add(teto);
  const pb=new THREE.Mesh(new THREE.PlaneGeometry(2.1,0.8),matVidro);pb.position.set(0,1.95,-0.22);pb.rotation.x=-0.35;g.add(pb);
  for(const sx of[-1,1]){const jl=new THREE.Mesh(new THREE.PlaneGeometry(2.2,0.55),matVidro);jl.position.set(sx*1.11,1.95,1.2);jl.rotation.y=sx*Math.PI/2;g.add(jl)}
  // mastro, radar e antena
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.09,2.2,6),matEscuro);mast.position.set(0,3.6,1.6);g.add(mast);
  const radar=new THREE.Mesh(new THREE.BoxGeometry(1.4,0.12,0.25),matEscuro);radar.position.set(0,4.2,1.6);g.add(radar);g.userData.radar=radar;
  const bandeira=new THREE.Mesh(new THREE.PlaneGeometry(0.7,0.45),new THREE.MeshStandardMaterial({color:0x2a7a3a,side:THREE.DoubleSide}));bandeira.position.set(0.35,4.5,1.6);g.add(bandeira);
  // canhão na proa
  const torre=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.6,0.5,12),matEscuro);torre.position.set(0,1.45,-2.6);g.add(torre);
  const cano=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,1.8,8),matEscuro);cano.rotation.x=Math.PI/2.2;cano.position.set(0,1.6,-3.4);g.add(cano);
  // guarda-corpo
  const matG=new THREE.MeshStandardMaterial({color:0xcfd4d8,metalness:0.6,roughness:0.4});
  for(const sx of[-1,1]){const r=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,6.5,4),matG);r.rotation.x=Math.PI/2;r.position.set(sx*1.35,1.7,2.4);g.add(r)
    for(let z=-0.6;z<=5.6;z+=1.2){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,0.55,4),matG);p.position.set(sx*1.35,1.45,z);g.add(p)}}
  // esteira de espuma (aparece quando anda)
  const est=new THREE.Mesh(new THREE.PlaneGeometry(5,16),new THREE.MeshBasicMaterial({map:texEspuma,transparent:true,depthWrite:false,opacity:0.9}));
  est.rotation.x=-Math.PI/2;est.position.set(0,0.08,12.5);g.add(est);g.userData.esteira=est;
  g.traverse(o=>{if(o.isMesh&&o!==est)o.castShadow=true});return g;
}
function criarHeli(){
  const g=new THREE.Group();
  const mat=new THREE.MeshStandardMaterial({color:0x9aa86a,roughness:0.5,metalness:0.2,emissive:0x1c2010});
  const matB=new THREE.MeshStandardMaterial({color:0x7d8a55,roughness:0.55,metalness:0.2,emissive:0x141a0c});
  // fuselagem em gota (torno), apontando para -z
  const pts=[];for(let i=0;i<=16;i++){const t=i/16;const r=Math.sin(Math.PI*Math.pow(t,0.75))*1.35*(t<0.85?1:1-(t-0.85)*3);pts.push(new THREE.Vector2(Math.max(0.05,r),(t-0.4)*5.2))}
  const fg=new THREE.LatheGeometry(pts,18);fg.rotateX(Math.PI/2);
  const fus=new THREE.Mesh(fg,mat);fus.scale.set(1,1.05,1);g.add(fus);
  const barriga=new THREE.Mesh(new THREE.BoxGeometry(1.9,0.5,3),matB);barriga.position.set(0,-0.95,0.2);g.add(barriga);
  // cabine de vidro
  const vid=new THREE.Mesh(new THREE.SphereGeometry(1,18,14),new THREE.MeshStandardMaterial({color:0x1a2f3a,metalness:0.9,roughness:0.08,envMapIntensity:2.2}));vid.scale.set(1.12,0.95,1.25);vid.position.set(0,0.25,-1.75);g.add(vid);
  // motor
  const mot=new THREE.Mesh(new THREE.BoxGeometry(1.2,0.7,2.6),matB);mot.position.set(0,1.25,0.6);g.add(mot);
  for(const sx of[-1,1]){const esc=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.28,0.6,10),matEscuro);esc.rotation.x=Math.PI/2;esc.position.set(sx*0.45,1.25,2.1);g.add(esc)}
  // cauda afinada
  const cauda=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.42,5.2,10),mat);cauda.rotation.x=Math.PI/2;cauda.position.set(0,0.45,4.4);g.add(cauda);
  const fin=new THREE.Mesh(new THREE.BoxGeometry(0.12,1.6,1),new THREE.MeshStandardMaterial({color:0xd8352a,roughness:0.5}));fin.position.set(0,1.2,6.8);fin.rotation.x=-0.25;g.add(fin);
  for(const z of[3.2,4.4]){const f=new THREE.Mesh(new THREE.CylinderGeometry(0.33,0.36,0.35,10),new THREE.MeshStandardMaterial({color:0xf2f2f2,roughness:0.5}));f.rotation.x=Math.PI/2;f.position.set(0,0.45,z);g.add(f)}
  const estrela=new THREE.Mesh(new THREE.CircleGeometry(0.45,5),new THREE.MeshBasicMaterial({color:0xffffff}));estrela.position.set(1.36,0,0.2);estrela.rotation.y=Math.PI/2;g.add(estrela);const e2s=estrela.clone();e2s.position.x=-1.36;e2s.rotation.y=-Math.PI/2;g.add(e2s);
  const estab=new THREE.Mesh(new THREE.BoxGeometry(2,0.08,0.6),mat);estab.position.set(0,0.5,6.1);g.add(estab);
  const rotT=new THREE.Group();const pt=new THREE.Mesh(new THREE.BoxGeometry(0.05,1.6,0.18),matEscuro);rotT.add(pt);const pt2=pt.clone();pt2.rotation.x=Math.PI/2;rotT.add(pt2);
  rotT.position.set(0.18,1.4,6.9);g.add(rotT);g.userData.rotT=rotT;
  // asinhas com casulos de foguete
  const asa=new THREE.Mesh(new THREE.BoxGeometry(3.6,0.1,0.8),matB);asa.position.set(0,-0.2,0.3);g.add(asa);
  for(const sx of[-1,1]){const pod=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,1.4,10),matEscuro);pod.rotation.x=Math.PI/2;pod.position.set(sx*1.6,-0.45,0.2);g.add(pod)}
  // esquis com suportes
  for(const sx of[-1,1]){const sk=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,3.8,6),matEscuro);sk.rotation.x=Math.PI/2;sk.position.set(sx*1.05,-1.65,0);g.add(sk);
    const pon=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,0.5,6),matEscuro);pon.rotation.x=0.9;pon.position.set(sx*1.05,-1.5,-2);g.add(pon);
    for(const z of[-0.9,0.9]){const sup=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.9,6),matEscuro);sup.position.set(sx*0.95,-1.25,z);sup.rotation.z=sx*0.25;g.add(sup)}}
  // rotor principal: 4 pás longas + disco borrado
  const eixo=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,0.7,8),matEscuro);eixo.position.y=1.85;g.add(eixo);
  const rotor=new THREE.Group();
  for(let i=0;i<4;i++){const pa=new THREE.Mesh(new THREE.BoxGeometry(5.6,0.05,0.32),matEscuro);pa.position.x=2.8;const h=new THREE.Group();h.add(pa);h.rotation.y=i*Math.PI/2;pa.rotation.x=0.06;rotor.add(h)}
  const disco=new THREE.Mesh(new THREE.CircleGeometry(5.6,32),new THREE.MeshBasicMaterial({color:0x222222,transparent:true,opacity:0.16,depthWrite:false,side:THREE.DoubleSide}));disco.rotation.x=-Math.PI/2;rotor.add(disco);
  rotor.position.y=2.2;g.add(rotor);g.userData.rotor=rotor;
  const luz=new THREE.Mesh(new THREE.SphereGeometry(0.12,8,6),new THREE.MeshBasicMaterial({color:0xff2020}));luz.position.set(0,-1.1,1.6);g.add(luz);g.userData.luz=luz;
  g.traverse(o=>{if(o.isMesh&&o!==disco)o.castShadow=true});g.scale.setScalar(0.95);return g;
}
function criarCanhao(){
  const g=new THREE.Group();
  const conc=new THREE.MeshStandardMaterial({color:0x9c9a8e,roughness:0.9});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(2.4,3,1.6,8),conc);base.position.y=0.8;g.add(base);
  const sacos=new THREE.Mesh(new THREE.TorusGeometry(2.9,0.45,6,12),new THREE.MeshStandardMaterial({color:0x8d7a52,roughness:1}));sacos.rotation.x=Math.PI/2;sacos.position.y=0.4;g.add(sacos);
  const torre=new THREE.Group();torre.position.y=1.6;g.add(torre);
  const cup=new THREE.Mesh(new THREE.SphereGeometry(1.5,14,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0x6f7a52,roughness:0.6,metalness:0.3}));torre.add(cup);
  const cano=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.28,3.4,10),matEscuro);cano.rotation.x=Math.PI/2-0.25;cano.position.set(0,0.75,-1.7);torre.add(cano);
  const boca=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),new THREE.MeshBasicMaterial({color:0xffb04a}));boca.position.set(0,1.15,-3.3);boca.visible=false;torre.add(boca);
  g.userData.torre=torre;g.userData.boca=boca;
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g;
}
const geoProj=new THREE.SphereGeometry(0.55,10,8);
const matProj=new THREE.MeshBasicMaterial({color:0xffa23a});
const texBrilho=(()=>{const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"rgba(255,220,150,1)");r.addColorStop(0.3,"rgba(255,140,40,.7)");r.addColorStop(1,"rgba(255,80,0,0)");g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const matBrilho=new THREE.SpriteMaterial({map:texBrilho,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
let projs=[];
function disparar(origem,cad){
  // mira na posição futura do avião
  const V=36+difDe(pz)*2.2;let alvo=new THREE.Vector3(px,ALT,pz);let T=0;
  for(let k=0;k<3;k++){T=origem.distanceTo(alvo)/V;alvo.set(cx(pz-vel*T)+ofs,ALT,pz-vel*T)}
  const v=alvo.clone().sub(origem).normalize().multiplyScalar(V);
  const m=new THREE.Mesh(geoProj,matProj);m.position.copy(origem);const sp=new THREE.Sprite(matBrilho);sp.scale.set(4,4,1);m.add(sp);scene.add(m);
  projs.push({obj:m,v,vida:4.5});som.bip(220,90,0.18,0.05,"sawtooth");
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
  const farol=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,26,16,1,true),new THREE.MeshBasicMaterial({color:0x3dff8a,transparent:true,opacity:0.22,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  farol.position.y=13;g.add(farol);g.userData.farol=farol;
  const anel=new THREE.Mesh(new THREE.RingGeometry(4.2,5,32),new THREE.MeshBasicMaterial({color:0x3dff8a,transparent:true,opacity:0.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));
  anel.rotation.x=-Math.PI/2;anel.position.y=0.15;g.add(anel);g.userData.anel=anel;
  return g;
}
function criarJatoInimigo(){const j=criarJato();j.traverse(o=>{if(o.isMesh&&o.material===matMetal)o.material=new THREE.MeshStandardMaterial({color:0xb84a3a,metalness:0.5,roughness:0.35,emissive:0x2a0c08})});j.scale.setScalar(0.85);return j}
function criarPonte(z){
  const g=new THREE.Group();const w=hw(z)*2+30;
  const matC=new THREE.MeshStandardMaterial({color:0x8a8780,roughness:0.85});
  const tab=new THREE.Mesh(new THREE.BoxGeometry(w,1.4,7),matC);tab.position.y=7;g.add(tab);
  const asf=new THREE.Mesh(new THREE.BoxGeometry(w,0.1,5.6),new THREE.MeshStandardMaterial({color:0x2b2b2b,roughness:0.9}));asf.position.y=7.75;g.add(asf);
  for(let x=-w/2+4;x<w/2;x+=9){const f=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.12,0.3),new THREE.MeshBasicMaterial({color:0xffd23d}));f.position.set(x,7.82,0);g.add(f)}
  for(const s of[-1,1]){const gr=new THREE.Mesh(new THREE.BoxGeometry(w,0.9,0.25),matC);gr.position.set(0,8.2,s*3.2);g.add(gr)}
  for(const px of[-hw(z)*0.5,hw(z)*0.5]){const p=new THREE.Mesh(new THREE.CylinderGeometry(1,1.2,10,10),matC);p.position.set(px,1.5,0);g.add(p)}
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
  som.boom(grande);tremor=Math.max(tremor,grande?0.9:0.35);
}

/* ================= SOM ================= */
const som={ac:null,motor:null,
  ctx(){try{if(!this.ac)this.ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}return this.ac},
  bip(f1,f2,d,v,tipo){const a=this.ctx();if(!a)return;try{const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=tipo||"square";o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+0.02)}catch(e){}},
  boom(gr){const a=this.ctx();if(!a)return;try{const n=a.sampleRate*(gr?1.1:0.5),b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.2);const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=b;f.type="lowpass";f.frequency.value=gr?380:900;g.gain.value=gr?0.6:0.3;s.connect(f);f.connect(g);g.connect(a.destination);s.start()}catch(e){}},
  ligarMotor(){const a=this.ctx();if(!a||this.motor)return;try{const n=a.sampleRate*2,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
    const s=a.createBufferSource();s.buffer=b;s.loop=true;const f=a.createBiquadFilter();f.type="bandpass";f.frequency.value=400;f.Q.value=0.6;const g=a.createGain();g.gain.value=0.05;
    const o=a.createOscillator();o.type="sawtooth";o.frequency.value=90;const go=a.createGain();go.gain.value=0.015;
    s.connect(f);f.connect(g);g.connect(a.destination);o.connect(go);go.connect(a.destination);s.start();o.start();this.motor={f,g,o,go}}catch(e){}},
  ajustarMotor(vel,on){if(!this.motor)return;try{this.motor.f.frequency.value=300+vel*8;this.motor.o.frequency.value=70+vel*1.2;this.motor.g.gain.value=on?0.05:0;this.motor.go.gain.value=on?0.015:0}catch(e){}}
};

/* ================= ESTADO DO JOGO ================= */
const jato=criarJato();scene.add(jato);
const escudo=new THREE.Mesh(new THREE.SphereGeometry(5.2,24,16),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{a:{value:1}},
  vertexShader:"varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
  fragmentShader:"uniform float a;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.0-abs(dot(vN,vV)),2.5);gl_FragColor=vec4(vec3(0.35,0.8,1.0)*f*a,1.0);}"}));
escudo.scale.set(1,0.55,1.3);escudo.visible=false;scene.add(escudo);
const ALT=5.2;
let estado="menu",pz=0,px=0,alvoX=0,ofs=0,vel=0,comb=100,vidas=3,pontos=0,secao=0,invul=0,tremor=0,recorde=load("rio3d_recorde",0),tiroT=0,proxSpawn=-80,proxPonte=-PONTE_CADA,abastecendo=false,msgT=0;
let ents=[],balas=[];
const geoBala=new THREE.CylinderGeometry(0.09,0.09,2.4,5);geoBala.rotateX(Math.PI/2);
const matBala=new THREE.MeshBasicMaterial({color:0xfff3a0});

function aviso(txt,seg){const el=$("msg");el.textContent=txt;el.classList.add("on");msgT=seg||1.8}
function resetMundo(){
  ents.forEach(e=>scene.remove(e.obj));ents=[];projs.forEach(p=>scene.remove(p.obj));projs=[];balas.forEach(b=>scene.remove(b.obj));balas=[];
  pz=0;px=cx(0);alvoX=0;ofs=0;proxSpawn=-90;proxPonte=-PONTE_CADA;
  blocos.forEach((b,i)=>montarBloco(b,-i*BLOCO+BLOCO*0.5));
}
function novoJogo(k){
  k=k||0;resetMundo();vel=36;comb=100;vidas=3;pontos=0;secao=FASE_INI[k];invul=0;
  $("start").classList.remove("on");$("over").classList.remove("on");$("faseConc").classList.remove("on");$("hud").classList.add("on");
  som.ligarMotor();camIni=false;snap={pontos:0,vidas:3};iniciarDecolagem(k);
}
function comecarFase(){
  $("iniciarFase").classList.remove("on");estado="jogando";invul=1.5;comb=100;vel=36;trem.visible=false;camIni=false;
  snap={pontos,vidas};aviso("FASE "+(faseAtual+1)+" · "+FASES[faseAtual]+" PONTES",2.2);
}
function spawnEm(z){
  const sc=difDe(z),r=Math.random();
  const pComb=0.42-Math.min(0.26,sc*0.03);
  const pCanhao=sc>=2?Math.min(0.22,0.07+(sc-2)*0.025):0;
  const pJato=sc>=1?Math.min(0.17,0.04+sc*0.015):0;
  const largura=hw(z)-4;let x=cx(z)+(Math.random()*2-1)*largura;
  const ih=ilha(z),I=ILHA(secDe(z));
  const ladoCanal=(tipo)=>{const dif=I?I.dificil:1;if(tipo==="comb")return Math.random()<0.72?-dif:dif;return Math.random()<0.8?dif:-dif};
  const mexe=p=>Math.random()<Math.min(0.92,p-0.12+sc*0.09);
  let e=null;
  if(r<pComb){e={t:"comb",obj:criarTanque(),r:3.2}}
  else if(r<pComb+pCanhao){const lado=Math.random()<0.5?-1:1;e={t:"canhao",obj:criarCanhao(),r:4.2,lado,cd:1.5+Math.random()*1.5}}
  else if(r<pComb+pCanhao+pJato){const lado=Math.random()<0.5?-1:1;e={t:"jato",obj:criarJatoInimigo(),r:3,vx:-lado*(26+sc*3),lado}}
  else if(r<pComb+pCanhao+pJato+(1-pComb-pCanhao-pJato)*0.5){e={t:"barco",obj:criarBarco(),r:2.6,vx:(Math.random()<0.5?-1:1)*(3+sc*1.0)*(mexe(0.35)?1:0)}}
  else{e={t:"heli",obj:criarHeli(),r:3,vx:(Math.random()<0.5?-1:1)*(4.5+sc*1.2)*(mexe(0.4)?1:0),armado:sc>=4&&Math.random()<Math.min(0.7,0.25+(sc-4)*0.1),cd:2+Math.random()*2}}
  e.z=z;e.vivo=true;
  if(ih>4&&e.t!=="jato"&&e.t!=="canhao"){const L=ladoCanal(e.t);x=cx(z)+L*(ih+3+Math.random()*Math.max(1,hw(z)-ih-7))}
  if(e.t==="canhao"){e.x=cx(z)+e.lado*(hw(z)+1.8);e.y=Math.max(0.2,altura(e.x+e.lado*1.5,z))}
  else e.x=e.t==="jato"?cx(z)+e.lado*(hw(z)+60):x;
  if(e.t!=="canhao")e.y=e.t==="heli"?ALT:e.t==="jato"?ALT+0.5:0;
  if(e.t==="jato"){e.obj.rotation.y=e.vx>0?-Math.PI/2:Math.PI/2}
  if(e.t==="barco")e.obj.rotation.y=e.vx?(e.vx>0?-Math.PI/2:Math.PI/2):(Math.random()-0.5)*0.8;
  if(e.t!=="comb")marcar(e.obj,e.t==="heli"?4.2:e.t==="canhao"?5:e.t==="jato"?3:5.5);
  e.obj.position.set(e.x,e.y,e.z);scene.add(e.obj);ents.push(e);
}
function pontuar(v,pos){pontos+=v;const el=$("pontos");el.textContent=pontos;el.classList.remove("pulse");void el.offsetWidth;el.classList.add("pulse")}
function bater(){
  if(invul>0||estado!=="jogando")return;
  explosao(jato.position.clone(),true);jato.visible=false;if(navigator.vibrate)navigator.vibrate([90,50,90]);
  vidas--;estado="morto";
  if(vidas<=0){
    if(pontos>recorde){recorde=pontos;save("rio3d_recorde",recorde)}
    som.ajustarMotor(0,false);
    setTimeout(()=>{estado="fim";$("final").textContent=pontos;
      $("bestTxt").textContent=(pontos>=recorde&&pontos>0?"🏆 Novo recorde! ":"Recorde: "+recorde+" · ")+"Pontes derrubadas: "+secao;
      $("over").classList.add("on");$("hud").classList.remove("on")},1600);
    return;
  }
  setTimeout(()=>{const ihR=ilha(pz);alvoX=ofs=ihR>0.5?-(ihR+hw(pz))/2:0;px=cx(pz)+ofs;comb=100;invul=2.5;jato.visible=true;
    ents=ents.filter(e=>{if(e.t!=="ponte"&&Math.abs(e.z-pz)<160){scene.remove(e.obj);return false}return true});projs.forEach(p=>scene.remove(p.obj));projs=[];
    estado="jogando";aviso("VIDAS: "+vidas,1.2)},1300);
}

/* ================= CONTROLES ================= */
let joy=0; // -1 a 1
const joyEl=$("joy"),knob=$("knob");
function joyMover(e){const r=joyEl.getBoundingClientRect();const max=r.width*0.36;const dx=clamp(e.clientX-(r.left+r.width/2),-max,max);joy=dx/max;knob.style.transform=`translate(calc(-50% + ${dx}px),-50%)`}
joyEl.addEventListener("pointerdown",e=>{e.preventDefault();try{joyEl.setPointerCapture(e.pointerId)}catch(_){}joyEl.classList.add("on");joyMover(e)});
joyEl.addEventListener("pointermove",e=>{if(joyEl.classList.contains("on"))joyMover(e)});
const joySolta=()=>{joyEl.classList.remove("on");joy=0;knob.style.transform="translate(-50%,-50%)"};
joyEl.addEventListener("pointerup",joySolta);joyEl.addEventListener("pointercancel",joySolta);
const teclas={};addEventListener("keydown",e=>teclas[e.code]=true);addEventListener("keyup",e=>teclas[e.code]=false);
$("go").onclick=()=>novoJogo(0);$("again").onclick=()=>novoJogo(Math.min(faseAtual,load("rio3d_fase",0)));
$("iniciarBtn").onclick=comecarFase;
$("btnProx").onclick=()=>{$("faseConc").classList.remove("on");$("hud").classList.add("on");iniciarDecolagem(faseAtual+1)};
$("btnRep").onclick=()=>{$("faseConc").classList.remove("on");$("hud").classList.add("on");pontos=snap?snap.pontos:pontos;vidas=snap?snap.vidas:vidas;iniciarDecolagem(faseAtual)};
{const lib=load("rio3d_fase",0);if(lib>0){const b=$("continuar");b.style.display="block";b.textContent="CONTINUAR DA FASE "+(lib+1);b.onclick=()=>novoJogo(lib)}}
$("wa").onclick=()=>{const t=`Fiz ${pontos} pontos e derrubei ${secao} pontes no RIO EM CHAMAS 3D ✈️🔥 Duvido você ir mais longe: ${location.href.split("#")[0]}`;window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank")};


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
  if(BASES[k])return BASES[k];
  const bz=-FASE_INI[k]*PONTE_CADA, zb=bz-240, lado=k%2?1:-1;
  let off=0;for(let z=zb-170;z<=zb+170;z+=10)off=Math.max(off,lado*(cx(z)-cx(zb))+hw(z));
  const bx=cx(zb)+lado*(off+58);
  let hb=-99,hmin=99;for(let x=bx-42;x<=bx+42;x+=6)for(let z=zb-165;z<=zb+165;z+=8){const h=altura(x,z);hb=Math.max(hb,h);hmin=Math.min(hmin,h)}
  hb=Math.max(hb+1.2,6);
  return(BASES[k]={k,bz,zb,bx,lado,hb,hmin,obj:null});
}
function naBase(x,z){for(const k in BASES){const B=BASES[k];if(Math.abs(x-B.bx)<48&&Math.abs(z-B.zb)<175)return true}return false}
const matConc=new THREE.MeshStandardMaterial({color:0x9a968a,roughness:0.95});
const matPedraMesa=new THREE.MeshStandardMaterial({color:0x7a6e60,roughness:1});
const matGramaMesa=new THREE.MeshStandardMaterial({color:0x5e8a3e,roughness:1});
function texPista(){const c=document.createElement("canvas");c.width=128;c.height=1024;const g=c.getContext("2d");
  g.fillStyle="#3a3c40";g.fillRect(0,0,128,1024);for(let i=0;i<3000;i++){const v=50+Math.random()*30|0;g.fillStyle=`rgb(${v},${v},${v+3})`;g.fillRect(Math.random()*128,Math.random()*1024,1.5,1.5)}
  g.fillStyle="#f2f2f2";g.fillRect(4,0,4,1024);g.fillRect(120,0,4,1024);
  for(let y=110;y<910;y+=60)g.fillRect(62,y,4,32);
  for(const y0 of[12,960])for(let i=0;i<8;i++)g.fillRect(14+i*13,y0,7,52);
  g.font="bold 34px sans-serif";g.textAlign="center";g.save();g.translate(64,95);g.fillText("09",0,0);g.restore();g.save();g.translate(64,935);g.rotate(Math.PI);g.fillText("27",0,0);g.restore();
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;t.encoding=THREE.sRGBEncoding;return t}
let _texPista=null;
function construirBase(B){
  const g=new THREE.Group();const H=B.hb-(B.hmin-4);
  const mesa=new THREE.Mesh(new THREE.BoxGeometry(92,H,350),[matPedraMesa,matPedraMesa,matGramaMesa,matPedraMesa,matPedraMesa,matPedraMesa]);
  mesa.position.set(B.bx,B.hb-H/2,B.zb);mesa.receiveShadow=true;g.add(mesa);
  if(!_texPista)_texPista=texPista();
  const pista=new THREE.Mesh(new THREE.PlaneGeometry(16,280),new THREE.MeshStandardMaterial({map:_texPista,roughness:0.85}));pista.rotation.x=-Math.PI/2;pista.position.set(B.bx,B.hb+0.04,B.zb);pista.receiveShadow=true;g.add(pista);
  const hx=B.bx+B.lado*26,hz=B.zb-45;
  const patio=new THREE.Mesh(new THREE.PlaneGeometry(34,46),matConc);patio.rotation.x=-Math.PI/2;patio.position.set(B.bx+B.lado*17,B.hb+0.03,hz);patio.receiveShadow=true;g.add(patio);
  // hangar em arco
  const hang=new THREE.Mesh(new THREE.CylinderGeometry(9,9,22,20,1,false,0,Math.PI),new THREE.MeshStandardMaterial({color:0x8d969e,metalness:0.5,roughness:0.45,side:THREE.DoubleSide}));
  hang.rotation.z=Math.PI/2;hang.rotation.y=Math.PI/2;hang.position.set(hx+B.lado*4,B.hb,hz);hang.castShadow=true;g.add(hang);
  const fundo=new THREE.Mesh(new THREE.CircleGeometry(9,20,0,Math.PI),new THREE.MeshStandardMaterial({color:0x6e767e,side:THREE.DoubleSide}));fundo.position.set(hx+B.lado*15,B.hb,hz);fundo.rotation.y=Math.PI/2;g.add(fundo);
  const porta=new THREE.Mesh(new THREE.CircleGeometry(8.6,20,0,Math.PI),new THREE.MeshStandardMaterial({color:0x1a1d20,side:THREE.DoubleSide}));porta.position.set(hx-B.lado*6.9,B.hb+0.01,hz);porta.rotation.y=Math.PI/2;g.add(porta);
  const faixa=new THREE.Mesh(new THREE.PlaneGeometry(22,1.2),new THREE.MeshBasicMaterial({color:0xffc53d,side:THREE.DoubleSide}));faixa.position.set(hx-B.lado*6.95,B.hb+9.4,hz);faixa.rotation.y=Math.PI/2;g.add(faixa);
  // torre de controle
  const tz=B.zb+40,tx=B.bx+B.lado*24;
  const torre=new THREE.Mesh(new THREE.BoxGeometry(4,14,4),matConc);torre.position.set(tx,B.hb+7,tz);torre.castShadow=true;g.add(torre);
  const cab=new THREE.Mesh(new THREE.CylinderGeometry(4,3.4,3,8),new THREE.MeshStandardMaterial({color:0x1d3340,metalness:0.8,roughness:0.1}));cab.position.set(tx,B.hb+15.5,tz);g.add(cab);
  const teto=new THREE.Mesh(new THREE.CylinderGeometry(4.4,4.4,0.5,8),matConc);teto.position.set(tx,B.hb+17.2,tz);g.add(teto);
  const ant=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.08,4),matEscuro);ant.position.set(tx,B.hb+19.5,tz);g.add(ant);
  // biruta
  const bir=new THREE.Mesh(new THREE.ConeGeometry(0.7,3,10,1,true),new THREE.MeshStandardMaterial({color:0xff7a1a,side:THREE.DoubleSide}));bir.rotation.z=Math.PI/2;bir.position.set(B.bx-B.lado*14,B.hb+6,B.zb+120);g.add(bir);
  const mastro=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.1,6),matEscuro);mastro.position.set(B.bx-B.lado*14-1.5,B.hb+3,B.zb+120);g.add(mastro);
  // luzes da pista
  const geoL=new THREE.SphereGeometry(0.3,6,4),matL=new THREE.MeshBasicMaterial({color:0xfff2b0});
  for(let z=-135;z<=135;z+=15)for(const sx of[-1,1]){const l=new THREE.Mesh(geoL,matL);l.position.set(B.bx+sx*9,B.hb+0.3,B.zb+z);g.add(l)}
  // caminhões e tambores
  for(let i=0;i<5;i++){const tb=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,1.3,10),new THREE.MeshStandardMaterial({color:[0xc0392b,0x2e7d32,0x1565c0][i%3],roughness:0.6}));tb.position.set(hx-B.lado*2+i*1.4*B.lado,B.hb+0.65,hz+16);g.add(tb)}
  const cam=new THREE.Group();const cb=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.8,5),new THREE.MeshStandardMaterial({color:0x4f6a3a}));cb.position.y=1.4;cam.add(cb);
  const cc=new THREE.Mesh(new THREE.BoxGeometry(2.4,1.4,1.8),new THREE.MeshStandardMaterial({color:0x5d7a44}));cc.position.set(0,1.2,-3.2);cam.add(cc);
  for(const wx of[-1.2,1.2])for(const wz of[-3,1.5]){const w=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,0.4,10),matEscuro);w.rotation.z=Math.PI/2;w.position.set(wx,0.5,wz);cam.add(w)}
  cam.position.set(B.bx+B.lado*30,B.hb,B.zb+12);g.add(cam);
  g.traverse(o=>{if(o.isMesh&&o!==mesa&&o!==pista&&o!==patio)o.castShadow=true});
  B.hx=hx;B.hz=hz;
  scene.add(g);B.obj=g;
}
function atualizarBases(){
  const k=faseDe(pz);for(const kk of[k,k+1]){if(kk>FASES.length)continue;const B=baseDaFase(kk);if(!B.obj&&Math.abs(B.zb-pz)<900)construirBase(B)}
  for(const kk in BASES){const B=BASES[kk];if(B.obj&&B.zb>pz+600){scene.remove(B.obj);B.obj=null}}
}

/* ================= CENAS AUTOMÁTICAS (pouso e decolagem) ================= */
let cena=null;
const trem=new THREE.Group();{const m=matEscuro;for(const [x,z] of[[0,-3.2],[-1.6,0.8],[1.6,0.8]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.07,1.1,6),m);p.position.set(x,-0.75,z);trem.add(p);const r=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.32,0.22,12),new THREE.MeshStandardMaterial({color:0x111111,roughness:0.9}));r.rotation.z=Math.PI/2;r.position.set(x,-1.3,z);trem.add(r)}}
trem.visible=false;jato.add(trem);
function montarCena(pontos,toque,dur,tipo,fim){
  const curva=new THREE.CatmullRomCurve3(pontos,false,"centripetal",0.5);
  const L=curva.getLength();let sToque=L;
  if(toque){let best=1e9;for(let i=0;i<=400;i++){const p=curva.getPointAt(i/400);const d=p.distanceTo(toque);if(d<best){best=d;sToque=L*i/400}}}
  cena={tipo,curva,L,s:0,v:tipo==="pouso"?vel:2,sToque,fim,t:0,rolar:0,dirAnt:null,parado:false};
}
function iniciarPouso(){
  estado="cena";const k=faseAtual+1;const B=baseDaFase(k);atualizarBases();if(!B.obj)construirBase(B);
  projs.forEach(p=>scene.remove(p.obj));projs=[];
  ents=ents.filter(e=>{if(e.t!=="ponte"){scene.remove(e.obj);return false}return true});
  const L=B.lado,hb=B.hb,y=ALT;
  const P=[new THREE.Vector3(px,y,pz),new THREE.Vector3(px+L*6,y+5,pz-45),new THREE.Vector3((px+B.bx)/2,hb+34,pz-120),
    new THREE.Vector3(B.bx-L*4,hb+26,B.zb+215),new THREE.Vector3(B.bx,hb+12,B.zb+160),new THREE.Vector3(B.bx,hb+1.5,B.zb+100),
    new THREE.Vector3(B.bx,hb+1.5,B.zb+10),new THREE.Vector3(B.bx,hb+1.5,B.hz+12),new THREE.Vector3(B.bx+L*8,hb+1.5,B.hz+2),new THREE.Vector3(B.bx+L*13,hb+1.5,B.hz)];
  montarCena(P,P[5],0,"pouso",()=>faseConcluida(k));
  aviso("FASE "+k+" CONCLUÍDA! PILOTO AUTOMÁTICO",2.5);invul=0;
}
function iniciarDecolagem(k){ // decola da base no início da fase k (índice 0..)
  const B=baseDaFase(k);
  ents.forEach(e=>scene.remove(e.obj));ents=[];projs.forEach(p=>scene.remove(p.obj));projs=[];balas.forEach(b=>scene.remove(b.obj));balas=[];
  const z0=-FASE_INI[k]*PONTE_CADA-40;   // onde a fase começa no rio
  pz=z0+130;ofs=0;alvoX=0;proxSpawn=z0-90;proxPonte=-(FASE_INI[k]+1)*PONTE_CADA;
  blocos.forEach((b,i)=>montarBloco(b,pz-i*BLOCO+BLOCO*0.5+110));
  if(B.obj){scene.remove(B.obj);B.obj=null}construirBase(B);
  estado="cena";const L=B.lado,hb=B.hb;
  const zr=z0;const P=[new THREE.Vector3(B.bx+L*13,hb+1.5,B.hz),new THREE.Vector3(B.bx+L*5,hb+1.5,B.hz-3),new THREE.Vector3(B.bx,hb+1.5,B.hz-14),
    new THREE.Vector3(B.bx,hb+1.5,B.zb-40),new THREE.Vector3(B.bx,hb+1.5,B.zb+40),new THREE.Vector3(B.bx,hb+9,B.zb+120),
    new THREE.Vector3(B.bx-L*10,hb+28,B.zb+200),new THREE.Vector3((B.bx+cx(zr+150))/2,hb+40,zr+215),new THREE.Vector3(cx(zr+120),26,zr+150),
    new THREE.Vector3(cx(zr+60),12,zr+70),new THREE.Vector3(cx(zr),ALT,zr)];
  montarCena(P,null,0,"decolagem",()=>{estado="pronto";pz=zr;px=cx(pz);$("iniciarFase").classList.add("on");$("faseTxt").textContent="FASE "+(k+1)+" · "+REGIOES[k%REGIOES.length].nome});
  faseAtual=k;
}
let faseAtual=0,snap=null;
function passoCena(dt){
  const c=cena;if(!c)return;c.t+=dt;
  if(c.tipo==="pouso"){if(c.s<c.sToque-25)c.v=lerp(c.v,46,dt);else if(c.s<c.sToque)c.v=lerp(c.v,32,dt*1.5);else c.v=Math.max(c.s>c.L-28?5:20,c.v-14*dt)}
  else{if(c.s<c.L*0.06)c.v=Math.min(12,c.v+8*dt);else if(c.s<c.L*0.5)c.v=Math.min(60,c.v+16*dt);else c.v=lerp(c.v,46,dt)}
  c.s=Math.min(c.L,c.s+c.v*dt);const u=c.s/c.L;
  const p=c.curva.getPointAt(u),tg=c.curva.getTangentAt(u);
  jato.position.copy(p);jato.lookAt(p.clone().sub(tg));
  const dir=Math.atan2(tg.x,tg.z);if(c.dirAnt!==null){let dd=dir-c.dirAnt;dd=Math.atan2(Math.sin(dd),Math.cos(dd));c.rolar=lerp(c.rolar,clamp(dd/Math.max(dt,1e-3)*0.5,-0.9,0.9),1-Math.exp(-4*dt))}c.dirAnt=dir;
  const noChao=p.y<(c.tipo==="pouso"?BASES[faseDe(pz)+1].hb:0)+2.2;
  jato.rotateZ(noChao?0:c.rolar);
  trem.visible=c.tipo==="pouso"?c.s>c.sToque-160:c.s<c.L*0.62;
  jato.userData.chama.scale.set(1,0.5+c.v*0.02,1);
  px=p.x;
  // câmera de cinema
  const atras=tg.clone().setY(0).normalize();
  const alvoCam=p.clone().addScaledVector(atras,-17).add(new THREE.Vector3(0,6.5,0));
  if(c.tipo==="pouso"&&c.s>c.L-40){const a=c.t*0.25;alvoCam.set(p.x+Math.sin(a)*18,p.y+6,p.z+Math.cos(a)*18)}
  camPos.lerp(alvoCam,1-Math.exp(-3*dt));camera.position.copy(camPos);camera.lookAt(p.x,p.y+1,p.z);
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
  $("faseConc").classList.add("on");$("hud").classList.remove("on");
}

/* ================= CABINE ================= */
let cabine=false;
const cabEl=$("cabine"),camBtn=$("camBtn"),slotMapa=$("slotMapa"),casaMapa=$("mapa").parentNode;
function trocarCamera(){cabine=!cabine;document.body.classList.toggle("modoCabine",cabine);camBtn.textContent=cabine?"🎥 VER DE FORA":"🛩️ CABINE";
  if(cabine)slotMapa.appendChild($("mapa"));else casaMapa.appendChild($("mapa"));
  camera.near=cabine?0.1:0.5;camera.updateProjectionMatrix();som.bip(800,1200,0.06,0.04)}
camBtn.addEventListener("pointerdown",e=>{e.stopPropagation();e.preventDefault();trocarCamera()});
addEventListener("keydown",e=>{if(e.code==="KeyC")trocarCamera()});
function ponteiro(id,frac){const el=$(id);if(el)el.setAttribute("transform",`rotate(${-120+clamp(frac,0,1)*240} 50 50)`)}
function atualizarPainel(){
  ponteiro("pVel",vel/90);ponteiro("pComb",comb/100);ponteiro("pAlt",(ALT+Math.sin(tempo*2.1)*0.15)/12);
  $("tVel").textContent=Math.round(vel*9);$("tComb").textContent=Math.round(comb)+"%";$("tAlt").textContent=Math.round((ALT+Math.sin(tempo*2.1)*0.15)*30)+" m";
  $("horizonte").setAttribute("transform",`rotate(${rolagem*57.3*0.85} 200 300)`);
  const rumoGraus=((Math.round(-Math.atan2(cx(pz-6)-cx(pz),6)*57.3)+360)%360);$("rumoTxt").textContent=String(rumoGraus).padStart(3,"0")+"°";
  $("luzComb").classList.toggle("on",comb<25&&Math.floor(tempo*3)%2===0);$("luzEscudo").classList.toggle("on",invul>0);
}

/* ================= LOOP ================= */
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);canvas.style.width=w+"px";canvas.style.height=h+"px";camera.aspect=w/h;camera.fov=w<h?68:55;camera.updateProjectionMatrix()}
addEventListener("resize",resize);resize();

const camPos=new THREE.Vector3(),camAlvo=new THREE.Vector3(),olhar=new THREE.Vector3();
let ultimo=performance.now(),tempo=0,rolagem=0,camIni=false;
for(let k=0;k<=FASES.length;k++)baseDaFase(k);
resetMundo();
camera.position.set(cx(0),16,28);

function passo(dt){
  tempo+=dt;
  const ativo=estado==="jogando";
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
  if(ativo){const curva=Math.sign(j)*Math.pow(Math.abs(j),1.3);if(j!==0)alvoX+=curva*34*dt;else alvoX=lerp(alvoX,ofs,1-Math.exp(-10*dt))}
  const lim=Math.max(2,hw(pz)-2.6);
  alvoX=clamp(alvoX,-lim,lim);
  const ofsAntes=ofs;
  ofs+=clamp((alvoX-ofs)*(1-Math.exp(-12*dt)),-36*dt,36*dt);ofs=clamp(ofs,-lim,lim);
  px=cx(pz)+ofs;
  const vx=(ofs-ofsAntes)/Math.max(dt,1e-4);
  rumo=Math.atan2(cx(pz-6)-cx(pz),6); // direção do rio
  rolagem=lerp(rolagem,clamp(-vx*0.02-rumo*0.8,-0.55,0.55),1-Math.exp(-5*dt));
  jato.position.set(px,ALT+Math.sin(tempo*2.1)*0.15,pz);
  jato.rotation.set(0.04+Math.sin(tempo*1.7)*0.02,-rumo,rolagem);
  jato.userData.chama.scale.set(1,0.8+Math.random()*0.4+vel*0.006,1);
  if(invul>0){invul-=dt}
  if(estado==="jogando"||estado==="pronto")jato.visible=true;
  }
  if(estado==="fimFase"){const B=BASES[faseAtual+1];if(B){const a=tempo*0.25,p=jato.position;camera.position.set(p.x+Math.sin(a)*20,p.y+7,p.z+Math.cos(a)*20);camera.lookAt(p.x,p.y+1,p.z)}}
  escudo.visible=invul>0&&estado==="jogando";if(escudo.visible){escudo.position.copy(jato.position);escudo.material.uniforms.a.value=Math.min(1,invul)*0.9;escudo.rotation.y+=dt}

  if(ativo){
    // velocidade e combustível
    {const d=difDe(pz);vel=lerp(vel,Math.min(78,36+d*4.2),dt*0.4);comb-=(3.4+d*0.38)*dt;}
    // colisão com margens
    const d=distMargem(px,pz);
    {const I=ILHA(secDe(pz-200));if(I&&!I.avisada&&pz-I.zc>0&&pz-I.zc<I.L+230){I.avisada=true;aviso("ILHA À FRENTE! ESCOLHA UM LADO",2.6)}}
    if(d>0.3)bater();
    if(secDe(pz+20)>=FASE_INI[faseAtual+1]&&estado==="jogando"){iniciarPouso();return}
    // tiros
    tiroT-=dt;if(tiroT<=0){tiroT=0.11;
      for(const s of[-1,1]){const m=new THREE.Mesh(geoBala,matBala);const bo=ofs+s*1.1;m.position.set(cx(pz-3)+bo,ALT-0.15,pz-3);scene.add(m);balas.push({obj:m,vida:1.1,ofs:bo})}
      som.bip(1500,500,0.045,0.018)}
    if(comb<=0){comb=0;bater()}
  }
  // geração de entidades e pontes
  while(proxSpawn>pz-560&&secDe(proxSpawn)<FASE_INI[faseAtual+1]){const z=proxSpawn;proxSpawn-=(62+Math.random()*58-Math.min(40,difDe(z)*4.5))*(ilha(z)>4?0.65:1);
    const pertoPonte=Math.abs(z-proxPonte)<70;if(!pertoPonte&&z<-120&&estado!=="menu")spawnEm(z)}
  while(proxPonte>pz-600&&secDe(proxPonte+5)<FASE_INI[faseAtual+1]){const z=proxPonte;proxPonte-=PONTE_CADA;const p={t:"ponte",obj:criarPonte(z),x:cx(z),y:7,z,r:0,vivo:true};scene.add(p.obj);ents.push(p)}
  // blocos de terreno
  blocos.forEach(b=>{if(b.z0-BLOCO*0.5>pz+90){const minZ=Math.min(...blocos.map(q=>q.z0));montarBloco(b,minZ-BLOCO)}});
  // entidades
  abastecendo=false;
  for(const e of ents){
    if(!e.vivo)continue;
    const perto=e.z>pz-200;
    if(e.t==="barco"&&e.vx&&perto){e.x+=e.vx*dt;const [A,B]=limCanal(e.x,e.z,3.5);if(e.x<A||e.x>B){e.vx*=-1;e.x=clamp(e.x,A,B);e.obj.rotation.y=e.vx>0?-Math.PI/2:Math.PI/2}
      e.obj.position.y=Math.sin(tempo*2+e.z)*0.12;e.obj.rotation.z=Math.sin(tempo*1.6+e.z)*0.04}
    if(e.t==="barco"){e.obj.userData.radar.rotation.y+=dt*3;e.obj.userData.esteira.visible=!!e.vx;if(!e.vx){e.obj.position.y=Math.sin(tempo*1.5+e.z)*0.1;e.obj.rotation.x=Math.sin(tempo*1.2+e.z)*0.03}}
    if(e.t==="heli"){e.obj.userData.rotor.rotation.y+=dt*28;e.obj.userData.rotT.rotation.x+=dt*40;e.obj.userData.luz.visible=Math.floor(tempo*2+e.z)%2===0;
      if(e.vx&&perto){e.x+=e.vx*dt;const [A,B]=limCanal(e.x,e.z,3);if(e.x<A||e.x>B){e.vx*=-1;e.x=clamp(e.x,A,B)}}
      e.obj.rotation.y=e.vx?(e.vx>0?-Math.PI/2:Math.PI/2):0;e.obj.rotation.z=e.vx?Math.sign(e.vx)*-0.15:0;e.obj.position.y=ALT+Math.sin(tempo*2.4+e.z)*0.3}
    if(e.t==="jato"&&e.z>pz-200){e.x+=e.vx*dt}
    if(e.obj.userData.marca){const d=pz-e.z;const m=e.obj.userData.marca;m.visible=d>35&&d<520;const k=clamp(d/120,0.6,2.4);m.scale.set(2.6*k,2.6*k,1)}
    if((e.t==="canhao"||e.armado)&&ativo){const d=pz-e.z;
      if(e.t==="canhao"){const tr=e.obj.userData.torre;const dx=px-e.x,dz=pz-e.z;tr.rotation.y=Math.atan2(-dx,-dz)+Math.PI;}
      if(d>28&&d<175){e.cd-=dt;if(e.cd<=0){const o=e.obj.position.clone();o.y+=e.t==="canhao"?2.8:-0.5;disparar(o);e.cd=e.t==="canhao"?Math.max(1.1,2.8-difDe(e.z)*0.18):Math.max(1.6,3.4-difDe(e.z)*0.15);
        if(e.t==="canhao"){e.obj.userData.boca.visible=true;setTimeout(()=>{e.obj.userData.boca.visible=false},90)}}}}
    e.obj.position.x=e.x;
    // colisão com o jogador
    if(ativo){
      const dz=Math.abs(e.z-pz);
      if(e.t==="ponte"){if(dz<4)bater()}
      else if(e.t==="comb"){if(dz<11&&Math.abs(e.x-px)<7.5){comb=Math.min(100,comb+75*dt);abastecendo=true;e.obj.userData.farol.material.color.setHex(0xffffff)}}
      else if(e.t!=="canhao"&&dz<3&&Math.abs(e.x-px)<e.r+0.6){e.vivo=false;scene.remove(e.obj);if(invul<=0)explosao(e.obj.position.clone(),false);bater()}
    }
  }
  for(const e of ents)if(e.t==="comb"&&e.obj.userData.farol){const perto=clamp((pz-e.z-12)/45,0,1);const p=(0.18+0.1*Math.sin(tempo*6))*perto;e.obj.userData.farol.material.opacity=p;e.obj.userData.farol.visible=perto>0.01;e.obj.userData.anel.scale.setScalar(1+0.12*Math.sin(tempo*6))}
  $("abast").style.opacity=abastecendo?1:0;
  if(abastecendo&&Math.random()<0.2)som.bip(500,950,0.06,0.03,"triangle");
  // projéteis inimigos
  for(const p of projs){p.obj.position.addScaledVector(p.v,dt);p.vida-=dt;
    if(p.obj.position.y<-0.3){p.vida=0;emitir(fumaca,p.obj.position,6,6,0.6,1.6,0xdfe8ee,0x9fb0bb,3)}
    if(estado==="jogando"&&p.vida>0&&p.obj.position.distanceTo(jato.position)<2.2){p.vida=0;bater()}
    for(const b of balas){if(p.vida>0&&b.vida>0&&b.obj.position.distanceTo(p.obj.position)<2.4){p.vida=0;b.vida=0;pontuar(10);emitir(fogo,p.obj.position,14,10,0.3,1.4,0xffffcc,0xff8a2a,0)}}
    if(p.vida<=0)scene.remove(p.obj)}
  projs=projs.filter(p=>p.vida>0);
  // balas
  for(const b of balas){b.obj.position.z-=150*dt;b.vida-=dt;{const z=b.obj.position.z;b.obj.position.x=cx(z)+b.ofs;b.obj.rotation.y=-Math.atan2(cx(z-4)-cx(z),4)}
    const bx=b.obj.position.x,bz=b.obj.position.z;
    if(distMargem(bx,bz)>0.5&&b.vida>0){b.vida=0;emitir(fumaca,b.obj.position,3,4,0.5,1.5,0x7a6a55,0x3a3a3a,2)}
    for(const e of ents){if(!e.vivo||b.vida<=0||e.t==="comb")continue;
      const dz=Math.abs(e.z-bz),hit=e.t==="ponte"?dz<4:(dz<4&&Math.abs(e.x-bx)<e.r+1.2);
      if(hit){b.vida=0;e.vivo=false;
        const val={ponte:500,comb:80,barco:30,heli:60,jato:100,canhao:150}[e.t];pontuar(val);
        const p=new THREE.Vector3(e.x,e.t==="ponte"?7:e.y+1.5,e.z);
        if(e.t==="ponte"){for(let k=-2;k<=2;k++)explosao(p.clone().add(new THREE.Vector3(k*hw(e.z)*0.45,0,0)),true);
          secao=secDe(e.z-5);const kf=faseDe(e.z+5);const resta=FASE_INI[kf+1]-secao;if(resta<=0){setTimeout(()=>{if(estado==="jogando")iniciarPouso()},700);aviso("ÚLTIMA PONTE! 🎉",1.5)}else aviso("PONTE DERRUBADA! FALTAM "+resta,2.2);if(navigator.vibrate)navigator.vibrate(60)}
        else explosao(p,e.t!=="barco");
        scene.remove(e.obj)}}
    if(b.vida<=0)scene.remove(b.obj)}
  balas=balas.filter(b=>b.vida>0);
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
  {const R=PAL[regiaoDe(pz)],k=1-Math.exp(-0.8*dt);const u=ceu.material.uniforms;u.top.value.lerp(R.top,k);u.hor.value.lerp(R.hor,k);
   scene.fog.color.copy(u.hor.value);aguaU.ceuTop.value.copy(u.top.value);aguaU.ceuHor.value.copy(u.hor.value);sol.color.lerp(R.sol,k);sol.intensity=lerp(sol.intensity,R.solI,k);
   {const kf=estado==="menu"?0:faseAtual;const pf=Math.min(FASES[kf],Math.max(1,secDe(pz)-FASE_INI[kf]+1));$("regiao").textContent="Fase "+(kf+1)+"/10 · "+REGIOES[kf%REGIOES.length].nome+" · Ponte "+pf+"/"+FASES[kf]}}
  nuvens.forEach(n=>{let z=n.userData.oz+((pz*0.15)%700);n.position.set(px+n.userData.ox,n.userData.y,pz+((n.userData.oz-pz*0.85)%700+700)%700-650)});
  // câmera
  if(auto){}
  else if(cabine&&estado!=="menu"){
    const cz=pz-1.2;camera.position.set(px,ALT+0.95,cz);
    if(tremor>0){camera.position.x+=(Math.random()-0.5)*tremor*0.6;camera.position.y+=(Math.random()-0.5)*tremor*0.6;tremor=Math.max(0,tremor-dt*2.2)}
    olhar.set(cx(pz-55)+ofs,ALT-1.2,pz-55);camera.lookAt(olhar);camera.rotation.z+=rolagem*0.85;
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
  if(cabine&&estado!=="menu"&&!auto){jato.visible=false;escudo.visible=false;atualizarPainel()}
  // som
  som.ajustarMotor(vel,estado==="jogando");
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
function quadro(t){
  const dt=Math.min(0.05,(t-ultimo)/1000);ultimo=t;
  try{passo(dt)}catch(err){console.error(err)}
  ceu.position.copy(camera.position);
  renderer.render(scene,camera);requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
window.__jogo={bot(){joy=0;const f=ents.find(e=>e.t!=='ponte'&&e.t!=='comb'&&e.z<pz&&e.z>pz-60&&Math.abs(e.x-px)<6);alvoX=f?(f.x>px?-10:10):0},get vidas(){return vidas},get comb(){return comb},get estado(){return estado},novoJogo,get pontos(){return pontos},get pz(){return pz}};
})();
