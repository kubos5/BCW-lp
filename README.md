
<h1 align="center">BCW: Classeviva, in Material Design</h1>

<p align="center">
  <strong>Un client per iOS, Android e Web per il registro elettronico <a href="https://web.spaggiari.eu">Classeviva</a> di Spaggiari</strong>
</p>

<p align="center">
  BCW non è affiliata a Gruppo Spaggiari Parma S.p.A.
</p>

<p align="center">
  <a href="https://github.com/kubos5/BCW">BCW per iOS</a> ·
  <a href="https://github.com/kubos5/BCW-web">BCW per Web</a> ·
  <a href="https://github.com/kubos5/BCW-android">BCW per Android</a> ·
  <a href="https://github.com/kubos5/BCW-api">Backend</a> ·
  <strong><a href="https://github.com/kubos5/BCW-lp">Landing Page</a></strong>
</p>

---

## Pagine

- `index.html`: la pagina di BCW (schermate, «E se prendessi…», lezione in diretta, temi, download, BCW+, dati e codice)
- `download/index.html`: solo i download (`/download`), dove porta «Scarica ora». Le righe delle piattaforme sono una copia di quelle della pagina principale: se ne cambi una, cambia anche l'altra
- `account/index.html`: l'account BCW (`/account`), con le funzioni, la sicurezza e in fondo l'eliminazione dell'account (`/account/#elimina`, da indicare anche a Google Play come indirizzo per eliminare l'account). Il collegamento «Scopri di più» dell'app Android porta qui
- `support/index.html`: il supporto (`/support`), con ricerca, risoluzione dei problemi per argomento, repository e informazioni. Ogni risposta ha un indirizzo: `support/#altstore` apre quella risposta
- `privacy/index.html`: l'informativa sulla privacy (`/privacy`, da indicare anche come URL della privacy policy su App Store Connect), con l'indice che segue la lettura
- `refunds/index.html`: acquisti e rimborsi di BCW+ (`/refunds`, da indicare anche a Stripe), con lo stesso layout dell'informativa
- `404.html`: la pagina per gli indirizzi che non esistono. GitHub Pages la mostra a qualsiasi profondità (`/qualcosa/altro`), quindi i suoi percorsi partono dalla radice (`/assets/…`) e non da dove si trova il file

HTML, CSS e JavaScript senza dipendenze né compilazione, come BCW-web: basta un qualsiasi hosting statico.

## Avvio in locale

```
python3 -m http.server 8093
```

Poi apri http://localhost:8093. Serve un server (non `file://`) perché le icone sono in uno sprite SVG esterno e gli script sono moduli. Il server di Python non usa `404.html` per gli indirizzi sbagliati: per vederla apri http://localhost:8093/404.html.

## Pubblicazione

Su GitHub Pages: Impostazioni › Pages › Deploy from a branch › `main`, cartella `/`, con il dominio `bcw.kubos5.com` (file `CNAME`, record DNS CNAME `bcw` → `kubos5.github.io`). Il vecchio indirizzo `kubos5.github.io/BCW-lp` reindirizza lì. Il file `.nojekyll` evita l'elaborazione di Jekyll.

Tutti i percorsi sono relativi, quindi il sito funziona anche in una sottocartella o con un altro dominio. Gli unici indirizzi assoluti sono `og:image` (`https://bcw.kubos5.com/…`) e i link a BCW per il web (`https://app.bcw.kubos5.com/`), in entrambe le pagine: vanno cambiati se cambia il dominio.

## Eliminazione dell'account BCW

In fondo a `/account` si elimina un account BCW senza aprire l'app. La pagina parla direttamente con [BCW-api](https://github.com/kubos5/BCW-api) come fanno le app: accede con nome utente e password (`POST /auth/login`), chiede una conferma ed elimina l'account (`DELETE /me`). Password e sessione restano in memoria solo finché serve, e annullando o lasciando la pagina la sessione si chiude.

L'indirizzo del server sta in due punti di `account/index.html`, da cambiare insieme: la `Content-Security-Policy` in cima (`connect-src`), che impedisce alla pagina di parlare con altri siti, e `data-api` nella sezione Elimina. Se il server limita le origini (`ALLOWED_ORIGINS`), deve accettare anche `https://bcw.kubos5.com`.

Chi non ricorda la password può chiedere l'eliminazione per email. Quelle richieste vanno gestite a mano, entro un mese.

Per provare la sezione non usare il server vero: avvia BCW-api in locale (`npm start`) e metti `http://localhost:8787` nei due punti, senza pubblicarlo.

## Nuova versione

### 1. Le versioni, con lo script

```
node tools/version.mjs ios 4.1
```

Si possono aggiornare più piattaforme insieme (`node tools/version.mjs android 4.1 web 4.1`). Senza argomenti, `node tools/version.mjs` mostra le versioni attuali e avvisa se in qualche punto è rimasta quella vecchia.

Lo script cambia, su entrambe le pagine:

- le etichette di versione delle piattaforme (sezione Scarica e `/download`) e dei repository (supporto)
- il riquadro "Novità di BCW …" del supporto e il suo link
- i nomi dei file d'esempio nel supporto: `BCW_v….ipa`, `BCW_v…_APPSTORE.ipa`, `BCW_v….apk`
- il pulsante "Scarica l'APK" (pagina principale e `/download`), che scarica direttamente `BCW-android/releases/download/v…/BCW_v….apk`

Il pulsante dell'APK funziona solo se la release è già pubblicata e il file si chiama `BCW_v<versione>.apk`: va quindi lanciato dopo la release, e lo script avvisa se il file non si trova. Il pulsante dell'App Store (`apps.apple.com/…/id6835258008`) e i link a `releases/latest` portano sempre all'ultima versione e non vanno toccati.

