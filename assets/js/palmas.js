import * as T from 'three';
// A tampa é rígida. O contato é calculado nas coordenadas da tampa
// depois da animação dos ossos e volta ao espaço de repouso da pele.
export function apoioDaMao(raiz,base,lado){
 const mesh=raiz.getObjectByName('braco_'+(lado>0?'E':'D')),geo=mesh.geometry;
 const {position,skinIndex,skinWeight}=geo.attributes;
 const v=new T.Vector3(),temp=new T.Matrix4(),mat=new T.Matrix4(),mundo=new T.Matrix4(),local=new T.Matrix4();
 const inicial=new T.Float32BufferAttribute(new Float32Array(position.count*3),3);
 const normais=new T.Float32BufferAttribute(new Float32Array(position.count*3),3);for(let i=0;i<position.count;i++){v.fromBufferAttribute(geo.attributes.normal,i);normais.setXYZ(i,v.x,v.y,v.z)}geo.setAttribute('normal',normais.clone());
 const pontos=[];
 for(let i=0;i<position.count;i++){
  v.fromBufferAttribute(position,i);inicial.setXYZ(i,v.x,v.y,v.z);
  let total=0,dedos=0,pol=0;
  const juntas=[];
  for(let k=0;k<4;k++){
   const w=skinWeight.getComponent(i,k);if(!w)continue;
   const j=skinIndex.getComponent(i,k),nome=mesh.skeleton.bones[j].name;
   juntas.push([j,w]);
   if(!nome.includes('Hand')) continue;
   total+=w;
   if(nome.includes('Thumb'))pol+=w;
   else if(/Hand[A-Z]/.test(nome)){
    dedos+=w;
   }
  }
  if(total>.001)pontos.push({i,juntas,total,dedos,pol});
 }
 const atual=inicial.clone().setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',atual);
 let alterou=false;
 function limpar(){
  if(!alterou)return;
  atual.array.set(inicial.array);atual.needsUpdate=true;geo.attributes.normal.array.set(normais.array);geo.attributes.normal.needsUpdate=true;alterou=false;
 }
 function moldar(janela,w){
  if(w<=0)return;
  raiz.updateWorldMatrix(true,true);
  base.updateWorldMatrix(true,true);
  mesh.skeleton.update();
  const sistema=janela?raiz:base;
  local.copy(sistema.matrixWorld).invert();
  const ss=mesh.skeleton.boneMatrices;
  for(const {i,juntas,total,dedos,pol}of pontos){
   mat.elements.fill(0);
   for(const [j,peso]of juntas){
    for(let k=0;k<16;k++)mat.elements[k]+=ss[16*j+k]*peso;
   }
   mundo.multiplyMatrices(local,mat).multiply(mesh.bindMatrix);
   v.fromBufferAttribute(inicial,i).applyMatrix4(mundo);
   const a=v.x,b=v.y,c=v.z;
   const rx=inicial.getX(i)*lado, ry=inicial.getY(i), rz=inicial.getZ(i);
   const sat=T.MathUtils.smoothstep;

   if(janela){
    const ponta=sat(-ry,.47,.97);
    v.x=.024+lado*(.129-.278*(rz-.092)-.019*pol+.012*dedos-.017*sat(-ry,.47,.96)*(rz-.1));
    v.z=.436-.251*(ry+.27)+.037*ponta;
    const alto=.099+.207*rx-.003*ponta+.026*pol-.023*dedos*Math.sin(Math.PI*ponta)+.01*ponta**4+.022*sat(rz,.18,.33);
    v.y=.077+.5*(alto-.077+Math.hypot(alto-.077,.01));
   }else{
    const distal=sat(-ry,.43,.92);

    const polegar=sat(pol,.02,.78);
    v.x=.024-.235*(rz-.05)-.013*distal;
    v.y=-.019-.261*rx-.014*distal+.018*polegar;
    v.z=lado*(.306+.214*(ry+.282)+.02*polegar);
    const teto=-.022;
    const apoio=sat(.26-lado*v.z,0,.035);
    const inf=teto-.5*(teto-v.y+Math.hypot(teto-v.y,.007));
    const sup=.009+.5*(v.y-.009+Math.hypot(v.y-.009,.008));
    v.y=T.MathUtils.lerp(v.y,T.MathUtils.lerp(inf,sup,polegar),apoio);
   }

   const fator=(janela?.23*total+.77*sat(-ry,.16,.383):.12*total+.88*sat(-ry,.26,.515))*w;
   v.set(T.MathUtils.lerp(a,v.x,fator),T.MathUtils.lerp(b,v.y,fator),T.MathUtils.lerp(c,v.z,fator));
   v.applyMatrix4(temp.copy(mundo).invert());
   atual.setXYZ(i,v.x,v.y,v.z);
  }
  atual.needsUpdate=true;geo.computeVertexNormals();alterou=true;
 }
 return {limpar,moldar};
}
