// Nell'elenco dei download (pagina principale e /download) il pulsante in evidenza è quello del
// dispositivo di chi visita.

export function initPlatform() {
  const agent = navigator.userAgent;
  const touchMac = /Macintosh/.test(agent) && navigator.maxTouchPoints > 1; // iPad che si presenta come Mac
  const platform = /iPhone|iPad|iPod/.test(agent) || touchMac ? 'ios' : /Android/.test(agent) ? 'android' : 'web';
  for (const row of document.querySelectorAll('[data-platform]')) {
    row.querySelector('.btn').classList.toggle('main', row.dataset.platform === platform);
  }
}
