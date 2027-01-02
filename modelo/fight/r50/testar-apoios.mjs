// Execute no console da página local com a Arena aberta.
// await import('/modelo/fight/r50/testar-apoios.mjs').then(m=>m.verificar())
import * as T from 'three';
import { apoio } from '../../../assets/js/apoios.js?v=r50c';

export function verificar() {
  const resultados = [];
  const v = new T.Vector3();
  for (const tipo of [false, true, 'defesa'])
    for (const lado of [1, -1]) {
      const mao = apoio(tipo, lado),
        pos = mao.geometry.attributes.position;
      const partes = mao.userData.partes;
      if (partes.length !== 6) throw Error('Falta uma seção da mão');
      const destino =
        tipo === false
          ? [0.175, 0.661, 0.293]
          : tipo === true
            ? [0.607, -0.215, 0.204]
            : [0.09, -0.49, 0.063];
      const inicial = pos.array.slice();
      for (const x of [0, 0.032, 0]) {
        mao.encaixar(v.fromArray(destino).addScalar(x));
        if (!pos.array.every(Number.isFinite) || !mao.geometry.attributes.normal.array.every(Number.isFinite))
          throw Error('Atributos não finitos');
        if (pos.array.subarray(3 * partes[1].inicio).some((p, i) => p !== inicial[i + 3 * partes[1].inicio]))
          throw Error('O ombro deslocou a pegada');
      }
      const contato = partes.map(({ inicio, fim }, j) => {
        let dist = Infinity;
        for (let i = inicio; i < fim; i++) {
          v.fromBufferAttribute(pos, i);
          if (tipo === false) dist = Math.min(dist, v.y - 0.0762);
          if (tipo === 'defesa' && j === 0 && v.y > -0.014 && v.y < -0.007 && Math.abs(v.z) < 0.23)
            dist = Math.min(dist, v.x - (0.255 * 0.52) / 0.779);
          if (tipo === 'defesa' && j > 0 && v.x < 0.165 && Math.abs(v.z) < 0.23) {
            dist = Math.min(dist, j === 5 ? (-0.0335 * 0.52) / 0.779 - v.y : v.y - (0.0455 * 0.52) / 0.779);
          }
          if (tipo === true && Math.abs(v.z) < 0.256 && Math.abs(v.x) < 0.158) {
            if (j === 1 && Math.abs(v.z) < 0.223) throw Error('Polegar sobre as teclas');
            dist = Math.min(dist, j === 1 ? v.y - 0.0087 : -0.0224 - v.y);
          }
        }
        if (tipo === 'defesa' && (!Number.isFinite(dist) || dist < 0 || dist > 0.0005))
          throw Error('Folga incorreta em Defender ' + j + ' ' + dist);
        if (tipo === false && Math.abs(dist) > 0.0001) throw Error('Contato incorreto em Janelas');
        if (tipo === true && (!Number.isFinite(dist) || dist < -0.0001 || dist > 0.001))
          throw Error('Apoio incorreto em Carregar ' + j + ': ' + dist);
        return Number.isFinite(dist) ? Math.round(dist * 10000) / 10 : null;
      });
      resultados.push({
        pose: tipo === false ? 'Janelas' : tipo === true ? 'Carregar' : 'Defender',
        lado,
        vertices: pos.count,
        folgaMm: contato,
      });
      mao.geometry.dispose();
      mao.material.dispose();
    }
  return resultados;
}
