import {S,ale} from './base.mjs';
// Superfície contínua da concha à hélice, com retorno arredondado
// por trás da orelha até o interior da cabeça.
export function auricula(s){
 const P=[],I=[],C=[],n=112,m=76;
 const g=(d,w)=>Math.exp(-((d/w)**2));
 for(let j=0;j<=m;j++){
  const a=(.0001+.9998*j/m)*Math.PI, r=Math.sin(a),h=Math.cos(a);
  for(let i=0;i<n;i++){
   const t=i*2*Math.PI/n,u=r*Math.cos(t),v=r*Math.sin(t);
   const y=1.35+.084*v+.005*u;
   const z=-.066+.071*u*(1+.123*v)-.024*v;
   const face=S(-.02,.46,h);
   const helix=g(r-.838,.129)*S(-.78,-.16,v);
   const cav=g(u-.14,.38)*g(v+.03,.355);
   const bordo=g(r-.628,.111)*S(-.62,.16,v);
   const anti=g(u+.209-.55*Math.max(0,v),.116)*g(v-.05,.46)
      +g(u+.216+.37*v,.114)*g(v-.31,.25)*S(.08,.35,v);
   const trago=g(u-.46,.172)*g(v+.11,.186);
   const lobo=g(v+.635,.297)*g(u,.54);
   const x=.22+.04*h-.026*u+.007*v+
    face*(.019*helix-.022*cav-.007*bordo+.014*anti+.022*trago+.011*lobo);
   P.push(s*x,y,z);
   const tom=face*(.44*cav+.23*bordo-.112*helix-.076*anti-.04*trago)+.19*S(0,-1,h);
   const ruido=7*(ale(j*n+i)-.5);
   for(const [k,c] of [249,164,129].entries()) C.push(((c*(1-tom*[.57,1,1.17][k])+ruido)/255)**2.2);
   if(j<m){
    const b=j*n+i,c=j*n+(i+1)%n;
    if(s===1)I.push(b,c,b+n,c,c+n,b+n);else I.push(b,b+n,c,c,b+n,c+n);
   }
  }
 }
 return {P:Float32Array.from(P),C:Float32Array.from(C),I:Uint32Array.from(I)};
}
