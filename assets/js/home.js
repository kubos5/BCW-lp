// Pagina principale: schermate, «E se prendessi…», lezione in corso, colori, piattaforma.

import { initLight } from './light.js';
import { initBar } from './bar.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

let light = { setTint() {} };

// Ogni parte si avvia da sola: un errore in una non ferma le altre.
for (const init of [initBar, () => { light = initLight(); }, initPanels, initForecast, initLesson, initThemes, initPlatform]) {
  try { init(); } catch (error) { console.error(error); }
}

// MARK: - Molla

/**
 * Molla senza rimbalzo: parte dolce e rallenta sempre di più fino a fermarsi. Fa passare `time` secondi per
 * `part`, che dice quanto manca all'arrivo (`away`) e a che velocità ci si muove (`speed`).
 */
function spring(part, pull, time) {
  const push = part.speed + pull * part.away;
  const fade = Math.exp(-pull * time);
  part.away = (part.away + push * time) * fade;
  part.speed = (part.speed - pull * push * time) * fade;
}

// MARK: - Schermate

/** Su schermi larghi la schermata scelta si allarga; su telefoni e tablet le stesse si scorrono col dito. */
function initPanels() {
  const tabs = $$('[data-tabs] [role=tab]');
  const track = $('[data-panels]');
  const panels = $$('.panel', track);
  const narrow = matchMedia('(max-width: 1099px)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;

  // MARK: Apertura

  const PULL = 12;
  // Tutte le schermate hanno la stessa molla: quanto una si chiude, tanto l'altra si apre, anche se si cambia
  // idea a metà. Da ferme bastano le classi, e qui non resta niente.
  const parts = panels.map(() => ({ away: 0, speed: 0 }));
  let frame = 0;
  let last = 0;

  const step = (now) => {
    const time = Math.max(0, Math.min(.05, (now - last) / 1000));
    last = now;
    for (const part of parts) spring(part, PULL, time);
    const moving = parts.some((part) => Math.abs(part.away) > .0002 || Math.abs(part.speed) > .002);
    if (!moving) for (const part of parts) part.away = part.speed = 0;
    let before = 0;
    panels.forEach((panel, i) => {
      const open = (i === current ? 1 : 0) + parts[i].away;
      panel.style.setProperty('--open', moving ? open.toFixed(5) : '');
      panel.style.setProperty('--before', moving ? before.toFixed(5) : '');
      before += open;
    });
    frame = moving ? requestAnimationFrame(step) : 0;
  };

  const select = (index) => {
    if (index !== current && !narrow.matches && !still.matches) {
      parts[current].away += 1;
      parts[index].away -= 1;
      if (!frame) last = performance.now();
    }
    current = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
    });
    panels.forEach((panel, i) => panel.classList.toggle('on', i === index));
    if (!frame) step(last);
  };
  /** Lo scorrimento che porta una schermata al centro (o il più vicino possibile, ai due estremi). */
  const position = (panel) => {
    const left = panel.offsetLeft - panels[0].offsetLeft + parseFloat(getComputedStyle(track).paddingLeft);
    return Math.max(0, Math.min(track.scrollWidth - track.clientWidth, left - (track.clientWidth - panel.offsetWidth) / 2));
  };
  const show = (index) => {
    select(index);
    if (narrow.matches) track.scrollTo({ left: position(panels[index]), behavior: 'smooth' });
  };

  tabs.forEach((tab, i) => tab.addEventListener('click', () => show(i)));
  panels.forEach((panel, i) => panel.addEventListener('click', () => { if (!narrow.matches && i !== current) show(i); }));
  $('[data-tabs]').addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    const index = step ? (current + step + tabs.length) % tabs.length : { Home: 0, End: tabs.length - 1 }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    show(index);
    tabs[index].focus();
  });

  // Scorrendo, quando ci si ferma si accende la scheda della schermata al centro.
  let timer;
  track.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!narrow.matches) return;
      const away = panels.map((panel) => Math.abs(position(panel) - track.scrollLeft));
      const nearest = Math.min(...away);
      // Agli estremi più schermate si fermano nello stesso punto: se quella scelta è tra queste, resta.
      if (away[current] > nearest + 2) select(away.indexOf(nearest));
    }, 90);
  }, { passive: true });
}

