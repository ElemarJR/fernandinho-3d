// Distâncias da superfície da R46, em metros, na vertical de cada olho.
// Uma coluna por centímetro, do canto interno para fora.
import { alisar } from './deforma.mjs';
import { S, mix, limita } from './base.mjs';
const bell = (x, r) => Math.exp(-((x/r)**2));
function linha(a, u) {
  const p=limita(u,0,a.length-1.001), i=Math.floor(p);
  return mix(a[i],a[i+1],p-i)*.001;
}
const borda=[1419,1418,1417,1415,1415,1419,1422,1426,1434];
const superior=[1429,1439,1446,1452,1456,1455,1453,1446,1434];
const infRep=[1415,1413,1410,1408,1408,1411,1415,1420,1427];
const supRep=[1431,1441,1448,1455,1458,1458,1456,1450,1440];
const labio=[1240,1241,1245,1250,1254,1257,1261,1262,1267,1272,1278,1285,1292,1298];
const inferior=[1212,1213,1214,1215,1218,1223,1228,1233,1241,1248,1259,1269,1281,1292];
const baixo=[1208,1209,1211,1212,1214,1217,1220,1222,1227,1232,1237];
const alto=[1227,1227,1227,1229,1231,1233,1232,1231,1233,1236,1237];
export function forma(P,estado,cilios=false) {
 const neutra=estado==='neutro';
 for(let i=0;i<P.length;i+=3){
  const x=P[i], a=Math.abs(x), y=P[i+1], z=P[i+2];
  if(z<.05)continue;
  if(a>.038 && a<.19 && y>1.36 && y<1.52 && !['piscar','choque','susto'].includes(estado)){
   const t=(a-.075)*100, inf=linha(neutra?infRep:borda,t),sup=linha(neutra?supRep:superior,t);
   const u=limita((a-.111)/.049,-1,1), arco=Math.sqrt(1-u*u);
   const base=1.431+u*(neutra?.002:.007);
   const alvoInf=base-(neutra?.021:.018)*arco;
   const alvoSup=base+(neutra?.034:.022)*arco+.008*u*arco;
   const k=S(.054,.078,a)*S(.17,.148,a)*S(.135,.18,z);
   const w=cilios?1:S(inf+.0005,sup-.0005,y);
   const dy=mix(alvoInf-inf,alvoSup-sup,w);
   P[i+1]+=dy*k*S(.044,.006,Math.abs(y-mix(inf,sup,w)));
   P[i+2]+=k*(.0035*bell(y-inf+.009,.008)-.002*bell(y-inf+.019,.005));
  }
  if(cilios) continue;
  // Arredondar o queixo e unir a transição com a mandíbula.
  const maxilar=S(1.316,1.17,y)*S(1.055,1.115,y)*S(.065,.19,a);
  P[i]*=1-.066*maxilar;
  P[i+1]-=.009*bell(a-.095,.039)*bell(y-1.11,.033);
  P[i+2]+=.009*bell(a-.111,.033)*bell(y-1.135,.065);
  // Base do nariz e asas.
  const nariz=S(.261,.318,z)*S(1.276,1.298,y)*S(1.397,1.343,y);
  P[i]+=Math.sign(x)*.004*bell(a-.033,.023)*nariz;
  P[i+1]+=.0005*nariz*bell(a,.024);
  P[i+2]+=nariz*(.008*bell(a-.05,.021)*bell(y-1.335,.024)-.004*bell(a,.028));
  if(neutra){
    const zona=S(.163,.245,z)*S(.183,.088,a)*S(1.16,1.212,y)*S(1.38,1.302,y);
    P[i+1]+=zona*(.012-.003*bell(a,.052));
    P[i+2]+=zona*(.009*bell(a-.1,.057)*bell(y-1.26,.053)-.006*bell(a,.06));
    P[i+2]-=.01*bell(a-.126,.052)*bell(y-1.331,.048);
  } else if(estado==='frente'||estado==='desafio'||estado==='piscar'||estado==='perfil') {
    // O lábio superior cobre os incisivos em arco e a borda inferior sobe um pouco.
    const b=linha(labio,a*100), q=linha(inferior,a*100);
    const peso=S(.14,.119,a)*S(.158,.193,z);
    const assimetria=.005*(x/.13)**3*(estado==='desafio'?1.7:1);
    P[i+1]+=peso*((1.252+2.48*a*a-b)*bell(y-b,.016)+.003*bell(y-q,.012)+assimetria*bell(y-b,.029));
    P[i+2]+=.004*bell(y-b,.01)*peso-.008*bell(a-.143,.012)*bell(y-1.298,.012)*S(.145,.183,z);
  }
  if(neutra && a<.16 && y<1.32 && z>.158){
   const lo=linha(baixo,a*100),hi=linha(alto,a*100);
   const centro=1.227+.65*a*a, k=S(.122,.09,a)*S(.168,.224,z);
   const w=S(lo+.0004,hi-.0004,y), d=y-mix(lo,hi,w);
   P[i+1]+=k*(centro-mix(lo,hi,w)+.0015*(1-2*w))*S(.045,.003,Math.abs(d));
   P[i+2]+=k*(.004*bell(d,.012)-.002*bell(d,.003));
  }
 }
}
export function expressar(cab,DX,cilios,I) {
 for(const [P,ds,flag] of [[cab,DX.cabeca,false],[cilios,DX.cilios,true]]){
  const base=P.slice();
  function suavizar(V,estado) {
   if(flag) return;
   alisar(V,I,i=>{
    const a=Math.abs(V[i*3]),y=V[i*3+1],z=V[i*3+2];
    if(z<.14)return 0;
    const palma=bell(a-.108,.065)*bell(y-1.436,.048);
    const nariz=bell(a-.035,.05)*bell(y-1.317,.035);
    const boca=bell(a,.122)*bell(y-1.232,.043);
    return Math.max(.8*palma,.82*nariz,(estado==='neutro'?.78:.32)*boca);
   },5,-.06);
  }
  forma(P,'frente',flag);suavizar(P,'frente');
  for(const [nome,D] of Object.entries(ds)){
   const Q=base.map((x,i)=>x+D[i]);
   if(nome==='neutro'&&!flag) {
    for(let i=0;i<Q.length;i+=3){
     const k=S(1.265,1.30,base[i+1])*S(1.40,1.355,base[i+1])*S(.105,.061,Math.abs(base[i]));
     for(let j=i;j<i+3;j++)Q[j]=mix(Q[j],base[j],k);
    }
   }
   forma(Q,nome,flag);suavizar(Q,nome);
   for(let i=0;i<D.length;i++)D[i]=Q[i]-P[i];
  }
 }
}
export function pele(c,p){
 const [x,y,z]=p,a=Math.abs(x);
 if(z<.11)return c;
 const u=(a-.111)/.054;
 const arco=Math.sqrt(Math.max(0,1-u*u));
 const d=y-1.431-.007*u+.018*arco;
 const olho=bell(u,.99)*S(.15,.192,z);
 const raiz=bell(a-.029,.007)*bell(y-1.467,.022);
 const entre=bell(a,.028)*bell(y-1.438,.004);
 const oclusao=bell(y-1.439-.32*a,.014)*bell(a-.075,.077);
 const janela=S(1.36,1.403,y)*S(1.45,1.43,y)*olho;
 const sombra= .31*raiz+.065*entre+.34*oclusao+olho*(.17*bell(d+.017,.0035)-.074*bell(d+.008,.006)+.12*bell(d,.004));
 const ponta=bell(a-.052,.022)*bell(y-1.325,.012);
 const asa=bell(a-.062,.011)*bell(y-1.343,.017);
 const sulco=bell(a-.139,.016)*bell(y-1.298,.015);
 const bordaLabio=1.252+2.48*a*a;
 const lab=linha(inferior,a*100)+.003;
 const peso=S(.144,.122,a)*S(.161,.219,z);
 const dente=peso*(.48*bell(y-bordaLabio,.005)+.24*bell(y-lab,.004));
 const labioInf=peso*bell(y-lab+.01,.009);
 const tom=[240,168,141];
 const maça=bell(a-.131,.052)*bell(y-1.326,.046);
 return c.map((v,j)=>{
  const cor=mix(v,tom[j],.63*maça+.24*bell(a,.05)*bell(y-1.276,.032));
  const grad=.29*bell(a-.041,.019)*bell(y-1.315,.01)+.14*ponta+.12*asa+.24*sulco+.09*peso*bell(y-lab+.029,.01);
  const valor=mix(cor,[228,126,108][j],.49*labioInf);
  const luz= .12*bell(y-1.289,.015)*bell(a,.05) + .21*bell(y-1.60-.95*(a-.085)**2,.026)*bell(a-.056,.134) + .10*bell(y-1.075,.05);
  return (1-luz)*mix(valor,[245,170,138][j],janela*.45)*(1-(sombra+grad+dente)*[.78,1.13,1.2][j])*[.989,.992,1.00][j];
 });

}
