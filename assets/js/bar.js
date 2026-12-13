// Barra in alto: trasparente in cima alla pagina, piena appena si scorre.

export function initBar() {
  const bar = document.querySelector('[data-bar]');
  const update = () => bar.classList.toggle('over', scrollY > 8);
  addEventListener('scroll', update, { passive: true });
  update();
  // Il sito di prima salvava colore e modalità: questo non salva nulla, quindi toglie anche quelli.
  for (const key of ['bcw-lp.mode', 'bcw-lp.accent']) localStorage.removeItem(key);
}
