// Correções no espaço comum das peças, antes da compressão. A posição final
// de cada expressão é calculada separadamente para preservar a articulação.
import { alisar } from "./deforma.mjs";
import { S, normais } from './base.mjs';
const g=(u,w)=>Math.exp(-((u/w)**2));
export function ajustar(P,n,e){
 const neutra=e==='neutro', olho=n.startsWith('olho'), pele=n==='cabeca';
 for(let i=0;i<P.length;i+=3){
  const x=P[i],a=Math.abs(x),s=Math.sign(x),y=P[i+1],z=P[i+2];
  if(n==='cabelo'){
   P[i]*=1-.092*g(y-1.817,.042);
   P[i+1]-=.048*S(-.064,-.168,z)*S(1.34,1.21,y);
   P[i+2]-=.031*S(.14,.226,a)*S(.008,.114,z)*S(1.639,1.45,y);
   P[i+2]+=.018*g(y-1.69,.058)*S(.156,.285,z);
   P[i]+=s*.005*g(y-1.348,.053)*g(z-.036,.051);

   if(neutra){
    P[i]*=1+.054*S(1.36,1.55,y);
    P[i+1]+=.031*S(.08,.26,z)*S(1.75,1.54,y);
   }
   continue;
  }
  if(pele){
   const pontaN=g(a,.057)*g(y-1.323,.033)*S(.27,.34,z);
   P[i+2]+=.022*pontaN-.014*g(a-.049,.025)*g(y-1.307,.027)*S(.282,.336,z);
   P[i+1]+=.006*pontaN+.009*g(a-.049,.028)*g(y-1.3,.031)*S(.25,.32,z);
   P[i]+=s*.017*g(y-1.222,.088)*g(z+.061,.128)*S(.05,.166,a);
   P[i+2]+=.01*g(y-1.326,.024)*g(a-.051,.018)*S(.238,.304,z);
   P[i+2]-=.012*g(y-1.312,.053)*g(a,.039)*S(.297,.346,z);
   const perfil=S(.157,.285,z);
   // Apoio do lábio, columela e linha submandibular.
   P[i+2]+=perfil*(-.016*g(y-1.249,.014)*g(a,.081)+.01*g(y-1.281,.021)*g(a,.062)
    -.002*g(y-1.309,.023)*g(a,.036)+.016*g(y-1.357,.042)*g(a-.045,.025));
   P[i+1]+=.014*g(y-1.085,.052)*S(.078,.219,z)*(neutra?.12:1);
   P[i+2]+=.011*g(y-1.117,.05)*g(a,.067)*perfil;
   P[i+1]-=.018*g(y-1.101,.045)*g(z-.166,.055);
   const pesc=S(1.198,1.033,y)*S(.211,.12,z);
   P[i]+=x*pesc*(.083+.088*S(1.024,1.086,y)+(neutra?.22:0));
   const mandib=g(y-1.20,.14)*S(.069,.183,a);
   P[i]+=s*(neutra?.012:.004)*mandib;
   P[i+1]-=.002*g(a-.09,.048)*g(y-1.117,.055)*S(.03,.15,z);
   P[i+2]+=.014*g(a-.104,.067)*g(y-1.139,.049)*S(.05,.151,z);
  }
  if(pele){
   P[i+2]+=.008*g(y-1.236,.076)*g(a-.114,.041)*S(.096,.169,z);
   P[i+2]-=.009*S(1.16,1.025,y)*S(.216,.121,z);
   const frente=S(.156,.275,z);
   const ponta=g(y-1.318,.04)*g(a,.05)*frente;
   P[i+1]-=.011*ponta;
   P[i+2]+=.009*ponta+.009*g(a-.051,.019)*g(y-1.334,.023)*frente;
   P[i+2]+=.01*g(y-1.28,.048)*g(a,.053)*frente;
   P[i+2]-=.004*g(y-1.259,.017)*g(a,.071)*frente;
   P[i+2]+=.017*g(y-1.191,.041)*g(a,.057)*frente;
   P[i+1]+=.002*g(y-1.097,.057)*g(a,.062)*frente;
   P[i+2]+=.018*g(y-1.125,.05)*g(a,.075)*frente;
   P[i+2]+=.008*g(y-1.304,.062)*g(a-.148,.033)*S(.08,.174,z);
  }
  if(pele){
   const ponta=g(y-1.325,.051)*g(a,.061),asa=g(y-1.319,.029)*g(a-.054,.026);
   const volume=.287+.074*ponta+.035*asa-.029*(a/.086)**2;
   const w=.88*S(.246,.317,z)*S(1.275,1.301,y)*S(1.396,1.348,y)*S(.091,.059,a);
   P[i+2]+=w*(volume-P[i+2]);
   if(!neutra){
    const labio=S(.178,.291,z)*g(a,.072);
    P[i+2]-=.003*labio*g(y-1.268,.019);
    P[i+2]+=.002*labio*g(y-1.207,.014);
   }
  }
  if(e==='susto'||e==='carregar'||e==='choque'){
   const susto=e==='susto', carga=e==='carregar';
   if(pele){
    const b=S(.105,.209,z);
    const peso=g(a-.093,.043)*g(y-1.184,.072)*b;
    if(susto){
     P[i+1]+=b*(.017*g(y-1.24,.03)*g(a,.088)+.008*g(y-1.121,.034)*g(a,.074));
     P[i+1]-=.003*peso;
     P[i]+=s*.016*g(y-1.115,.069)*g(a-.067,.062)*b;
     P[i+2]+=.024*g(y-1.08,.057)*b;
     P[i+1]+=.019*g(a-.078,.024)*g(y-1.235,.021)*b;
    } else if(carga){
     P[i+1]+=.004*g(y-1.175,.072)*b;
     P[i+1]-=.015*g(a-.071,.041)*g(y-1.247,.035)*b;
     P[i+2]-=.024*g(y-1.155,.048)*b;
    } else {
     P[i+2]+=.028*g(y-1.074,.063)*b+.01*g(y-1.249,.027)*b;
     P[i+2]+=.042*g(y-1.026,.064)*b-.017*g(y-1.258,.023)*b;
     P[i+1]+=.01*g(y-1.15,.035)*b;
     P[i+1]-=.026*g(y-1.052,.031)*S(.135,.226,z);
     P[i]+=s*.022*g(a-.066,.046)*g(y-1.055,.067)*b;
     P[i+1]-=.026*g(y-1.077,.042)*b;
     P[i+1]+=.019*g(a-.071,.03)*g(y-1.176,.047)*b;
     P[i+1]-=.012*g(y-1.122,.041)*b;
     P[i]+=s*.018*g(a-.069,.067)*g(y-1.115,.084)*b;
    }
    if(!carga){
     P[i+1]-=.012*g(y-1.078,.062)*b;
     P[i+2]+=.022*g(y-1.068,.051)*b;
    }
   }
   if(susto||carga){
    const o=g(a-.108,.071)*g(y-1.434,.082)*S(.105,.165,z);
    if(pele||olho){
     P[i+1]+=.36*(y-1.434)*o;
     P[i]+=s*.29*(a-.108)*o;
     if(olho)P[i+2]-=.0005*o;
    }
   }
  }
  if(e==='defesa'||e==='janelas'){
    if(pele){if(e==='defesa'){
        P[i+1]-=.027*g(a-.109,.039)*g(y-1.268,.055)*S(.125,.211,z);
        P[i+2]+=.014*g(y-1.222,.038)*g(a,.079)*S(.181,.261,z);
      }
      P[i+1]-=(e==='defesa'?.009:.013)*g(y-1.26,.038)*S(.173,.253,z);
      P[i+2]+=.006*g(y-1.361,.053)*S(.075,.166,z);}
  }
  if(!neutra){
   if(pele && ['desafio','frente','perfil','piscar'].includes(e)){
    const canto=g(a-.117,.035)*g(y-1.29,.046)*S(.116,.203,z);
    P[i+1]+=(.011+.009*s)*canto-.005*g(a,.046)*g(y-1.25,.016)*S(.215,.261,z);
    P[i]+=s*.008*canto;
    P[i+2]-=.009*canto;
    P[i+2]+=(.015+.008*s)*g(a-.122,.051)*g(y-1.37,.044)*S(.086,.16,z);
   }
   if(e==='desafio'){
    P[i+1]+=.024*S(1.33,1.4,y)*S(1.59,1.5,y)*S(.075,.17,z);
    if(olho)P[i+1]+=.004;
    if(pele)P[i+1]-=.022*g(y-1.32,.031)*g(a,.05)*S(.198,.29,z);
   }
   continue;
  }
  const face=pele?S(.036,.163,z):1;
  const orb=S(1.315,1.404,y)*S(1.624,1.511,y)*face;
  const campo=orb*S(.22,.152,a);
  P[i+1]+=.036*campo;
  P[i]+=s*campo*S(.003,.054,a)*(-.009+.141*(a-.11));
  if(olho){P[i]-=.0017*s;P[i+1]+=.002;}
  if(pele){
   P[i]+=x*(.033*g(y-1.31,.219)*S(.132,.205,a));
   P[i+1]+=(.003*g(y-1.245,.036)-.003*g(y-1.33,.047))*face;
   // Relaxar o plano da bochecha.
   const bas=g(y-1.25,.121)*S(.111,.236,z);
   P[i+2]+=bas*(.011*g(a-.104,.041)+.006*g(a-.141,.043))+.006*g(y-1.31,.064)*g(a,.063)*face;
   P[i+1]-=.001*g(a-.104,.046)*g(y-1.129,.066)*face;
  }
 }
}
export function proporcoes(raiz,dado,doc){
 for(const mesh of raiz.listMeshes()){
  const nome=mesh.getName();
  if(!/^(cabeca|olho_|sobrancelha_|palpebra_|cabelo)/.test(nome))continue;
  const p=mesh.listPrimitives()[0],pos=p.getAttribute('POSITION').getArray(),A=pos.slice(),
    nomes=mesh.getExtras().targetNames, I=p.getIndices().getArray();
  if(nome==='cabelo'){
   p.addTarget(doc.createPrimitiveTarget('neutro').setAttribute('POSITION',dado('VEC3',new Float32Array(A.length))));
   mesh.setExtras({targetNames:[...nomes,'neutro']}).setWeights([0,0]);
  }
  ajustar(pos,nome,'frente');
  const N=p.getAttribute('NORMAL').getArray();
  if(nome!=='cabelo')N.set(normais(pos,I));
  p.listTargets().forEach((t,j)=>{
   const delta=t.getAttribute('POSITION').getArray();
   const Q=A.map((v,i)=>v+delta[i]);
   const e=mesh.getExtras().targetNames[j];
   ajustar(Q,nome,e);
   if(nome==='cabeca'&& ['choque','susto','carregar'].includes(e))
    alisar(Q,I,i=>{
     const a=Math.abs(Q[3*i]),y=Q[3*i+1],z=Q[3*i+2];
     return Math.max(.96*g(a-.056,.082)*g(y-1.31,.046)*S(.195,.25,z),.91*g(y-1.104,.085)*S(.08,.164,z),.95*g(a-.09,.064)*g(y-1.181,.053)*S(.108,.188,z));
    },36,-.074);
   if(nome==='cabeca'&& e==='neutro') alisar(Q,I,i=>{
     const a=Math.abs(Q[3*i]),y=Q[3*i+1],z=Q[3*i+2];
     return Math.max(.98*g(a-.126,.062)*g(y-1.286,.099)*S(.044,.185,z),
      .95*g(y-1.147,.059)*S(.014,.181,z),.95*g(a-.054,.044)*g(y-1.429,.043)*S(.114,.245,z));
   },38,-.08);
   for(let i=0;i<Q.length;i++)delta[i]=Q[i]-pos[i];
   const dn=t.getAttribute('NORMAL');
   if(dn)dn.setArray(normais(Q,I).map((v,i)=>v-N[i]));
  });
 }
}