// MARK: - E se prendessi…

function initForecast() {
  const grades = [7, 6.5, 8, 5.5, 7.5];
  const sum = grades.reduce((a, b) => a + b, 0);
  const root = $('[data-slider]');
  const input = $('input', root);
  const average = $('[data-average]');
  const rollGrade = initRoll($('[data-grade]'));
  const rollAverage = initRoll(average);
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // MARK: Numeri

  let shown;
  /** Il voto va di mezzo in mezzo: i numeri cambiano solo quando il cursore arriva al successivo. */
  const update = () => {
    const grade = Number(input.value);
    if (grade === shown) return;
    const up = grade > shown;
    shown = grade;
    const value = (sum + grade) / (grades.length + 1);
    const half = grade % 1 ? '½' : '';
    const gradeText = `${Math.floor(grade)}${half}`;
    const averageText = value.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    rollGrade([grade === 10 ? '1' : '', String(Math.floor(grade) % 10), half], gradeText, up);
    // Più il voto è alto, più la media si allarga e si ingrossa.
    const strength = (grade - 1) / 9;
    rollAverage([...averageText], averageText, up, {
      fontWeight: Math.round(460 + 420 * strength),
      fontStretch: `${Math.round(100 + 24 * strength)}%`,
    });
    average.classList.toggle('bad', value < 6);
    input.setAttribute('aria-valuetext', `${gradeText}, media ${averageText}`);
  };

  // MARK: Maniglia

  const PULL = 22; // rigidità della molla, senza rimbalzo
  let target = Number(input.value); // dove deve stare la maniglia, anche a metà tra due voti
  const part = { away: 0, speed: 0 }; // quanto ne è ancora lontana, e con che velocità ci arriva
  let frame = 0;
  let last = 0;

  const paint = () => {
    const at = Math.max(0, Math.min(1, (target + part.away - 1) / 9));
    root.style.setProperty('--at', at.toFixed(5));
  };
  const step = (now) => {
    const time = Math.max(0, Math.min(.05, (now - last) / 1000));
    last = now;
    spring(part, PULL, time);
    const done = Math.abs(part.away) < .002 && Math.abs(part.speed) < .02;
    if (done) part.away = part.speed = 0;
    frame = done ? 0 : requestAnimationFrame(step);
    paint();
  };
  /** Trascinando, la maniglia sta attaccata al dito; in tutti gli altri casi ci arriva con la molla. */
  const moveTo = (value, smooth) => {
    if (smooth && !still.matches) part.away += target - value;
    target = value;
    if (part.away && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
    paint();
  };

  // MARK: Dito, mouse e tastiera

  let held = null;
  const drag = (event) => {
    const box = root.getBoundingClientRect();
    const value = Math.max(1, Math.min(10, 1 + 9 * (event.clientX - box.left) / box.width));
    moveTo(value, !held.moved);
    held.moved = true;
    input.value = Math.round(value * 2) / 2;
    update();
  };
  const release = () => {
    held = null;
    root.classList.remove('held');
    moveTo(Number(input.value), true); // si ferma sul voto più vicino
    update();
  };
  root.addEventListener('pointerdown', (event) => {
    if (event.button || held) return;
    held = { id: event.pointerId, from: input.value, moved: false };
    input.setPointerCapture(event.pointerId);
    root.classList.add('held');
    // Col dito si aspetta il primo movimento: potrebbe essere uno scorrimento della pagina.
    if (event.pointerType !== 'touch') drag(event);
  });
  root.addEventListener('pointermove', (event) => { if (held?.id === event.pointerId) drag(event); });
  root.addEventListener('pointerup', (event) => {
    if (held?.id !== event.pointerId) return;
    if (!held.moved) drag(event);
    release();
  });
  root.addEventListener('pointercancel', (event) => {
    if (held?.id !== event.pointerId) return;
    input.value = held.from;
    release();
  });
  input.addEventListener('input', () => {
    if (held) return;
    moveTo(Number(input.value), true);
    update();
  });

  update();
  paint();
}

/**
 * Un numero che cambia cifra per cifra, scorrendo. Restituisce la funzione che lo aggiorna: il carattere di
 * ogni posto (vuoto se il posto non serve), il testo per i lettori di schermo, se il numero è salito e,
 * volendo, peso e larghezza del font.
 */
function initRoll(root) {
  const [label, ruler, reel] = ['sr-only', 'ruler', 'reel'].map((name) => {
    const part = document.createElement('span');
    part.className = name;
    return part;
  });
  ruler.ariaHidden = reel.ariaHidden = 'true';
  root.replaceChildren(label, ruler, reel);
  const slots = [];

  /** Ogni posto prende la larghezza che il suo carattere ha nel testo scritto di seguito, con la crenatura. */
  const fit = () => {
    const size = parseFloat(getComputedStyle(ruler).fontSize);
    const range = document.createRange();
    let start = 0;
    for (const { slot, char } of slots) {
      let width = 0;
      if (char) {
        range.setStart(ruler.firstChild, start);
        range.setEnd(ruler.firstChild, start += char.length);
        width = range.getBoundingClientRect().width / size;
      }
      slot.style.width = `${width.toFixed(4)}em`;
    }
  };
  document.fonts.ready.then(fit); // le misure prese prima che arrivasse il font vanno rifatte

  return (chars, text, up, style = {}) => {
    const first = !slots.length;
    label.textContent = text;
    ruler.textContent = chars.join('');
    Object.assign(ruler.style, style);
    Object.assign(reel.style, style);
    chars.forEach((char, i) => {
      if (first) {
        const slot = document.createElement('span');
        slot.className = 'slot';
        reel.append(slot);
        slots.push({ slot, char: '', glyph: null });
      }
      const place = slots[i];
      if (place.char === char) return;
      const old = place.glyph;
      if (old) {
        old.className = `glyph ${up ? 'above' : 'below'}`;
        setTimeout(() => old.remove(), 500);
      }
      place.char = char;
      place.glyph = null;
      if (!char) return;
      const glyph = document.createElement('span');
      glyph.textContent = char;
      glyph.className = first ? 'glyph' : `glyph ${up ? 'below' : 'above'}`;
      place.slot.append(glyph);
      place.glyph = glyph;
      glyph.getBoundingClientRect(); // fissa il punto di partenza, così l'entrata si anima
      glyph.className = 'glyph';
    });
    fit();
  };
}

// MARK: - Lezione in corso

/** Una lezione finta cominciata 20 minuti fa, che dura un'ora e scorre davvero; poi ricomincia. */
function initLesson() {
  const root = $('[data-lesson]');
  const minute = 60_000;
  const clock = (time) => new Date(time).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  let start;

  const begin = (elapsed) => {
    start = Math.floor((Date.now() - elapsed) / minute) * minute;
    $('[data-end]', root).textContent = clock(start + 60 * minute);
    $('[data-next]', root).textContent = clock(start + 75 * minute);
  };
  const tick = () => {
    if (Date.now() >= start + 60 * minute) begin(0);
    const left = Math.ceil((start + 60 * minute - Date.now()) / 1000);
    const part = (n) => String(n).padStart(2, '0');
    $('[data-left]', root).textContent = `${part(Math.floor(left / 60))}:${part(left % 60)}`;
  };
  begin(20 * minute);
  tick();
  setInterval(tick, 1000);

  // L'indicatore ondulato: onda fino a dove si è arrivati, poi una riga dritta. Si muove solo quando si vede.
  const wave = $('[data-wave]', root);
  const [rest, done] = wave.children;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  const draw = (now) => {
    const width = wave.clientWidth;
    const end = 3 + (width - 6) * ((Date.now() - start) / (60 * minute));
    const phase = still.matches ? 0 : now / 260;
    let path = '';
    for (let x = 3; x <= end; x += 2) path += `${path ? 'L' : 'M'}${x.toFixed(1)} ${(12 + 5 * Math.sin(x / 6.6 - phase)).toFixed(2)}`;
    done.setAttribute('d', path);
    rest.setAttribute('d', `M${(end + 14).toFixed(1)} 12H${width - 3}`);
    if (visible && !still.matches) requestAnimationFrame(draw);
  };
  new IntersectionObserver(([entry]) => {
    const was = visible;
    visible = entry.isIntersecting;
    if (visible && !was) requestAnimationFrame(draw);
  }).observe(wave);
}

// MARK: - Temi

// Toni Material dei colori dell'app: primario 80, contenitori 90 e 30, sfondo della luce.
const THEMES = {
  viola: ['#d0bcff', '#eaddff', '#4a4458', '#e8def8', [0.49, 0.5, 0.62]],
  blu: ['#a5c8ff', '#d4e3ff', '#3d4758', '#d8e3f8', [0.4, 0.52, 0.68]],
  petrolio: ['#80d4da', '#9cf0f7', '#324b4d', '#cce8ea', [0.33, 0.56, 0.6]],
  verde: ['#92d5ab', '#adf2c6', '#374b3e', '#d1e8d6', [0.37, 0.57, 0.44]],
  oro: ['#e3c36c', '#ffe08d', '#50462a', '#f2e1bb', [0.6, 0.52, 0.31]],
  arancio: ['#ffb786', '#ffdcc6', '#5b4130', '#ffdcc6', [0.67, 0.48, 0.35]],
  mattone: ['#ffb4a7', '#ffdad4', '#5d3f3a', '#ffdad4', [0.69, 0.46, 0.42]],
  rosa: ['#ffb1c6', '#ffd9e1', '#5b3f47', '#ffd9e1', [0.67, 0.46, 0.53]],
};

function initThemes() {
  const group = $('[data-swatches]');
  const shot = $('[data-theme-shot]');
  const path = (name) => (name === 'viola' ? 'assets/img/app/oggi.webp' : `assets/img/app/oggi-${name}.webp`);

  const apply = async (name) => {
    const [primary, button, tonal, onTonal, tint] = THEMES[name];
    const style = document.documentElement.style;
    style.setProperty('--primary', primary);
    style.setProperty('--button', button);
    style.setProperty('--on-button', tonal);
    style.setProperty('--tonal', tonal);
    style.setProperty('--on-tonal', onTonal);
    light.setTint(tint);
    // Lo screenshot cambia solo quando è pronto, e solo se nel frattempo non se n'è scelto un altro.
    const image = new Image();
    image.src = path(name);
    await image.decode().catch(() => {});
    if ($('input:checked', group)?.value === name) shot.src = image.src;
  };

  group.addEventListener('change', (event) => apply(event.target.value));
  // Tornando indietro il browser può ricordare una scelta diversa dal viola.
  const checked = $('input:checked', group).value;
  if (checked !== 'viola') apply(checked);
}

// MARK: - Piattaforma

/** Nell'elenco dei download il pulsante in evidenza è quello del dispositivo di chi visita. */
function initPlatform() {
  const agent = navigator.userAgent;
  const touchMac = /Macintosh/.test(agent) && navigator.maxTouchPoints > 1; // iPad che si presenta come Mac
  const platform = /iPhone|iPad|iPod/.test(agent) || touchMac ? 'ios' : /Android/.test(agent) ? 'android' : 'web';
  for (const row of $$('[data-platform]')) $('.btn', row).classList.toggle('main', row.dataset.platform === platform);
}
