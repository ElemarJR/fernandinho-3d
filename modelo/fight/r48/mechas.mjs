import {curva,uni,sub,cruz,S,ale} from './base.mjs';
// Mechas da frente em milímetros. A largura e o relevo afunilam
// por trajetórias distintas no retorno da onda.
const ondas=[
 [[-127,1687,222,2],[-87,1700,311,26],[-28,1670,324,32],[43,1627,318,34],[105,1620,301,22],[154,1649,213,10],[158,1669,165,0]],
 [[-125,1688,232,0],[-81,1737,293,20],[-4,1732,314,29],[79,1701,309,24],[147,1687,228,29],[218,1671,75,1]],
 [[-125,1696,215,0],[-78,1776,252,17],[-15,1792,238,24],[98,1769,211,23],[191,1736,208,9],[218,1692,88,0]],
 [[-108,1688,206,0],[-141,1725,250,20],[-187,1702,203,34],[-211,1656,160,20],[-209,1618,119,10],[-194,1605,92,0]],
 [[-121,1701,166,0],[-134,1680,159,9],[-163,1644,131,6],[-174,1622,81,0]],
 [[-100,1684,283,1],[-54,1663,295,14],[27,1611,285,14],[84,1608,275,7],[123,1627,232,0]]
];
export function mechas(ficha){
 const P=[],I=[],C=[],N=80,M=38;
 for(const [ind,linha]of ondas.entries()){
  const base=P.length/3;
  for(let i=0;i<=N;i++){
   const t=i/N,c=curva(linha,t),d=uni(sub(curva(linha,t+.003).slice(0,3),curva(linha,t-.003).slice(0,3)));
   const b=uni(cruz([0,0,1],d)),n=cruz(d,b);
   for(let j=0;j<=M;j++){
    const f=j/M,o=2*Math.PI*f,u=Math.cos(o),v=Math.sin(o);
    const fibra=.83+.10*Math.sin(123*f+2*t)+.06*Math.sin(330*f+5*t)+.07*ale(j+ind*80);
    for(let k=0;k<3;k++)P.push((c[k]-(k===2?(ind===4?19:ind===2?46:ind===3?23:12)*S(0,.4,t):0)+Math.max(.08,c[3])*(u*b[k]+.86*v*n[k]*fibra))*.001);
    const h=(.27+.77*S(-.2,.86,v))*(.49+.52*S(0,.42,t))*(.66+.35*Math.sin(3*u+1.7*t+ind*.4)**2)*fibra*(.92+.18*ale(j));
    const x=P.at(-3),y=P.at(-2),ix=Math.round(281+x/.002705),iy=Math.round(710-y/.002705);
    const off=(iy*ficha.W+ix)*3, [r,g,az]=ficha.d.subarray(off,off+3);
    const a=.83*S(16,39,r-az)*S(224,176,r)*S(168,136,g)*S(-.18,.25,v);
    for(const [k,c]of [r,g,az].entries())C.push(h*[.47,.193,.093][k]*(1-a)+a*(c/255)**2.2*(.78+.45*h));
    if(j<M&&i<N){
     const a=base+i*(M+1)+j,l=a+M+1;
     I.push(a,a+1,l,l,a+1,l+1);
    }
   }
  }
 }
 const A=Float32Array.from(P),d=A.map((v,i)=>i%3===0?v*.054:i%3===1?.031*S(.08,.26,A[i+1])*S(1.75,1.54,v):0);
 const choque=A.map((v,i)=>i%3===2?-.136:i%3===1?-.05:-v*.27);
 return {P:A,C:Float32Array.from(C),I:Uint32Array.from(I),alvos:{neutro:{P:d},arrepio:{P:choque}}};
}
