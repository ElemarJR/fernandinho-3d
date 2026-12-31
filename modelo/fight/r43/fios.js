// Três leituras da luz do Cycles nas mesmas UVs. O eixo acompanha a cabeça.
export function luzDosFios(shader) {
  const eixo = 'varying vec2 vMecha;\n';
  shader.vertexShader = eixo + shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    #ifdef USE_MAP
      mat3 baseFios = mat3(modelViewMatrix);
      #ifdef USE_SKINNING
        baseFios *= mat3(skinMatrix);
      #endif
      float lateral = normalize(baseFios[0]).z;
      float frontal = normalize(baseFios[2]).z;
      vMecha = vec2(abs(lateral), max(0.,lateral)*smoothstep(.0,.46,frontal));
    #endif
  `);
  shader.fragmentShader = eixo + shader.fragmentShader.replace('#include <map_fragment>', `
    #ifdef USE_MAP
      vec4 frente = texture2D(map, vMapUv);
      vec4 perfil = texture2D(map, vMapUv + vec2(0., .5));
      float faixa = step(.25,vMapUv.y);
      vec2 uvDiagonal = vec2(2./3.+(vMapUv.y-.25*faixa)*4./3., vMapUv.x*.75+.5*faixa);
      vec4 tres = texture2D(map,uvDiagonal);
      float peso = smoothstep(.12,.57,vMecha.y);
      diffuseColor *= mix(mix(frente,tres,peso),perfil,smoothstep(.66,.974,vMecha.x));
    #endif
  `);
}
