/* Foto-Strecke fuer Kunde und Mitarbeiter (ein Link fuer beide).
   Ablauf: Foto aufnehmen oder aus der Galerie waehlen -> automatische Pruefung -> springt von selbst weiter.
   Dateinamen im Dynarex-Schema, Vorschaeden zuletzt. */
(function () {
  'use strict';

  var SHOTS = [
    { id: 'vl', file: 'Gesamtansicht vorn links', title: 'Gesamtansicht vorn links', sketch: 'vl', min: 1, max: 1, rank: 1, view: 'vorn links',
      tip: 'Schräg vor das Auto stellen, auf der Fahrerseite. Das ganze Auto und das Kennzeichen sind im Bild.' },
    { id: 'vr', file: 'Gesamtansicht vorn rechts', title: 'Gesamtansicht vorn rechts', sketch: 'vr', min: 1, max: 1, rank: 3, view: 'vorn rechts',
      tip: 'Vorn herum auf die Beifahrerseite gehen und schräg vor das Auto stellen. Das ganze Auto ist im Bild.' },
    { id: 'hr', file: 'Gesamtansicht hinten rechts', title: 'Gesamtansicht hinten rechts', sketch: 'hr', min: 1, max: 1, rank: 2, view: 'hinten rechts',
      tip: 'An der Beifahrerseite entlang nach hinten gehen und schräg hinter das Auto stellen. Das ganze Auto und das Kennzeichen sind im Bild.' },
    { id: 'hl', file: 'Gesamtansicht hinten links', title: 'Gesamtansicht hinten links', sketch: 'hl', min: 1, max: 1, rank: 4, view: 'hinten links',
      tip: 'Hinten herum auf die Fahrerseite gehen und schräg hinter das Auto stellen. Das ganze Auto ist im Bild.' },
    { id: 'ueb', file: 'Uebersicht Schaden', title: 'Übersicht Schaden', sketch: 'ueb', min: 1, max: 4, rank: 5,
      tip: 'Zwei bis drei Schritte zurückgehen. Der ganze beschädigte Bereich ist im Bild und man erkennt, wo er am Auto liegt.' },
    { id: 'det', file: 'Detail Schaden', title: 'Detailfotos Schaden', sketch: 'det', min: 1, max: 15, rank: 6,
      tip: 'Jedes beschädigte Teil einzeln, aus etwa einem halben Meter. Lieber ein Foto mehr als eins zu wenig.' },
    { id: 'vor', file: 'Vorschaden', title: 'Vorschäden', sketch: 'vor', min: 0, max: 8, rank: 11, skip: 'Keine Vorschäden sichtbar',
      tip: 'Alte Schäden, die nicht vom Unfall stammen: Kratzer, Dellen, Rost, Steinschläge.' },
    { id: 'rad', file: 'Felge und Reifen', title: 'Felge und Reifen', sketch: 'rad', min: 1, max: 1, rank: 7, view: 'rad',
      tip: 'Ein ganzes Rad formatfüllend von der Seite. Felge und Reifen sind komplett im Bild.' },
    { id: 'reif', file: 'Reifenbeschriftung', title: 'Reifenbeschriftung', sketch: 'reif', min: 1, max: 2, rank: 8, view: 'reifen',
      tip: 'Nah an die Reifenflanke gehen. Marke und Größe sind lesbar, zum Beispiel 205/55 R16. Sind die Reifen hinten anders, bitte ein zweites Foto.' },
    { id: 'inn', file: 'Innenraum vorn links', title: 'Innenraum vorn links', sketch: 'inn', min: 1, max: 1, rank: 9, view: 'innenraum',
      tip: 'Fahrertür öffnen. Sitz, Lenkrad und Armaturenbrett sind im Bild.' },
    { id: 'lau', file: 'Laufleistung', title: 'Laufleistung', sketch: 'lau', min: 1, max: 1, rank: 10, view: 'tacho',
      tip: 'Zündung einschalten. Der Kilometerstand ist scharf und gut lesbar.' }
  ];

  /* Echte Beispielfotos je Schritt (Dateien liegen neben der Seite, Kennzeichen verpixelt). Ohne Eintrag zeigt der Schritt nur die Skizze. */
  var EXAMPLES = { vl: 'beispiele/vl.jpg', vr: 'beispiele/vr.jpg', hr: 'beispiele/hr.jpg', hl: 'beispiele/hl.jpg', ueb: 'beispiele/ueb.jpg',
    det: 'beispiele/det.jpg', vor: 'beispiele/vor.jpg', rad: 'beispiele/rad.jpg', reif: 'beispiele/reif.jpg', inn: 'beispiele/inn.jpg', lau: 'beispiele/lau.jpg' };

  var root, bar, backBtn, nextBtn, downloads = null, sampler = null, timer = null;
  var st = fresh();
  function fresh() { return { screen: 'brief', c: null, idx: 0, photos: {}, start: null, end: null, noPersons: false, err: '', busy: null, issue: null, flash: '' }; }

  /* ---------- Helfer ---------- */
  function h(tag, props, kids) {
    var e = document.createElement(tag), k;
    props = props || {};
    for (k in props) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'html') e.innerHTML = props[k];        // nur fuer die festen Skizzen unten
      else if (k === 'on') { for (var ev in props.on) e.addEventListener(ev, props.on[ev]); }
      else if (k === 'cls') e.className = props[k];
      else e.setAttribute(k, props[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hm(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function dmy(d) { return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function ascii(s) {
    return String(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
      .replace(/[^A-Za-z0-9 _-]/g, '').replace(/\s+/g, ' ').trim();
  }
  function list(id) { return st.photos[id] || (st.photos[id] = []); }
  function total() { return SHOTS.reduce(function (n, s) { return n + list(s.id).length; }, 0); }
  function stopTimer() { if (timer) { clearTimeout(timer); timer = null; } }

  function fileList() {
    var out = [], n = 0;
    SHOTS.slice().sort(function (a, b) { return a.rank - b.rank; }).forEach(function (s) {
      var ph = list(s.id);
      ph.forEach(function (p, i) {
        n++;
        out.push({ name: pad2(n) + ' ' + s.file + (ph.length > 1 ? ' ' + (i + 1) : '') + '.jpg', photo: p, shot: s });
      });
    });
    return out;
  }
  function loadCase() {
    var d = window.__portal ? window.__portal.collect() : {};
    if (d.name && d.kennz) return { name: d.name, kennz: d.kennz, standort: d.standort || '–', vorschaden: d.vorschaden, wo: d.vorschadenWo, rep: d.vorschadenRepariert };
    if (window.PORTAL_LIVE) return window.PORTAL_LIVE.fall();
    return { name: 'Max Mustermann', kennz: 'FD AB 1234', standort: 'Fulda', vorschaden: 'ja', wo: 'Stoßstange hinten rechts', rep: 'nein', sample: true };
  }
  function folderName() {
    var parts = (st.c.name || 'Kunde').trim().split(/\s+/);
    return ascii((st.c.kennz || '') + ' ' + parts[parts.length - 1]) || 'Neuer Fall';
  }

  /* ---------- Skizzen ---------- */
  var INK = '#1c1e22', SIG = '#c9a877';
  function carBody() {
    return '<rect x="108" y="38" width="84" height="184" rx="26" fill="#fff" stroke="' + INK + '" stroke-width="4"/>' +
      '<rect x="99" y="62" width="10" height="30" rx="3" fill="' + INK + '"/><rect x="191" y="62" width="10" height="30" rx="3" fill="' + INK + '"/>' +
      '<rect x="99" y="168" width="10" height="30" rx="3" fill="' + INK + '"/><rect x="191" y="168" width="10" height="30" rx="3" fill="' + INK + '"/>' +
      '<rect x="100" y="100" width="9" height="12" rx="3" fill="' + INK + '"/><rect x="191" y="100" width="9" height="12" rx="3" fill="' + INK + '"/>' +
      '<path d="M120 94 Q150 80 180 94 L174 118 Q150 110 126 118 Z" fill="#d9dde3" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<rect x="126" y="121" width="48" height="52" rx="6" fill="#f3f1ec" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<path d="M126 177 Q150 185 174 177 L178 197 Q150 207 122 197 Z" fill="#d9dde3" stroke="' + INK + '" stroke-width="2.5"/>' +
      '<ellipse cx="126" cy="46" rx="8" ry="4" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/><ellipse cx="174" cy="46" rx="8" ry="4" fill="#fff" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<ellipse cx="126" cy="215" rx="8" ry="3.5" fill="#c9443a" stroke="' + INK + '" stroke-width="1.5"/><ellipse cx="174" cy="215" rx="8" ry="3.5" fill="#c9443a" stroke="' + INK + '" stroke-width="1.5"/>' +
      '<text x="150" y="24" text-anchor="middle" font-size="13" font-weight="800" fill="' + INK + '" letter-spacing="1.5">VORN</text>' +
      '<text x="150" y="250" text-anchor="middle" font-size="13" font-weight="800" fill="' + INK + '" letter-spacing="1.5">HINTEN</text>';
  }
  function cam(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-8" y="-16" width="16" height="8" rx="2" fill="' + INK + '"/>' +
      '<rect x="-17" y="-11" width="34" height="23" rx="5" fill="' + INK + '"/><circle r="7" cy="0.5" fill="#fff"/><circle r="3.5" cy="0.5" fill="' + SIG + '"/></g>';
  }
  function cone(x, y, a, b) { return '<polygon points="' + x + ',' + y + ' ' + a + ' ' + b + '" fill="' + SIG + '" opacity="0.6"/>'; }
  function frame(inner, label) { return '<svg viewBox="0 0 300 260" role="img" aria-label="' + label + '" font-family="inherit">' + inner + '</svg>'; }
  function brackets(x, y, w, hh) {
    var s = 22, p = 'fill="none" stroke="' + SIG + '" stroke-width="5" stroke-linecap="round"';
    return '<path d="M' + x + ' ' + (y + s) + ' V' + y + ' H' + (x + s) + '" ' + p + '/><path d="M' + (x + w - s) + ' ' + y + ' H' + (x + w) + ' V' + (y + s) + '" ' + p + '/>' +
      '<path d="M' + x + ' ' + (y + hh - s) + ' V' + (y + hh) + ' H' + (x + s) + '" ' + p + '/><path d="M' + (x + w - s) + ' ' + (y + hh) + ' H' + (x + w) + ' V' + (y + hh - s) + '" ' + p + '/>';
  }
  var CORNER = {
    vl: [40, 30, '192,40', '108,220'], vr: [260, 30, '108,40', '192,220'],
    hl: [40, 232, '108,40', '192,220'], hr: [260, 232, '192,40', '108,220']
  };
  function sketch(kind) {
    if (CORNER[kind]) {
      var c = CORNER[kind];
      return frame(cone(c[0], c[1], c[2], c[3]) + carBody() + cam(c[0], c[1]), 'Skizze: Standpunkt für die Aufnahme');
    }
    if (kind === 'ueb') {
      return frame(cone(262, 236, '150,188', '205,150') + carBody() +
        '<circle cx="180" cy="196" r="30" fill="#c9443a" opacity="0.28"/><circle cx="180" cy="196" r="30" fill="none" stroke="#a3281f" stroke-width="3" stroke-dasharray="6 5"/>' +
        cam(262, 236) + '<text x="232" y="140" text-anchor="middle" font-size="13" font-weight="700" fill="' + INK + '">2 bis 3 m</text><text x="232" y="156" text-anchor="middle" font-size="13" font-weight="700" fill="' + INK + '">Abstand</text>',
        'Skizze: Schaden aus zwei bis drei Metern');
    }
    if (kind === 'vor') {
      var ring = function (x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="15" fill="' + SIG + '" opacity="0.45"/><circle cx="' + x + '" cy="' + y + '" r="15" fill="none" stroke="#7a5c2e" stroke-width="3" stroke-dasharray="5 4"/>'; };
      return frame(carBody() + ring(112, 78) + ring(190, 146) +
        '<text x="52" y="82" text-anchor="middle" font-size="13" font-weight="700" fill="#7a5c2e">alter</text><text x="52" y="98" text-anchor="middle" font-size="13" font-weight="700" fill="#7a5c2e">Kratzer</text>' +
        '<text x="248" y="150" text-anchor="middle" font-size="13" font-weight="700" fill="#7a5c2e">alte</text><text x="248" y="166" text-anchor="middle" font-size="13" font-weight="700" fill="#7a5c2e">Delle</text>',
        'Skizze: alte Schäden am Fahrzeug');
    }
    if (kind === 'inn') {
      return frame(cone(46, 150, '150,100', '150,168') + carBody() +
        '<line x1="108" y1="98" x2="66" y2="112" stroke="' + INK + '" stroke-width="6" stroke-linecap="round"/>' +
        '<circle cx="138" cy="134" r="9" fill="none" stroke="' + INK + '" stroke-width="3"/>' + cam(46, 150) +
        '<text x="54" y="196" text-anchor="middle" font-size="13" font-weight="700" fill="' + INK + '">Fahrertür</text><text x="54" y="212" text-anchor="middle" font-size="13" font-weight="700" fill="' + INK + '">offen</text>',
        'Skizze: Blick durch die offene Fahrertür');
    }
    if (kind === 'det') {
      return frame('<rect x="30" y="34" width="240" height="192" rx="14" fill="#f3f1ec" stroke="' + INK + '" stroke-width="3"/>' +
        '<path d="M30 150 Q150 120 270 150" fill="none" stroke="' + INK + '" stroke-width="2"/>' +
        '<path d="M96 96 l44 26 M110 88 l50 30 M128 86 l34 20" stroke="#a3281f" stroke-width="4" stroke-linecap="round"/>' +
        '<ellipse cx="186" cy="178" rx="34" ry="20" fill="#d9dde3" stroke="#a3281f" stroke-width="3" stroke-dasharray="6 5"/>' +
        brackets(52, 54, 196, 152) +
        '<text x="150" y="248" text-anchor="middle" font-size="13" font-weight="700" fill="' + INK + '">etwa 50 cm Abstand, formatfüllend</text>',
        'Skizze: Schaden formatfüllend aufnehmen');
    }
    if (kind === 'rad') {
      var spokes = '';
      for (var a = 0; a < 5; a++) {
        var t = (a * 72 - 90) * Math.PI / 180;
        spokes += '<line x1="150" y1="128" x2="' + (150 + 62 * Math.cos(t)).toFixed(1) + '" y2="' + (128 + 62 * Math.sin(t)).toFixed(1) + '" stroke="' + INK + '" stroke-width="9" stroke-linecap="round"/>';
      }
      return frame('<circle cx="150" cy="128" r="98" fill="#2b2c30"/><circle cx="150" cy="128" r="68" fill="#e9e5dc" stroke="' + INK + '" stroke-width="3"/>' +
        spokes + '<circle cx="150" cy="128" r="13" fill="#fff" stroke="' + INK + '" stroke-width="3"/>' + brackets(32, 14, 236, 228), 'Skizze: ganzes Rad formatfüllend');
    }
    if (kind === 'reif') {
      return frame('<rect x="20" y="30" width="260" height="200" rx="14" fill="#f3f1ec"/>' +
        '<path d="M20 120 Q150 40 280 120 L280 230 L20 230 Z" fill="#2b2c30"/><path d="M20 205 Q150 150 280 205 L280 230 L20 230 Z" fill="#e9e5dc" stroke="' + INK + '" stroke-width="2"/>' +
        '<text x="150" y="132" text-anchor="middle" font-size="15" font-weight="700" fill="#cfcfcf" letter-spacing="2">MARKE</text>' +
        '<text x="150" y="162" text-anchor="middle" font-size="21" font-weight="800" fill="#fff" letter-spacing="1">205/55 R16 91V</text>' + brackets(40, 96, 220, 86),
        'Skizze: Reifenflanke mit Marke und Größe');
    }
    return frame('<rect x="30" y="34" width="240" height="192" rx="14" fill="#0e1014"/>' +
      '<circle cx="150" cy="118" r="64" fill="#1c1e22" stroke="#fff" stroke-width="3"/>' +
      '<path d="M104 152 A56 56 0 1 1 196 152" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="2 10"/>' +
      '<line x1="150" y1="118" x2="184" y2="88" stroke="' + SIG + '" stroke-width="5" stroke-linecap="round"/><circle cx="150" cy="118" r="6" fill="#fff"/>' +
      '<rect x="86" y="170" width="128" height="30" rx="5" fill="#fff"/><text x="150" y="191" text-anchor="middle" font-size="17" font-weight="700" fill="#1c1e22" letter-spacing="1">084.512 km</text>' +
      brackets(72, 158, 156, 54), 'Skizze: Kilometerstand im Bild');
  }

  /* ---------- Foto verkleinern ---------- */
  function shrink(file, done, fail) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var s = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(function (blob) { if (blob) done({ blob: blob, url: URL.createObjectURL(blob), at: new Date(), check: 'none' }); else fail(); }, 'image/jpeg', 0.85);
    };
    img.onerror = function () { URL.revokeObjectURL(url); fail(); };
    img.src = url;
  }
  function placeholder(label, done) {
    var c = document.createElement('canvas'); c.width = 1600; c.height = 1200;
    var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 1200);
    g.addColorStop(0, '#cfc8bb'); g.addColorStop(1, '#8c867b'); x.fillStyle = g; x.fillRect(0, 0, 1600, 1200);
    x.fillStyle = '#1c1e22'; x.font = '800 76px sans-serif'; x.textAlign = 'center'; x.fillText(label, 800, 590);
    x.font = '400 44px sans-serif'; x.fillText('Platzhalter', 800, 670);
    c.toBlob(function (blob) { done({ blob: blob, url: URL.createObjectURL(blob), at: new Date(), check: 'none' }); }, 'image/jpeg', 0.8);
  }

  /* ---------- Automatische Pruefung ---------- */
  var VIEWS = ['vorn links', 'vorn rechts', 'hinten links', 'hinten rechts', 'seite', 'front', 'heck', 'innenraum', 'tacho', 'rad', 'reifen', 'detail', 'unklar'];
  function prompt(s) {
    return 'Du prüfst ein Foto für ein Kfz-Schadengutachten. Erwartetes Motiv: "' + s.title + '".\n' +
      'Bestimme, was das Foto wirklich zeigt. Für Schrägansichten eines Autos (Linkslenker, "links" = Fahrerseite) gilt:\n' +
      '- vorn links: Fahrzeugfront und Fahrerseite sichtbar, die Front liegt im Bild LINKS, die Seite läuft nach rechts.\n' +
      '- vorn rechts: Fahrzeugfront und Beifahrerseite sichtbar, die Front liegt im Bild RECHTS.\n' +
      '- hinten rechts: Heck und Beifahrerseite sichtbar, das Heck liegt im Bild LINKS.\n' +
      '- hinten links: Heck und Fahrerseite sichtbar, das Heck liegt im Bild RECHTS.\n' +
      '- rad: ein einzelnes Rad mit Felge füllt das Bild. reifen: Nahaufnahme der Reifenflanke mit der Beschriftung.\n' +
      'Antworte NUR mit einem JSON-Objekt in genau dieser Form:\n' +
      '{"ansicht":"vorn links|vorn rechts|hinten links|hinten rechts|seite|front|heck|innenraum|tacho|rad|reifen|detail|unklar",' +
      '"ganzes_fahrzeug":true,"personen":false,"scharf":true,"km":"","reifen_marke":"","reifen_groesse":""}\n' +
      'reifen_marke und reifen_groesse: nur wenn auf der Reifenflanke lesbar, Hersteller mit Profilname (z. B. "Bridgestone Turanza 6") und Größe mit Tragfähigkeit (z. B. "255/40 R21 102Y"), sonst leer. ' +
      'ganzes_fahrzeug: das Auto ist vollständig im Bild. personen: true NUR, wenn ein Mensch selbst direkt im Bild steht, sitzt oder geht und erkennbar ist. ' +
      'Spiegelungen im Lack, in Scheiben oder Spiegeln, Schatten sowie Hand oder Finger des Fotografen zählen NICHT als Person. ' +
      'scharf: das Hauptmotiv ist scharf und ausreichend hell. km: nur bei einem Foto des Kombiinstruments der abgelesene Kilometerstand als Ziffern, sonst leer.';
  }
  /* Urteil nach festen Regeln aus den Feldern; freier Text der KI wird nie angezeigt */
  function judge(s, r) {
    r = r && typeof r === 'object' ? r : {};
    var seen = VIEWS.indexOf(String(r.ansicht)) > -1 ? String(r.ansicht) : 'unklar';
    var km = String(r.km == null ? '' : r.km).replace(/[^0-9]/g, '').slice(0, 7);
    if (r.personen === true) return { ok: false, text: 'Auf dem Foto steht eine Person im Bild. Bitte ohne Personen aufnehmen. Ihre Spiegelung im Lack ist kein Problem.' };
    if (r.scharf === false) return { ok: false, text: 'Das Foto ist unscharf oder zu dunkel. Bitte noch einmal aufnehmen.' };
    if (s.view === 'rad') {
      if (seen !== 'rad' && seen !== 'reifen') return { ok: false, text: 'Das Rad ist nicht zu erkennen. Bitte ein ganzes Rad mit Felge fotografieren.' };
      return { ok: true };
    }
    if (s.view === 'reifen') {
      var m = /(\d{3})\s*\/\s*(\d{2})\s*Z?R\s*(\d{2})(?:\s*\(?(\d{2,3}\s?[A-Z])\)?)?/i.exec(String(r.reifen_groesse == null ? '' : r.reifen_groesse));
      if (!m) return { ok: false, text: 'Die Reifengröße ist nicht lesbar. Bitte näher an die Beschriftung gehen, zum Beispiel 205/55 R16.' };
      var brand = String(r.reifen_marke == null ? '' : r.reifen_marke).replace(/[^A-Za-zÄÖÜäöü0-9 .+-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
      return { ok: true, tire: (brand ? brand + ', ' : '') + m[1] + '/' + m[2] + ' R' + m[3] + (m[4] ? ' ' + m[4].replace(/\s/g, '').toUpperCase() : '') };
    }
    if (s.view && s.view !== 'innenraum' && s.view !== 'tacho') {
      if (seen !== s.view) return { ok: false, text: seen === 'unklar' ? 'Die Ansicht „' + s.view + '“ ist nicht zu erkennen.' : 'Das sieht nach „' + seen + '“ aus. Gebraucht wird „' + s.view + '“.' };
      if (r.ganzes_fahrzeug === false) return { ok: false, text: 'Das Auto ist nicht ganz im Bild. Bitte einen Schritt zurückgehen.' };
    }
    if (s.view === 'innenraum' && seen !== 'innenraum') return { ok: false, text: 'Das sieht nicht nach dem Innenraum aus. Bitte durch die offene Fahrertür fotografieren.' };
    if (s.view === 'tacho') {
      if (seen !== 'tacho') return { ok: false, text: 'Der Tacho ist nicht zu erkennen. Bitte das Kombiinstrument fotografieren.' };
      if (!km) return { ok: false, text: 'Der Kilometerstand ist nicht lesbar. Bitte näher herangehen und Zündung einschalten.' };
    }
    return { ok: true, km: s.view === 'tacho' ? km : '' };
  }
  function check(s, p, done) {
    if (!sampler) { done({ ok: true, skipped: true }); return; }
    sampler.json(prompt(s), { images: [p.blob], modelTier: 'quick', cache: false }).then(function (r) {
      done(judge(s, r));
    }).catch(function (e) {
      var code = e && e.code;
      if (code === 'not_granted' || code === 'sampling_disabled' || code === 'not_declared' || code === 'capability_disabled' || code === 'capability_removed' || code === 'images_unavailable') sampler = null;
      done({ ok: true, skipped: true });
    });
  }

  /* ---------- Aufnahme-Ablauf ---------- */
  function advance() {
    stopTimer(); st.flash = ''; st.err = '';
    if (st.idx === SHOTS.length - 1) go('review'); else go('shot', st.idx + 1);
  }
  function accept(s, p, verdict) {
    var ph = list(s.id);
    p.check = verdict.skipped ? 'none' : verdict.forced ? 'forced' : 'ok';
    if (verdict.km) p.km = verdict.km;
    if (verdict.tire) p.tire = verdict.tire;
    if (s.max === 1) { ph.forEach(function (o) { URL.revokeObjectURL(o.url); }); ph.length = 0; }
    ph.push(p);
    st.busy = null; st.issue = null; st.err = '';
    st.flash = p.km ? 'Gespeichert. Kilometerstand erkannt: ' + Number(p.km).toLocaleString('de-DE') + ' km' : p.tire ? 'Gespeichert. Reifen erkannt: ' + p.tire : p.check === 'ok' ? 'Geprüft und gespeichert.' : 'Gespeichert.';
    render();
    if (s.max === 1) { stopTimer(); timer = setTimeout(advance, 1100); }
  }
  function take(s, files) {
    var queue = Array.prototype.slice.call(files || [], 0, Math.max(1, s.max - (s.max === 1 ? 0 : list(s.id).length)));
    if (!queue.length) return;
    stopTimer(); st.flash = ''; st.issue = null;
    (function nextFile() {
      var f = queue.shift();
      if (!f) return;
      shrink(f, function (p) {
        st.busy = { photo: p }; st.err = ''; render();
        check(s, p, function (v) {
          if (SHOTS[st.idx] !== s || st.screen !== 'shot') { URL.revokeObjectURL(p.url); return; }
          if (v.ok) { accept(s, p, v); nextFile(); }
          else { st.busy = null; st.issue = { photo: p, text: v.text, rest: queue }; render(); }
        });
      }, function () { st.busy = null; st.err = 'Dieses Bild konnte nicht gelesen werden. Bitte noch einmal aufnehmen.'; render(); });
    })();
  }

  /* ---------- Ansichten ---------- */
  function setBar(back, label, onNext) {
    bar.hidden = !back && !label;
    backBtn.hidden = !back; backBtn.onclick = back || null;
    nextBtn.hidden = !label; nextBtn.textContent = label || ''; nextBtn.onclick = onNext || null;
  }
  function go(screen, idx) {
    stopTimer(); st.screen = screen; if (idx != null) st.idx = idx;
    st.err = ''; st.flash = ''; st.busy = null; st.issue = null;
    render(); window.scrollTo(0, 0);
  }
  function plate(text) { return h('span', { cls: 'chip-plate', text: text }); }
  function picker(s, primaryLabel) {
    var camIn = h('input', { type: 'file', accept: 'image/*', capture: 'environment', id: 'team-cam', cls: 'vh' });
    var galIn = h('input', { type: 'file', accept: 'image/*', id: 'team-gal', cls: 'vh' });
    if (s.max > 1) galIn.setAttribute('multiple', '');
    camIn.addEventListener('change', function () { take(s, camIn.files); });
    galIn.addEventListener('change', function () { take(s, galIn.files); });
    return h('div', { cls: 'pick' }, [
      camIn, h('label', { for: 'team-cam', cls: 'btn primary shoot', text: primaryLabel }),
      galIn, h('label', { for: 'team-gal', cls: 'btn ghost shoot', text: 'Aus der Galerie wählen' })
    ]);
  }

  function viewBrief() {
    st.c = loadCase();
    root.appendChild(h('header', {}, [
      h('h1', { text: 'Fotos vom Fahrzeug' }),
      h('p', {}, st.c.kennz ? [document.createTextNode(SHOTS.length + ' kurze Schritte, etwa 5 Minuten. ' + st.c.name + ' · '), plate(st.c.kennz)] : [document.createTextNode(SHOTS.length + ' kurze Schritte, etwa 5 Minuten.')])
    ]));
    root.appendChild(h('div', { cls: 'card' }, [
      h('h2', { text: 'Drei Regeln für jedes Foto' }),
      h('ol', { cls: 'steps-list' }, [
        h('li', {}, [h('strong', { text: 'Keine Personen im Bild.' }), document.createTextNode(' Ihre eigene Spiegelung im Lack ist kein Problem.')]),
        h('li', {}, [h('strong', { text: 'Handy quer halten.' }), document.createTextNode(' So passt das ganze Auto ins Bild.')]),
        h('li', {}, [h('strong', { text: 'Bei Tageslicht und ohne Blitz,' }), document.createTextNode(' wenn es geht.')])
      ])
    ]));
    root.appendChild(h('p', { cls: 'note', text: sampler
      ? 'Jedes Foto wird direkt geprüft. Passt es, geht es von selbst zum nächsten Schritt.'
      : 'Nach jedem Foto geht es von selbst zum nächsten Schritt.' }));
    setBar(null, 'Los geht’s', function () { st.start = new Date(); st.end = null; st.photos = {}; st.noPersons = false; go('shot', 0); });
  }

  function viewShot() {
    var s = SHOTS[st.idx], ph = list(s.id), single = s.max === 1;
    root.appendChild(h('header', {}, [h('h1', { text: s.title }), h('p', { text: s.tip })]));
    if (s.id === 'vor' && st.c.vorschaden === 'ja') {
      root.appendChild(h('p', { cls: 'note', text: 'Laut Fragebogen: ' + (st.c.wo || 'Vorschaden vorhanden') + (st.c.rep ? ' (repariert: ' + st.c.rep + ')' : '') + '.' }));
    }
    var visual = h('div', { cls: 'shot-visual' }), actions = h('div', { cls: 'shot-actions' });
    var card = h('div', { cls: 'card' }, [visual, actions]);

    if (st.busy) {
      visual.appendChild(h('div', { cls: 'thumbs one' }, [h('figure', {}, [h('img', { src: st.busy.photo.url, alt: '' })])]));
      actions.appendChild(h('p', { cls: 'checking', role: 'status', text: 'Foto wird geprüft …' }));
      root.appendChild(card); setBar(null, ''); return;
    }
    if (st.issue) {
      var is = st.issue;
      visual.appendChild(h('div', { cls: 'thumbs one' }, [h('figure', {}, [h('img', { src: is.photo.url, alt: '' })])]));
      actions.appendChild(h('p', { cls: 'alert', role: 'alert', text: is.text }));
      actions.appendChild(picker(s, 'Neu aufnehmen'));
      actions.appendChild(h('button', { type: 'button', cls: 'linkbtn center', text: 'Das Foto stimmt, trotzdem verwenden', on: { click: function () {
        var rest = is.rest || []; accept(s, is.photo, { forced: true }); if (rest.length && s.max > 1) take(s, rest);
      } } }));
      root.appendChild(card);
      setBar(function () { URL.revokeObjectURL(is.photo.url); go('shot', st.idx); }, '');
      return;
    }

    if (!ph.length || !single) {
      if (EXAMPLES[s.id]) {
        visual.appendChild(h('figure', { cls: 'example' }, [
          h('img', { src: EXAMPLES[s.id], alt: 'Beispielfoto: ' + s.title }),
          h('div', { cls: 'sketch corner', html: sketch(s.sketch) }),
          h('figcaption', { text: 'So soll es aussehen' })
        ]));
      } else {
        visual.appendChild(h('div', { cls: ph.length ? 'sketch mini' : 'sketch', html: sketch(s.sketch) }));
      }
    }
    if (ph.length) {
      var grid = h('div', { cls: single ? 'thumbs one' : 'thumbs' });
      ph.forEach(function (p, i) {
        grid.appendChild(h('figure', {}, [
          h('img', { src: p.url, alt: s.title + (single ? '' : ' ' + (i + 1)) }),
          single ? null : h('button', { type: 'button', cls: 'linkbtn', text: 'Entfernen', on: { click: function () { URL.revokeObjectURL(p.url); ph.splice(i, 1); st.flash = ''; render(); } } })
        ]));
      });
      visual.appendChild(grid);
    }
    if (st.flash) actions.appendChild(h('p', { cls: 'flash', role: 'status', text: '✓ ' + st.flash }));
    if (ph.length < s.max || single) actions.appendChild(picker(s, !ph.length ? 'Foto aufnehmen' : single ? 'Neu aufnehmen' : 'Weiteres Foto aufnehmen'));
    actions.appendChild(h('p', { cls: 'remind', text: 'Keine Personen im Bild. Spiegelungen sind in Ordnung.' }));
    if (st.err) actions.appendChild(h('p', { cls: 'err', role: 'alert', text: st.err }));
    root.appendChild(card);

    var last = st.idx === SHOTS.length - 1;
    var label = ph.length >= Math.max(1, s.min) ? (single ? (last ? 'Zur Kontrolle' : 'Weiter') : 'Fertig, weiter') : s.min === 0 ? s.skip : '';
    setBar(function () { if (st.idx === 0) go('brief'); else go('shot', st.idx - 1); }, label, advance);
  }

  function viewReview() {
    var files = fileList();
    var unchecked = files.filter(function (f) { return f.photo.check !== 'ok'; }).length;
    root.appendChild(h('header', {}, [h('h1', { text: 'Kontrolle' }), h('p', { text: files.length + ' Fotos. Zum Ändern ein Foto antippen.' })]));
    var grid = h('div', { cls: 'review' });
    files.forEach(function (f) {
      grid.appendChild(h('button', { type: 'button', cls: 'rev', on: { click: function () { go('shot', SHOTS.indexOf(f.shot)); } } }, [
        h('img', { src: f.photo.url, alt: '' }), h('code', { text: f.name }),
        h('span', { cls: 'pill' + (f.photo.check === 'ok' ? ' good' : ''), text: f.photo.check === 'ok' ? 'geprüft' : f.photo.check === 'forced' ? 'von Hand bestätigt' : 'nicht geprüft' })
      ]));
    });
    root.appendChild(h('div', { cls: 'card' }, [grid]));
    if (unchecked) {
      var box = h('input', { type: 'checkbox', id: 'team-nop' }); box.checked = st.noPersons;
      box.addEventListener('change', function () { st.noPersons = box.checked; if (box.checked && st.err) { st.err = ''; render(); } });
      var wrap = h('div', { cls: 'card' }, [h('label', { cls: 'tick' }, [box, h('span', { text: 'Ich habe die Fotos angesehen. Auf keinem steht eine Person im Bild.' })])]);
      if (st.err) wrap.appendChild(h('p', { cls: 'err', role: 'alert', text: st.err }));
      root.appendChild(wrap);
    }
    setBar(function () { go('shot', SHOTS.length - 1); }, 'Fotos absenden', function () {
      if (unchecked && !st.noPersons) { st.err = 'Bitte erst den Haken setzen.'; render(); return; }
      st.end = new Date();
      if (window.PORTAL_LIVE) {
        var fl = fileList();
        window.PORTAL_LIVE.sendeFotos(fl, reportText(fl), { beginn: st.start.toISOString(), ende: st.end.toISOString(), km: kmRead(), reifen: tiresRead(), anzahl: fl.length })
          .then(function () { go('done'); });
        return;
      }
      go('done');
    });
  }

  function tiresRead() { return list('reif').map(function (p) { return p.tire; }).filter(Boolean).join(' · '); }
  function kmRead() { var p = list('lau')[0]; return p && p.km ? Number(p.km).toLocaleString('de-DE') + ' km' : ''; }
  function reportText(files) {
    var km = kmRead();
    return ['Besichtigung', '', 'Fall: ' + st.c.name + ', ' + st.c.kennz, 'Standort: ' + st.c.standort, 'Datum: ' + dmy(st.start),
      'Beginn: ' + hm(st.start) + ' Uhr', 'Ende: ' + hm(st.end) + ' Uhr',
      'Fotos: ' + files.length].concat(km ? ['Kilometerstand (automatisch abgelesen, bitte am Foto prüfen): ' + km] : [])
      .concat(tiresRead() ? ['Reifen (automatisch abgelesen, bitte am Foto prüfen): ' + tiresRead()] : [])
      .concat(['', 'Dateien:']).concat(files.map(function (f) {
        return '  ' + f.name + '  (' + hm(f.photo.at) + ' Uhr, ' + (f.photo.check === 'ok' ? 'automatisch geprüft' : f.photo.check === 'forced' ? 'von Hand bestätigt' : 'nicht geprüft') + ')';
      })).join('\r\n');
  }
  function viewDone() {
    var files = fileList(), docs = window.__portal && window.__portal.docs ? window.__portal.docs() : [];
    root.appendChild(h('header', {}, [
      h('div', { cls: 'done-mark', 'aria-hidden': 'true', text: '✓' }),
      h('h1', { text: 'Vielen Dank, die Fotos sind angekommen.', style: 'margin-top:14px' }),
      h('p', { text: files.length + ' Fotos · ' + dmy(st.start) + ', ' + hm(st.start) + ' bis ' + hm(st.end) + ' Uhr' })
    ]));
    if (window.PORTAL_LIVE) {
      root.appendChild(h('div', { cls: 'card' }, [h('h2', { text: 'So geht es weiter' }),
        h('p', { text: 'Wir sehen uns die Fotos an und melden uns bei Ihnen. Sie können diese Seite jetzt schließen.' }),
        h('p', { cls: 'small', text: 'Fragen? Mobil 01738522037 oder info@ar-kfz-gutachten.de' })]));
      setBar(null, ''); return;
    }
    var tree = h('ul', { cls: 'tree' });
    tree.appendChild(h('li', { cls: 'dir', text: folderName() + '/' }));
    tree.appendChild(h('li', { cls: 'dir lvl', text: 'Originalfotos/' }));
    files.forEach(function (f) { tree.appendChild(h('li', { cls: 'file', text: f.name })); });
    tree.appendChild(h('li', { cls: 'dir lvl', text: 'Unterlagen/' }));
    tree.appendChild(h('li', { cls: 'file', text: 'Besichtigung.txt' }));
    docs.forEach(function (d) { tree.appendChild(h('li', { cls: 'file', text: d.name })); });
    var km = kmRead();
    var note = h('p', { cls: 'small', text: (km ? 'Kilometerstand automatisch abgelesen: ' + km + '. ' : '') + (tiresRead() ? 'Reifen: ' + tiresRead() + '. ' : '') + (docs.length ? 'Fragebogen und Vollmacht sind mit im Paket.' : 'Fragebogen und Vollmacht kommen dazu, sobald der Kunde unterschrieben hat.') });
    var kids = [h('h2', { text: 'So liegt das Paket bei dir im Ordner' }), tree, note];
    if (downloads && window.JSZip) {
      kids.push(h('button', { type: 'button', cls: 'btn ghost', text: 'Paket als ZIP speichern', on: { click: function () {
        var zip = new window.JSZip(), dir = zip.folder(folderName());
        files.forEach(function (f) { dir.file('Originalfotos/' + f.name, f.photo.blob); });
        dir.file('Unterlagen/Besichtigung.txt', reportText(files));
        docs.forEach(function (d) { dir.file('Unterlagen/' + d.name, d.blob); });
        zip.generateAsync({ type: 'blob' }).then(function (blob) { return downloads.save({ filename: folderName() + '.zip', data: blob }); })
          .then(function () { note.textContent = 'ZIP gespeichert.'; })
          .catch(function (e) { note.textContent = e && e.code === 'declined' ? 'Speichern abgebrochen.' : 'Speichern ist in dieser Ansicht nicht möglich.'; });
      } } }));
    }
    root.appendChild(h('div', { cls: 'card forhim' }, kids));
    root.appendChild(h('p', {}, [h('button', { type: 'button', cls: 'linkbtn', text: 'Noch einmal von vorn', on: { click: reset } })]));
    setBar(null, '');
  }

  function render() {
    root.textContent = '';
    root.className = 'stack' + (st.screen === 'shot' ? ' shot' : '');
    ({ brief: viewBrief, shot: viewShot, review: viewReview, done: viewDone })[st.screen]();
    var prog = document.getElementById('team-progress'), inShot = st.screen === 'shot';
    prog.hidden = !inShot;
    if (inShot) {
      document.getElementById('team-progress-text').textContent = 'Foto ' + (st.idx + 1) + ' von ' + SHOTS.length + (SHOTS[st.idx].min === 0 ? ' · freiwillig' : '');
      var dots = document.getElementById('team-dots'); dots.textContent = '';
      SHOTS.forEach(function (s, i) { dots.appendChild(h('i', { cls: i < st.idx || list(s.id).length ? 'on' : i === st.idx ? 'now' : '' })); });
    }
  }
  function reset() {
    stopTimer();
    SHOTS.forEach(function (s) { list(s.id).forEach(function (p) { URL.revokeObjectURL(p.url); }); });
    st = fresh(); render(); window.scrollTo(0, 0);
  }

  /* Beispielfotos einsetzen: fuellt alle Schritte mit den echten Beispielen, damit man ohne Auto bis zum Paket durchklicken kann */
  function exampleBlob(s, done) {
    var src = EXAMPLES[s.id];
    if (!src) { placeholder(s.title, done); return; }
    var img = new Image();
    img.onload = function () {
      try {
        var c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        c.toBlob(function (blob) { if (blob) done({ blob: blob, url: URL.createObjectURL(blob), at: new Date(), check: 'none' }); else placeholder(s.title, done); }, 'image/jpeg', 0.85);
      } catch (e) { placeholder(s.title, done); }
    };
    img.onerror = function () { placeholder(s.title, done); };
    img.src = src;
  }
  function demo() {
    stopTimer();
    st.c = loadCase();
    st.start = st.start || new Date(Date.now() - 6 * 60000); st.photos = {};
    var jobs = SHOTS.filter(function (s) { return s.id !== 'vor' || st.c.vorschaden === 'ja'; });
    var left = jobs.length;
    jobs.forEach(function (s) { exampleBlob(s, function (p) { list(s.id).push(p); if (--left === 0) go('review'); }); });
  }

  function init() {
    root = document.getElementById('team-main'); bar = document.getElementById('team-bar');
    backBtn = document.getElementById('team-back'); nextBtn = document.getElementById('team-next');
    if (!root) return;
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then(function (ns) { downloads = ns; if (st.screen === 'done') render(); }).catch(function () {});
      window.claude.use('sample').then(function (ns) {
        if (!ns || typeof ns.limits !== 'function') return;
        return ns.limits().then(function (l) { if (l && l.images) { sampler = ns; if (st.screen === 'brief') render(); } });
      }).catch(function () {});
    }
    render();
  }
  window.__team = { init: init, render: render, demo: demo, judge: judge, shots: SHOTS, sampler: function () { return sampler; },
    files: function () { return fileList().map(function (f) { return f.name; }); }, state: function () { return st; }, report: function () { return reportText(fileList()); } };
})();
