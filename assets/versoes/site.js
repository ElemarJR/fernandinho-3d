const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const set = (el, attr, on) => el.setAttribute(attr, String(on));
const mark = (all, el) => $$(all).forEach((b) => set(b, 'aria-pressed', el === b));
function menu(v) {
  set($('.mob'), 'aria-expanded', v);
  $('#menu').classList.toggle('open', v);
}
$('.mob').onclick = () => menu(!$('#menu').classList.contains('open'));
$$('nav a').forEach((a) => (a.onclick = () => menu(false)));
const poses = $$('.strip button');
let index = 5;
function mostrar(i) {
  index = (i + poses.length) % poses.length;
  let b = poses[index],
    n = b.textContent.trim();
  $('#posename').textContent = n;
  $('#giant').textContent = $('#current').textContent = String(index + 1).padStart(2, '0');
  $('#big').src = b.querySelector('img').src.replace('/versoes/', '/r43/').replace('.webp', '.png');
  $('#big').alt = n;
  mark('.strip button', b);
}
poses.forEach((b, i) => (b.onclick = () => mostrar(i)));
$('#next').onclick = () => mostrar(index + 1);
$('#prev').onclick = () => mostrar(index - 1);
mostrar(5);
$('#large').onclick = () => {
  $('dialog img').alt = $('#big').alt;
  $('dialog img').src = $('#big').src;
  $('dialog').showModal();
};
$('dialog').onclick = () => $('dialog').close();
$('details')
  .querySelectorAll('a')
  .forEach((a) => (a.target = '_blank'));
$$('.resources a').forEach((a) => (a.target = '_blank'));
const viewer = $('#viewer');
const full = () => {
  const flag = viewer.classList.toggle('amplo');
  document.body.style.overflow = flag ? 'hidden' : '';
  set($('#full'), 'aria-pressed', flag);
  $('#full').title = flag ? 'Sair da tela cheia' : 'Tela cheia';
};
$('#full').onclick = full;
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (viewer.classList.contains('amplo')) full();
    menu(false);
  }
});
for (const b of $$('[data-open]'))
  b.onclick = () => {
    $('[data-modelo="' + b.dataset.open + '"]').click();
    $('#dupla').scrollIntoView();
  };
const entrada = () => {
  if (['#problemas', '#mexa'].includes(location.hash))
    location.replace('laboratorio.html' + location.search + location.hash);
  if (location.hash === '#ficha') $('#arquivos').scrollIntoView();
};
window.addEventListener('hashchange', entrada);
entrada();
