// Pagine semplici, /download e la pagina 404: barra, luce e, dove c'è l'elenco dei download, il
// pulsante del dispositivo di chi visita.

import { initLight } from './light.js';
import { initBar } from './bar.js';
import { initPlatform } from './platform.js';

for (const init of [initBar, initLight, initPlatform]) {
  try { init(); } catch (error) { console.error(error); }
}
