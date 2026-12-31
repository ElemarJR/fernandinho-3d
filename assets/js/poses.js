const galeria = document.querySelector('#fight');
const foto = galeria.querySelector('img');
const legenda = galeria.querySelector('figcaption');
const botoes = Array.from(galeria.querySelectorAll('[data-pose]'));
function mostrar(indice) {
  const botao = botoes[indice];
  const arquivo = 'assets/r43/' + botao.dataset.pose + '.png';
  foto.src = arquivo;
  foto.alt = 'Fernandinho Fight no Blender · ' + botao.textContent;
  foto.parentElement.href = arquivo;
  legenda.textContent = botao.textContent + ' · ' + String(indice + 1).padStart(2,'0') + ' / 08';
  for (const item of botoes) item.setAttribute('aria-pressed', String(item === botao));
}
botoes.forEach((botao, indice) => {
  botao.addEventListener('click', () => mostrar(indice));
  botao.addEventListener('keydown', evento => {
    const passo = {ArrowLeft: -1, ArrowRight: 1}[evento.key];
    if (!passo) return;
    const alvo = (indice + passo + botoes.length) % botoes.length;
    botoes[alvo].focus();
    mostrar(alvo);
  });
});
