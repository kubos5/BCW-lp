// Account BCW (/account): i compiti che si sincronizzano tra due dispositivi e l'eliminazione dell'account.

import { initLight } from './light.js';
import { initBar } from './bar.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

for (const init of [initBar, initLight, initSync, initErase, initAnswers]) {
  try { init(); } catch (error) { console.error(error); }
}

// MARK: - Sincronizzazione

/** Spuntando un compito su un dispositivo la nuvola gira, e poco dopo il compito è spuntato anche sull'altro. */
function initSync() {
  const root = $('[data-sync]');
  const devices = $$('.device', root);
  const timers = new Map();
  let turn = 0;

  const count = (device) => {
    const boxes = $$('[data-todo]', device);
    $('[data-count]', device).textContent = `${boxes.filter((box) => box.checked).length}/${boxes.length}`;
  };

  root.addEventListener('change', (event) => {
    const { todo } = event.target.dataset;
    if (!todo) return;
    count(event.target.closest('.device'));
    turn += 80;
    root.style.setProperty('--turn', `${turn}deg`);
    clearTimeout(timers.get(todo));
    timers.set(todo, setTimeout(() => {
      for (const device of devices) {
        $(`[data-todo="${todo}"]`, device).checked = event.target.checked;
        count(device);
      }
    }, 420));
  });
  devices.forEach(count);
}

// MARK: - Eliminazione

/**
 * Elimina l'account BCW senza passare dall'app, con le stesse richieste: accesso, conferma ed eliminazione (BCW-api:
 * POST /auth/login, DELETE /me). Password e sessione restano solo in memoria, finché non si elimina o si annulla.
 */
function initErase() {
  const root = $('[data-erase]');
  const api = root.dataset.api;
  const form = $('form', root);
  const { username, password } = form.elements;
  const reveal = $('[data-reveal]', root);
  const confirmButton = $('[data-confirm]', root);
  const cancelButton = $('[data-cancel]', root);

  /** Dopo l'accesso: { token, password }. */
  let session = null;
  /** Una richiesta di eliminazione è rimasta senza risposta: il server potrebbe averla eseguita. */
  let unsure = false;

  async function request(method, path, { token, body, ...options } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetch(api + path, {
        method, headers, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30_000),
        credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', ...options,
      });
    } catch {
      throw Object.assign(new Error('Il server di BCW non risponde. Controlla la connessione e riprova.'), { code: 'offline' });
    }
    const data = await response.json().catch(() => null);
    if (response.ok && data) return data;
    throw Object.assign(new Error(data?.message ?? 'Il server di BCW ha un problema. Riprova tra qualche minuto.'), { code: data?.error ?? 'server_error' });
  }

  function show(step) {
    for (const part of $$('[data-step]', root)) part.hidden = part.dataset.step !== step;
    for (const error of $$('[data-error]', root)) error.hidden = true;
    if (step !== 'login') $(`[data-step="${step}"] h3`, root).focus({ preventScroll: true });
    // Su un telefono la scheda nuova è più corta: senza, il titolo può restare sopra lo schermo.
    if (root.getBoundingClientRect().top < 80) root.scrollIntoView({ block: 'start' });
  }

  function fail(step, message) {
    const box = $(`[data-step="${step}"] [data-error]`, root);
    box.hidden = false;
    box.textContent = message;
  }

  /** Il pulsante resta spento finché la richiesta non finisce, e dice cosa succede. */
  async function busy(button, work) {
    const label = button.textContent;
    button.disabled = true;
    button.textContent = button.dataset.busy;
    try { await work(); } finally {
      button.disabled = false;
      button.textContent = label;
    }
  }

  /** Chiude la sessione aperta per la conferma, anche se si sta lasciando la pagina. */
  function forget() {
    if (session) request('POST', '/auth/logout', { token: session.token, keepalive: true, signal: undefined }).catch(() => {});
    session = null;
    unsure = false;
    password.value = '';
  }

  const date = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = username.value.trim();
    const secret = password.value;
    if (!name || !secret) {
      fail('login', "Scrivi il nome utente e la password dell'account BCW.");
      (name ? password : username).focus();
      return;
    }
    busy(event.submitter ?? $('[type=submit]', form), async () => {
      try {
        const { token, user } = await request('POST', '/auth/login', {
          body: { username: name, password: secret, client: 'Sito di BCW, eliminazione' },
        });
        session = { token, password: secret };
        for (const part of $$('[data-username]', root)) part.textContent = user.username;
        $('[data-created]', root).textContent = user.createdAt ? `Creato il ${date.format(user.createdAt).replace(/^1 /, '1º ')}.` : '';
        $('[data-plus]', root).hidden = true;
        show('confirm');
        // BCW+ comprata sul web è legata all'account BCW: chi la perderebbe lo sa prima di confermare.
        request('GET', '/plus', { token }).then(({ purchases }) => {
          $('[data-plus]', root).hidden = !purchases?.some((purchase) => purchase.source === 'web' && !purchase.revokedAt);
        }).catch(() => {});
      } catch (error) {
        const classeviva = error.code === 'invalid_credentials' && /^[a-z]\d{5,}[a-z]?$/i.test(name);
        fail('login', classeviva ? `${error.message} «${name}» sembra un nome utente di Classeviva: qui serve quello dell'account BCW.` : error.message);
      }
    });
  });

  confirmButton.addEventListener('click', () => busy(confirmButton, async () => {
    cancelButton.disabled = true;
    try {
      await request('DELETE', '/me', { token: session.token, body: { password: session.password } });
    } catch (error) {
      if (error.code === 'offline') {
        unsure = true;
        fail('confirm', "Il server non ha risposto, quindi non è certo che l'account sia stato eliminato. Riprova.");
        return;
      }
      if (error.code !== 'unauthorized') { fail('confirm', error.message); return; }
      // La sessione non c'è più: se prima mancava la risposta, l'account era già stato eliminato.
      if (!unsure) {
        session = null;
        forget();
        show('login');
        fail('login', 'La sessione è scaduta: scrivi di nuovo la password.');
        return;
      }
    } finally {
      cancelButton.disabled = false;
    }
    session = null;
    form.reset();
    forget();
    show('done');
  }));

  cancelButton.addEventListener('click', () => {
    forget();
    show('login');
    username.focus({ preventScroll: true });
  });

  reveal.addEventListener('click', () => {
    const visible = password.type === 'password';
    password.type = visible ? 'text' : 'password';
    reveal.setAttribute('aria-pressed', String(visible));
    $('use', reveal).setAttribute('href', `../assets/icons.svg#${visible ? 'visibilityOff' : 'eye'}`);
  });

  addEventListener('pagehide', () => { if (session) { forget(); show('login'); } });
}

// MARK: - Risposte

/** account/#elimina-password apre quella risposta. */
function initAnswers() {
  const open = () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.tagName !== 'DETAILS') return;
    target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  };
  addEventListener('hashchange', open);
  // Un secondo tocco sullo stesso collegamento non cambia l'indirizzo.
  document.addEventListener('click', (event) => { if (event.target.closest('a[href^="#elimina-"]')) setTimeout(open); });
  open();
}
