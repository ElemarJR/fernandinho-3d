import { mix, S } from './base.mjs';
// Cor difusa obtida na ficha neutra. Não amostrar olhos, sobrancelhas,
// cabelo nem silhueta. A cor se move com as coordenadas UV da pele.
export function tingir(ref, original, [x,y,z], grao){
 const a=Math.abs(x);
 if(z<.065 || a>.221 || y<1.06 || y>1.68)return original;
 const g=(u,r)=>Math.exp(-((u/r)**2));
 const u=748.5+437*x,v=501+(1.87-y)*437;
 const col=Math.floor(u),lin=Math.floor(v);
 const obter=(i,j,c)=>ref.d[3*((lin+j)*ref.W+col+i)+c];
 const olho=S(.099,.074,Math.abs(a-.11))*S(1.406,1.445,y)*S(1.566,1.532,y);
 const w=S(.074,.169,z)*S(.22,.171,a)*S(1.072,1.125,y)*S(1.662,1.599,y);
 const labio=1.245+.76*x*x;
 const canto=g(a-.099,.04)*g(y-1.26,.029);
 const boca=g(y-labio,.0019)*S(.123,.096,a);
 const nariz=g(y-1.31,.054)*g(x,.071);
 return original.map((c,k)=>{
   const amostra=mix(mix(obter(0,0,k),obter(1,0,k),u-col),mix(obter(0,1,k),obter(1,1,k),u-col),v-lin);
   const tinta=mix(amostra,[237,161,129][k],Math.max(.96*olho,.44*canto,.19*g(y-labio,.011)*S(.131,.11,a)));
   const peso=w*(.91-.64*olho-.23*nariz);
   return mix(c,tinta+grao,peso)*(1-.165*boca);
 });
}