Ogni testo con una versione è marcato con `data-version="ios"`, `"android"` o `"web"`: lo script cambia il numero dentro quell'elemento, che deve contenere solo testo (niente altri tag). Per aggiungere una versione in un punto nuovo basta marcarlo così. Le frasi storiche, come "Dalla versione 4.0 i compiti…", non sono marcate e restano com'erano.

### 2. Da controllare a mano

- **Testo delle novità.** Nel supporto, la riga sotto "Novità di BCW …" descrive cosa porta la versione.
- **Funzioni nuove o cambiate.** Vanno aggiunte o corrette:
  - nella pagina principale: schermate, La lezione in diretta, Temi, Scarica;
  - nelle risposte del supporto (istruzioni, nomi dei menu, requisiti come "iOS 26 o successivi").
- **BCW+.** Se cambia il prezzo o cosa sblocca, va aggiornato il riquadro BCW+ della pagina principale, oltre alle risposte del supporto e a `refunds/index.html`. Quando BCW+ sarà in vendita anche su Google Play o sul web, lì va tolto l'avviso «Oggi BCW+ si compra nell'App Store», e per il web va aggiunta Stripe all'informativa sulla privacy.
- **Screenshot.** Vanno rifatti solo se cambia l'aspetto dell'app (vedi Screenshot).
- **Icone.** Se servono icone nuove: aggiungerle in `tools/icons.mjs` e rilanciarlo.
- **Privacy.** Se cambia quali dati usano le app, BCW-web, il proxy o BCW-api (nuovi permessi, nuovi dati sincronizzati, nuovi servizi esterni), va aggiornata `privacy/index.html`, insieme alla data «Aggiornata il …» in cima.

## Design

Material 3 Expressive ridotto all'osso, solo in scuro:

- **Colori:** lo schema scuro di Material 3 dal viola `#6750A4`, con sfondo `#1E1A20` e pulsante principale `#EADDFF`. Sono le variabili in cima a `site.css`
- **Titoli:** Google Sans Flex con peso 820, larghezza 110% e arrotondamento (`ROND`) 50, quasi sempre su due righe e con una virgola in mezzo
- **Luce:** la scia sullo sfondo è uno shader WebGL (`light.js`) fisso dietro a tutta la pagina. Scorrendo si abbassa, e in Temi prende il colore scelto. Con «Riduci movimento» resta ferma; senza WebGL ci sono dei gradienti CSS
- **Movimento:** le molle di M3 Expressive (`linear()`) muovono solo forme e posizioni; i pulsanti premuti diventano più squadrati
- Il sito non salva nulla nel browser: il colore scelto in Temi vale fino alla chiusura della pagina

## Struttura

```
index.html, download/index.html, account/index.html, support/index.html, privacy/index.html, refunds/index.html, 404.html
assets/
├── css/site.css          Colori, tipografia, componenti e tutte le pagine
├── js/light.js           La luce di sfondo
├── js/bar.js             Barra in alto
├── js/home.js            Pagina principale
├── js/page.js            /download e pagina 404
├── js/account.js         Compiti sincronizzati ed eliminazione dell'account BCW
├── js/platform.js        Pulsante in evidenza per il dispositivo di chi visita
├── js/support.js         Ricerca e filtri del supporto
├── js/privacy.js         Indice dell'informativa sulla privacy e di Acquisti e rimborsi
├── icons.svg             Material Symbols Rounded (Apache 2.0), generato da tools/icons.mjs
├── fonts/                Google Sans Flex (licenza OFL), generato da tools/font.py
└── img/                  Icona, immagine per i social, screenshot (app/)
tools/                    Script per icone, font, versioni e screenshot
```

## Screenshot

Stanno in `assets/img/app/`, in WebP: 640 × 1428 px quelli del telefono (fatti su un Pixel 9 Pro), 1600 px di larghezza quello del computer. Per cambiarne uno basta sostituire il file con lo stesso nome; se cambiano le proporzioni vanno aggiornati anche `width` e `height` in `index.html`.

| File | Schermata |
| --- | --- |
| `oggi.webp` | Dashboard, in viola |
| `oggi-<colore>.webp` | La stessa Dashboard negli altri colori di Temi (blu, petrolio, verde, oro, arancio, mattone, rosa) |
| `voti.webp`, `orario.webp`, `bacheca.webp` | Voti, Orario di oggi con una lezione in corso, Bacheca |
| `widget.webp` | Schermata Home con i widget |
| `web.webp` | BCW per il web sul computer, 1440 × 900 |

Tutti con la demo, in scuro e con il colore personalizzato `#6750A4` (tranne `oggi-<colore>`).

```
cwebp -q 84 -m 6 -resize 640 0 oggi.png -o assets/img/app/oggi.webp
```

## Strumenti

Gli script leggono le repo accanto a questa (`../BCW`, `../BCW-android`).

- `node tools/icons.mjs`: rigenera `assets/icons.svg` dalle icone dell'app iOS; per un'icona nuova aggiungere il nome all'elenco nello script
- `python tools/font.py`: rigenera il font del sito da quello completo di BCW per Android (`../BCW-android`)
- `tools/shoot-ios.sh <cartella>`: screenshot della demo dell'app sul simulatore (build Debug di BCW installata), in chiaro e in scuro e nei dieci colori d'accento
- `node tools/webshot.mjs …`: screenshot della demo di BCW-web con Chrome headless
- `node tools/version.mjs`: versioni scritte nel sito (vedi Nuova versione)


---

## Licenza

Distribuito con licenza MIT. Google Sans Flex è distribuito con licenza SIL Open Font License; Material Symbols con licenza Apache 2.0.
