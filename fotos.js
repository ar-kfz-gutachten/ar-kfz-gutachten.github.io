/* Foto-Strecke fuer Kunde und Mitarbeiter (ein Link fuer beide).
   Ablauf: Foto aufnehmen oder aus der Galerie waehlen -> automatische Pruefung -> springt von selbst weiter.
   Dateinamen im Dynarex-Schema, Vorschaeden zuletzt. */
(function () {
  'use strict';

  var SHOTS = [
    { id: 'vl', file: 'Gesamtansicht vorn links', title: 'Gesamtansicht vorn links', sketch: 'vl', min: 1, max: 1, rank: 1, view: 'vorn links', seite: 'Fahrerseite',
      tip: 'Gehen Sie zur Fahrertür. Das ist die Seite mit dem Lenkrad. Von dort treten Sie schräg nach vorn vor das Auto. Im Bild: die Front mit Kennzeichen und die ganze Fahrerseite.' },
    { id: 'vr', file: 'Gesamtansicht vorn rechts', title: 'Gesamtansicht vorn rechts', sketch: 'vr', min: 1, max: 1, rank: 3, view: 'vorn rechts', seite: 'Beifahrerseite',
      tip: 'Gehen Sie vorn um das Auto herum zur Beifahrertür. Das ist die Seite ohne Lenkrad. Von dort treten Sie schräg nach vorn vor das Auto. Im Bild: die Front und die ganze Beifahrerseite.' },
    { id: 'hr', file: 'Gesamtansicht hinten rechts', title: 'Gesamtansicht hinten rechts', sketch: 'hr', min: 1, max: 1, rank: 2, view: 'hinten rechts', seite: 'Beifahrerseite',
      tip: 'Bleiben Sie auf der Beifahrerseite und gehen Sie nach hinten. Treten Sie schräg hinter das Auto. Im Bild: das Heck mit Kennzeichen und die ganze Beifahrerseite.' },
    { id: 'hl', file: 'Gesamtansicht hinten links', title: 'Gesamtansicht hinten links', sketch: 'hl', min: 1, max: 1, rank: 4, view: 'hinten links', seite: 'Fahrerseite',
      tip: 'Gehen Sie hinten um das Auto herum zurück auf die Fahrerseite, die Seite mit dem Lenkrad. Treten Sie schräg hinter das Auto. Im Bild: das Heck und die ganze Fahrerseite.' },
    { id: 'ueb', file: 'Uebersicht Schaden', title: 'Übersicht Schaden', sketch: 'ueb', min: 1, max: 10, rank: 5,
      tip: 'Zwei bis drei Schritte zurückgehen. Der ganze beschädigte Bereich ist im Bild und man erkennt, wo er am Auto liegt.' },
    { id: 'det', file: 'Detail Schaden', title: 'Detailfotos Schaden', sketch: 'det', min: 1, max: 50, rank: 6,
      tip: 'Jedes beschädigte Teil einzeln, aus etwa einem halben Meter. Lieber ein Foto mehr als eins zu wenig.' },
    { id: 'rs', file: 'Schaden Reifen Felge', title: 'Beschädigte Reifen und Felgen', sketch: 'rad', min: 0, max: 12, rank: 6.5, skip: 'Reifen und Felgen sind nicht beschädigt',
      tip: 'Wurde beim Unfall ein Reifen oder eine Felge beschädigt? Dann jedes beschädigte Rad einzeln fotografieren, nah am Schaden.' },
    { id: 'vor', file: 'Vorschaden', title: 'Vorschäden', sketch: 'vor', min: 0, max: 20, rank: 11, skip: 'Keine Vorschäden sichtbar',
      tip: 'Alte Schäden, die nicht vom Unfall stammen: Kratzer, Dellen, Rost, Steinschläge.' },
    { id: 'rad', file: 'Felge und Reifen', title: 'Felge und Reifen', sketch: 'rad', min: 0, max: 1, rank: 7, view: 'rad', skip: 'Ohne dieses Foto weiter',
      tip: 'Ein ganzes Rad formatfüllend von der Seite. Felge und Reifen sind komplett im Bild.' },
    { id: 'reif', file: 'Reifenbeschriftung', title: 'Reifenbeschriftung', sketch: 'reif', min: 0, max: 4, rank: 8, view: 'reifen', skip: 'Ohne dieses Foto weiter',
      tip: 'Nah an die Reifenflanke gehen. Marke und Größe sind lesbar, zum Beispiel 205/55 R16. Sind die Reifen hinten anders, bitte ein zweites Foto.' },
    { id: 'inn', file: 'Innenraum vorn links', title: 'Innenraum vorn links', sketch: 'inn', min: 1, max: 1, rank: 9, view: 'innenraum',
      tip: 'Fahrertür öffnen. Sitz, Lenkrad und Armaturenbrett sind im Bild.' },
    { id: 'lau', file: 'Laufleistung', title: 'Laufleistung', sketch: 'lau', min: 1, max: 1, rank: 10, view: 'tacho',
      tip: 'Zündung einschalten. Der Kilometerstand ist scharf und gut lesbar.' }
  ];

  /* Stile für Zuordnen und Auswahl stehen hier im Skript und nicht in der Seite: Lädt ein Handy eine ältere,
     zwischengespeicherte Seite zusammen mit diesem neueren Skript, sieht die Ansicht trotzdem richtig aus. */
  (function () {
    var st = document.createElement('style');
    st.textContent = '.mini-liste li .mini { display: flex; gap: 4px; margin-top: 6px; } .mini-liste li .mini img { width: 64px; height: 48px; object-fit: cover; border-radius: 4px; border: 1px solid var(--line); display: block; }\n' + ".assign-img { width: 100%; max-height: 46vh; object-fit: contain; border-radius: 6px; border: 1px solid var(--line); background: #111; display: block; }\n.assign-list { display: grid; gap: 10px; }\n.assign-thumbs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }\n.assign-thumbs img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 6px; border: 1px solid var(--line); display: block; }\n.rev.sel { position: relative; }\n.rev.sel img { outline: 4px solid var(--brand); outline-offset: -4px; }\n.rev.sel::before { content: \"✓\"; position: absolute; top: 6px; inset-inline-end: 6px; width: 30px; height: 30px; border-radius: 50%; background: var(--brand); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 18px; }\n.btn.opt { display: flex; align-items: center; justify-content: space-between; gap: 10px; text-align: left; width: 100%; margin: 0; }\n.btn.opt small { display: block; font-weight: 400; font-size: 14px; color: var(--muted); }\n.btn.opt.cur { border-color: var(--ok); }\n.btn.opt:disabled { opacity: .5; }\n.rev .pill { align-self: flex-start; max-width: 100%; white-space: normal; }";
    document.head.appendChild(st);
  })();

  /* Zusatz-Stellen: kein eigener Schritt, aber beim Hochladen mehrerer Fotos und beim Zuordnen von Hand wählbar. */
  var EXTRA = [
    { id: 'fsv', file: 'Fahrzeugschein Vorderseite', title: 'Fahrzeugschein Vorderseite', min: 0, max: 1, rank: 20, extra: true },
    { id: 'fsr', file: 'Fahrzeugschein Rueckseite', title: 'Fahrzeugschein Rückseite', min: 0, max: 1, rank: 21, extra: true }
  ];
  var ALL = SHOTS.concat(EXTRA);

  /* Echte Beispielfotos je Schritt (Dateien liegen neben der Seite, Kennzeichen verpixelt). Ohne Eintrag zeigt der Schritt nur die Skizze. */
  var EXAMPLES = { vl: 'beispiele/vl.jpg', vr: 'beispiele/vr.jpg', hr: 'beispiele/hr.jpg', hl: 'beispiele/hl.jpg', ueb: 'beispiele/ueb.jpg',
    det: 'beispiele/det.jpg', vor: 'beispiele/vor.jpg', rad: 'beispiele/rad.jpg', reif: 'beispiele/reif.jpg', inn: 'beispiele/inn.jpg', lau: 'beispiele/lau.jpg' };

  var root, bar, backBtn, nextBtn, downloads = null, sampler = null, timer = null;
  var st = fresh();
  function fresh() { return { screen: 'brief', c: null, idx: 0, photos: {}, start: null, end: null, noPersons: false, err: '', busy: null, issue: null, flash: '', ret: false, bulk: null, aside: [], pick: null, sel: null }; }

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
  function total() { return ALL.reduce(function (n, s) { return n + list(s.id).length; }, 0); }
  function stopTimer() { if (timer) { clearTimeout(timer); timer = null; } }

  function fileList() {
    var out = [], n = 0;
    ALL.slice().sort(function (a, b) { return a.rank - b.rank; }).forEach(function (s) {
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
  /* Aufnahmezeit aus den Daten des Fotos (EXIF: DateTimeOriginal). Ohne diese Angabe: null. */
  function exifTime(v) {
    var n = v.byteLength, base = -1, le = false;
    for (var i = 0; i < n - 14; i++) {
      if (v.getUint32(i) !== 0x45786966) continue;                      // "Exif"
      for (var skip = 4; skip <= 6; skip += 2) {                         // danach 0 oder 2 Füllbytes, dann der TIFF-Kopf
        var b = i + skip, bo = v.getUint16(b);
        if ((bo === 0x4949 && v.getUint16(b + 2, true) === 42) || (bo === 0x4D4D && v.getUint16(b + 2, false) === 42)) { base = b; le = bo === 0x4949; break; }
      }
      if (base > -1) break;
    }
    if (base < 0) return null;
    var u16 = function (o) { return v.getUint16(o, le); }, u32 = function (o) { return v.getUint32(o, le); };
    function ifd(off, want) {
      var out = {}, p = base + off; if (p + 2 > n) return out;
      for (var k = 0, c = u16(p); k < c; k++) { var e = p + 2 + k * 12; if (e + 12 > n) break; if (want.indexOf(u16(e)) > -1) out[u16(e)] = e; }
      return out;
    }
    function text(e) {
      var cnt = u32(e + 4), o = cnt > 4 ? base + u32(e + 8) : e + 8, t = '';
      if (o + cnt > n) return '';
      for (var k = 0; k < cnt; k++) { var ch = v.getUint8(o + k); if (!ch) break; t += String.fromCharCode(ch); }
      return t;
    }
    var i0 = ifd(u32(base + 4), [0x8769, 0x0132]), txt = '';
    if (i0[0x8769]) { var ex = ifd(u32(i0[0x8769] + 8), [0x9003, 0x9004]); txt = ex[0x9003] ? text(ex[0x9003]) : ex[0x9004] ? text(ex[0x9004]) : ''; }
    if (!txt && i0[0x0132]) txt = text(i0[0x0132]);
    var m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(txt); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
    return isNaN(d.getTime()) || d.getFullYear() < 2005 || d.getTime() > Date.now() + 86400000 ? null : d;
  }
  function shotTime(file, done) {
    try {
      var fr = new FileReader();
      fr.onerror = function () { done(null); };
      fr.onload = function () { var t = null; try { t = exifTime(new DataView(fr.result)); } catch (e) { t = null; } done(t); };
      fr.readAsArrayBuffer(file.slice(0, 393216));
    } catch (e) { done(null); }
  }
  /* Besichtigungszeitraum: früheste bis späteste Aufnahme am Tag mit den meisten Fotos. Ohne Aufnahmezeiten: Zeit des Hochladens. */
  function period(files) {
    var byDay = {}, best = '';
    files.forEach(function (f) { if (!f.photo.taken || f.shot.extra) return; var k = dmy(f.photo.at); (byDay[k] = byDay[k] || []).push(f.photo.at.getTime()); });
    Object.keys(byDay).forEach(function (k) { if (!best || byDay[k].length > byDay[best].length) best = k; });
    if (!best) return { from: st.start, to: st.end || new Date(), taken: false };
    return { from: new Date(Math.min.apply(null, byDay[best])), to: new Date(Math.max.apply(null, byDay[best])), taken: true };
  }
  /* Helligkeit 0 bis 255 (Mittelwert über ein kleines Abbild). Nur bei echter Dunkelheit (Nacht) ein Hinweis; Dämmerung, Nebel und trübes Wetter gehen durch.
     Nie eine Sperre: Der Kunde kann ein dunkles Foto immer trotzdem verwenden. */
  var DUNKEL = 40, INNEN = ['inn', 'lau', 'fsv', 'fsr'];
  function helligkeit(c) {
    try {
      var k = document.createElement('canvas'); k.width = 32; k.height = 32;
      var x = k.getContext('2d'); x.drawImage(c, 0, 0, 32, 32);
      var d = x.getImageData(0, 0, 32, 32).data, sum = 0;
      for (var i = 0; i < d.length; i += 4) sum += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      return Math.round(sum / (d.length / 4));
    } catch (e) { return 255; }
  }
  function zuDunkel(id, p) { return INNEN.indexOf(id) < 0 && typeof p.hell === 'number' && p.hell < DUNKEL; }
  var DUNKEL_TEXT = 'Das Foto ist sehr dunkel. Bei Tageslicht erkennen wir den Schaden besser. Wenn es gerade nicht heller geht, können Sie es trotzdem verwenden.';
  function shrink(file, done, fail) { shotTime(file, function (taken) { shrinkAt(file, taken, done, fail); }); }
  function shrinkAt(file, taken, done, fail) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      var s = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
      var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      var hell = helligkeit(c);
      c.toBlob(function (blob) { if (blob) done({ blob: blob, url: URL.createObjectURL(blob), at: taken || new Date(), taken: !!taken, check: 'none', hell: hell }); else fail(); }, 'image/jpeg', 0.85);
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
      'Bestimme, was das Foto wirklich zeigt.\n' +
      'Zeigt es ein ganzes Auto oder einen großen Teil davon von außen, dann ist ansicht "auto". Prüfe dann genau zwei Dinge:\n' +
      '1. ende: Welches Ende des Autos ist zu sehen? "front" = Scheinwerfer, Kühlergrill, Motorhaube, Windschutzscheibe. "heck" = Rückleuchten, Kofferraumklappe, Heckscheibe, Auspuff. "keins" = reine Seitenansicht.\n' +
      '2. ende_im_bild: In welcher Bildhälfte liegt dieses Ende? Bei einer Schrägansicht liegt das Ende auf einer Seite des Bildes und die lange Fahrzeugseite läuft zur anderen Bildseite. "links" oder "rechts"; genau von vorn oder genau von hinten aufgenommen: "mitte".\n' +
      'Andere Motive: "innenraum" = Blick in den Innenraum. "tacho" = Kombiinstrument mit Kilometerstand. "rad" = ein einzelnes Rad mit Felge füllt das Bild. "reifen" = Nahaufnahme der Reifenflanke mit der Beschriftung. "detail" = Nahaufnahme eines Fahrzeugteils oder Schadens. Sonst "unklar".\n' +
      'Antworte NUR mit einem JSON-Objekt in genau dieser Form:\n' +
      '{"ansicht":"auto|innenraum|tacho|rad|reifen|detail|unklar","ende":"front|heck|keins","ende_im_bild":"links|rechts|mitte",' +
      '"ganzes_fahrzeug":true,"personen":false,"gesichter":[],"scharf":true,"km":"","reifen_marke":"","reifen_groesse":""}\n' +
      'gesichter: für jedes Gesicht eines Menschen, der direkt im Bild ist (keine Spiegelungen, keine Bilder auf Plakaten), ein Rechteck [x1,y1,x2,y2] um Kopf und Gesicht in Promille der Bildbreite und Bildhöhe (0 bis 1000, Ursprung oben links); sonst leere Liste. ' +
      'reifen_marke und reifen_groesse: nur wenn auf der Reifenflanke lesbar, Hersteller mit Profilname (z. B. "Bridgestone Turanza 6") und Größe mit Tragfähigkeit (z. B. "255/40 R21 102Y"), sonst leer. ' +
      'ganzes_fahrzeug: true, wenn das Auto im Wesentlichen ganz zu sehen ist (kleine Anschnitte am Bildrand sind in Ordnung); false nur, wenn ein großer Teil des Autos fehlt. personen: true NUR, wenn ein Mensch selbst direkt im Bild steht, sitzt oder geht und erkennbar ist. ' +
      'Spiegelungen im Lack, in Scheiben oder Spiegeln, Schatten sowie Hand oder Finger des Fotografen zählen NICHT als Person. ' +
      'scharf: das Hauptmotiv ist scharf und ausreichend hell. km: nur bei einem Foto des Kombiinstruments der abgelesene Kilometerstand als Ziffern, sonst leer.';
  }
  /* Ansicht aus den Beobachtungen ableiten. Standpunkt vorn links: Front liegt im Bild links. Hinten links: Heck liegt im Bild rechts. */
  function seenView(r) {
    var a = String(r.ansicht), e = String(r.ende), p = String(r.ende_im_bild);
    if (a === 'auto' || VIEWS.indexOf(a) > -1 && VIEWS.indexOf(a) < 7) {
      if (e === 'front') return p === 'links' ? 'vorn links' : p === 'rechts' ? 'vorn rechts' : 'front';
      if (e === 'heck') return p === 'links' ? 'hinten rechts' : p === 'rechts' ? 'hinten links' : 'heck';
      return a === 'auto' ? 'seite' : a;
    }
    return VIEWS.indexOf(a) > -1 ? a : 'unklar';
  }
  /* Urteil nach festen Regeln aus den Feldern; freier Text der KI wird nie angezeigt */
  function judge(s, r) {
    r = r && typeof r === 'object' ? r : {};
    var seen = seenView(r);
    var km = String(r.km == null ? '' : r.km).replace(/[^0-9]/g, '').slice(0, 7);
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
      if (seen !== s.view) {
        var SEITE = { 'vorn links': 'Fahrerseite', 'hinten links': 'Fahrerseite', 'vorn rechts': 'Beifahrerseite', 'hinten rechts': 'Beifahrerseite' };
        var vorn = function (v) { return v.indexOf('vorn') === 0; }, soll = SEITE[s.view], ist = SEITE[seen], txt;
        if (seen === 'unklar') txt = 'Die Ansicht „' + s.view + '“ ist nicht zu erkennen.';
        else if (soll && ist && ist !== soll && vorn(seen) === vorn(s.view)) txt = 'Auf dem Foto ist die ' + ist + ' zu sehen. Für dieses Foto brauchen wir die ' + soll + (soll === 'Fahrerseite' ? ', also die Seite mit dem Lenkrad' : ', also die Seite ohne Lenkrad') + '. Bitte gehen Sie auf die andere Seite des Autos.';
        else if (soll && ist && ist === soll) txt = 'Das Foto zeigt das Auto von ' + (vorn(seen) ? 'vorn' : 'hinten') + '. Für dieses Foto bitte schräg ' + (vorn(s.view) ? 'vor' : 'hinter') + ' das Auto treten, auf der ' + soll + '.';
        else if (soll && ist) txt = 'Das Foto zeigt „' + seen + '“ (' + ist + '). Gebraucht wird „' + s.view + '“ (' + soll + ').';
        else txt = 'Das sieht nach „' + seen + '“ aus. Gebraucht wird „' + s.view + '“' + (soll ? ' (' + soll + ')' : '') + '.';
        return { ok: false, text: txt };
      }
      if (r.ganzes_fahrzeug === false) return { ok: false, text: 'Das Auto ist nicht ganz im Bild. Bitte einen Schritt zurückgehen.' };
    }
    if (s.view === 'innenraum' && seen !== 'innenraum') return { ok: false, text: 'Das sieht nicht nach dem Innenraum aus. Bitte durch die offene Fahrertür fotografieren.' };
    if (s.view === 'tacho') {
      if (seen !== 'tacho') return { ok: false, text: 'Der Tacho ist nicht zu erkennen. Bitte das Kombiinstrument fotografieren.' };
      if (!km) return { ok: false, text: 'Der Kilometerstand ist nicht lesbar. Bitte näher herangehen und Zündung einschalten.' };
    }
    return { ok: true, km: s.view === 'tacho' ? km : '' };
  }
  /* Gesichter von Personen im Bild unkenntlich machen (verpixeln), bevor das Foto hochgeladen wird.
     Die KI liefert die Lage nur ungefähr, deshalb wird großzügig um jedes Gesicht herum verpixelt. */
  function verpixeln(p, boxen, done) {
    boxen = (Array.isArray(boxen) ? boxen : []).filter(function (b) { return Array.isArray(b) && b.length === 4 && b.every(function (z) { return typeof z === 'number' && isFinite(z); }); }).slice(0, 12);
    if (!boxen.length) { done(); return; }
    var img = new Image(), url = URL.createObjectURL(p.blob);
    img.onload = function () {
      var W = img.naturalWidth, H = img.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d'); x.drawImage(img, 0, 0); URL.revokeObjectURL(url);
      var klein = document.createElement('canvas'), k = klein.getContext('2d');
      boxen.forEach(function (b) {
        var x1 = Math.min(b[0], b[2]) / 1000 * W, x2 = Math.max(b[0], b[2]) / 1000 * W, y1 = Math.min(b[1], b[3]) / 1000 * H, y2 = Math.max(b[1], b[3]) / 1000 * H;
        var bw = Math.max(x2 - x1, W * 0.03), bh = Math.max(y2 - y1, H * 0.03), rand = 0.6;
        var l = Math.max(0, Math.round(x1 - bw * rand)), o = Math.max(0, Math.round(y1 - bh * rand));
        var r = Math.min(W, Math.round(x2 + bw * rand)), u = Math.min(H, Math.round(y2 + bh * rand));
        var w = r - l, h2 = u - o; if (w < 4 || h2 < 4) return;
        var block = Math.max(10, Math.round(Math.max(w, h2) / 10));
        klein.width = Math.max(1, Math.round(w / block)); klein.height = Math.max(1, Math.round(h2 / block));
        k.imageSmoothingEnabled = true; k.drawImage(c, l, o, w, h2, 0, 0, klein.width, klein.height);
        x.imageSmoothingEnabled = false; x.drawImage(klein, 0, 0, klein.width, klein.height, l, o, w, h2); x.imageSmoothingEnabled = true;
      });
      c.toBlob(function (blob) {
        if (blob) { try { URL.revokeObjectURL(p.url); } catch (e) {} p.blob = blob; p.url = URL.createObjectURL(blob); p.verpixelt = true; }
        done();
      }, 'image/jpeg', 0.85);
    };
    img.onerror = function () { URL.revokeObjectURL(url); done(); };
    img.src = url;
  }
  function check(s, p, done) {
    if (!sampler) { done({ ok: true, skipped: true }); return; }
    sampler.json(prompt(s), { images: [p.blob], modelTier: 'quick', cache: false }).then(function (r) {
      r = r && typeof r === 'object' ? r : {};
      verpixeln(p, r.gesichter, function () { done(judge(s, r)); });
    }).catch(function (e) {
      var code = e && e.code;
      if (code === 'not_granted' || code === 'sampling_disabled' || code === 'not_declared' || code === 'capability_disabled' || code === 'capability_removed' || code === 'images_unavailable') sampler = null;
      done({ ok: true, skipped: true });
    });
  }

  /* ---------- Aufnahme-Ablauf ---------- */
  /* Vorschäden sind Pflicht, wenn der Fragebogen einen nicht reparierten Vorschaden nennt */
  function required(s) { return s.min >= 1 || (s.id === 'vor' && st.c && st.c.vorschaden === 'ja' && st.c.rep !== 'ja'); }
  function missing() { return SHOTS.filter(function (s) { return required(s) && !list(s.id).length; }); }
  function advance() {
    stopTimer(); st.flash = ''; st.err = '';
    if (st.ret || st.idx === SHOTS.length - 1) go('review'); else go('shot', st.idx + 1);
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

  /* ---------- Mehrere Fotos auf einmal: prüfen und in die Schritte einsortieren ---------- */
  var ANY = { title: 'Einordnen' };
  function slotFor(r) {
    var seen = seenView(r), byId = {}; ALL.forEach(function (s) { byId[s.id] = s; });
    var free = function (id) { return list(id).length < byId[id].max; };
    if (String(r.ansicht) === 'fahrzeugschein') {
      var want = r.schein_seite === 'rueckseite' ? 'fsr' : 'fsv', other = want === 'fsv' ? 'fsr' : 'fsv';
      return free(want) ? want : free(other) ? other : '';
    }
    if (seen === 'unklar') return '';   // nicht erkannt: zur Seite legen statt falsch einsortieren
    var corner = { 'vorn links': 'vl', 'vorn rechts': 'vr', 'hinten rechts': 'hr', 'hinten links': 'hl' }[seen];
    if (corner && free(corner)) return corner;
    if (seen === 'tacho' && free('lau') && judge(byId.lau, r).ok) return 'lau';
    if (seen === 'innenraum' && free('inn')) return 'inn';
    if (seen === 'reifen' && free('reif') && judge(byId.reif, r).ok) return 'reif';
    if ((seen === 'rad' || seen === 'reifen') && free('rad')) return 'rad';
    if (seen === 'detail' || seen === 'rad' || seen === 'reifen') return free('det') ? 'det' : '';
    if (seen === 'innenraum' || seen === 'tacho') return '';
    return free('ueb') ? 'ueb' : free('det') ? 'det' : '';
  }
  function bulk(files) {
    var queue = Array.prototype.slice.call(files || [], 0, 40);
    if (!queue.length || !sampler) return;
    st.c = loadCase(); st.start = st.start || new Date(); st.end = null;
    st.bulk = { total: queue.length, done: 0 }; st.aside = []; st.screen = 'bulk'; render(); window.scrollTo(0, 0);
    var running = 0;
    function fertig() { if (st.screen !== 'bulk') return; st.bulk = null; st.ret = true; go('review'); }
    /* Zweiter Durchgang: alle Fotos gemeinsam vergleichen. Einzeln lässt sich links und rechts oft nicht sicher sagen,
       im Vergleich (Schaden, Fahrzeugseite, Hintergrund) schon. Klappt das nicht, bleibt die Einzel-Zuordnung. */
    function finish() {
      if (st.screen !== 'bulk') return;
      var lv = window.PORTAL_LIVE;
      if (!lv || !lv.sortieren) { fertig(); return; }
      var eintraege = [];
      ALL.forEach(function (s) { list(s.id).forEach(function (p) { eintraege.push({ p: p }); }); });
      st.aside.forEach(function (a) { if (a.photo && a.why === 'nicht erkannt') eintraege.push({ p: a.photo, aside: a }); });
      if (eintraege.length < 2 || eintraege.length > 40) { fertig(); return; }
      st.bulk.vergleich = true; render();
      lv.sortieren(eintraege.map(function (e) { return e.p.blob; })).then(function (kats) {
        if (!kats || kats.length !== eintraege.length) return;
        var neu = {}, byId = {}; ALL.forEach(function (s) { byId[s.id] = s; neu[s.id] = []; });
        var aside = st.aside.filter(function (a) { return !eintraege.some(function (e) { return e.aside === a; }); });
        eintraege.forEach(function (e, i) {
          var k = kats[i];
          if (!byId[k]) { aside.push({ photo: e.p, why: 'nicht erkannt' }); return; }
          if (neu[k].length >= byId[k].max) k = neu.ueb.length < byId.ueb.max && /^(vl|vr|hl|hr|ueb)$/.test(k) ? 'ueb' : 'det';
          neu[k].push(e.p);
        });
        Object.keys(neu).forEach(function (k) { neu[k].sort(function (a, b) { return (a.at ? +a.at : 0) - (b.at ? +b.at : 0); }); });
        st.photos = neu; st.aside = aside;
      }).catch(function () {}).then(fertig);
    }
    function pump() {
      if (st.screen !== 'bulk') return;
      if (!queue.length && !running) { finish(); return; }
      while (running < 3 && queue.length) one(queue.shift());
    }
    function one(f) {
      running++;
      var end = function () { running--; st.bulk.done++; render(); pump(); };
      shrink(f, function (p) {
        sampler.json(prompt(ANY), { images: [p.blob], modelTier: 'quick', cache: false }).then(function (r) {
          r = r && typeof r === 'object' ? r : {};
          verpixeln(p, r.gesichter, function () {      // Personen im Bild sind erlaubt, ihre Gesichter werden verpixelt
            var why = r.scharf === false ? 'unscharf oder zu dunkel' : '';
            var id = why ? '' : slotFor(r);
            if (id && zuDunkel(id, p)) p.dunkel = true;
            if (!id) { st.aside.push({ photo: p, why: why || 'nicht erkannt' }); end(); return; }
            var s = shotById(id), v = s.extra ? {} : judge(s, r);
            p.check = 'ok'; if (v.km) p.km = v.km; if (v.tire) p.tire = v.tire;
            list(id).push(p); end();
          });
        }).catch(function () { st.aside.push({ photo: p, why: 'konnte nicht geprüft werden' }); end(); });
      }, function () { st.aside.push({ photo: null, why: 'Bild nicht lesbar' }); end(); });
    }
    pump();
  }
  function viewBulk() {
    var b = st.bulk || { total: 1, done: 0 };
    root.appendChild(h('header', {}, [h('h1', { text: 'Fotos werden einsortiert' }), h('p', { text: 'Jedes Foto wird geprüft und dem passenden Schritt zugeordnet. Bitte lassen Sie die Seite geöffnet.' })]));
    root.appendChild(h('div', { cls: 'card' }, [
      h('p', { cls: 'checking', role: 'status', text: b.vergleich ? 'Alle Fotos werden miteinander verglichen …' : b.done + ' von ' + b.total + ' Fotos geprüft …' }),
      h('div', { cls: 'bulkbar' }, [h('i', { style: 'width:' + Math.round(100 * b.done / b.total) + '%' })])
    ]));
    setBar(null, '');
  }
  /* ---------- Foto von Hand zuordnen (wenn die automatische Zuordnung nicht stimmt) ---------- */
  function shotById(id) { return ALL.filter(function (x) { return x.id === id; })[0]; }
  function byHand(p) { delete p.km; delete p.tire; p.check = 'forced'; p.hand = true; return p; }
  function unplace(pick) {
    if (pick.from) { var l = list(pick.from), i = l.indexOf(pick.photo); if (i >= 0) l.splice(i, 1); }
    else st.aside = st.aside.filter(function (a) { return a.photo !== pick.photo; });
  }
  function moveTo(pick, id) {
    var target = shotById(id), tl = list(id);
    if (pick.from === id) return true;
    if (tl.length >= target.max && target.max > 1) return false;
    unplace(pick);
    if (tl.length >= target.max) {
      // Einzelfoto belegt: mit der bisherigen Stelle tauschen, sonst zur Seite legen
      var old = byHand(tl.shift()), src = pick.from ? shotById(pick.from) : null;
      if (src && src.max === 1) list(src.id).push(old); else st.aside.push({ photo: old, why: 'ersetzt' });
    }
    tl.push(byHand(pick.photo));
    return true;
  }
  function viewAssign() {
    var picks = st.pick ? (st.pick.group || [st.pick]) : [];
    picks = picks.filter(function (x) { return x && x.photo; });
    if (!picks.length) { st.screen = 'review'; viewReview(); return; }
    var one = picks.length === 1 ? picks[0] : null;
    var back = function () { st.pick = null; go('review'); };
    root.appendChild(h('header', {}, [h('h1', { text: one ? 'Was zeigt dieses Foto?' : 'Was zeigen diese Fotos?' }),
      h('p', { text: one ? 'Bitte die richtige Stelle antippen.' : picks.length + ' Fotos ausgewählt. Bitte die richtige Stelle antippen.' })]));
    if (one) root.appendChild(h('div', { cls: 'card' }, [h('img', { cls: 'assign-img', src: one.photo.url, alt: '' })]));
    else root.appendChild(h('div', { cls: 'card' }, [h('div', { cls: 'assign-thumbs' }, picks.map(function (x) { return h('img', { src: x.photo.url, alt: '' }); }))]));
    var box = h('div', { cls: 'card assign-list' });
    ALL.forEach(function (s) {
      var here = picks.filter(function (x) { return x.from === s.id; }).length, n = list(s.id).length;
      var cur = here === picks.length, free = s.max - n, need = picks.length - here;
      var swap = one && !cur && free < 1 && s.max === 1, blocked = !cur && !swap && need > free;
      var note = cur ? 'aktuell' : swap ? 'belegt' : blocked ? (s.max === 1 ? 'nur 1 Foto' : free > 0 ? 'zu wenig Platz' : 'voll') : '';
      var b = h('button', { type: 'button', cls: 'btn ghost opt' + (cur ? ' cur' : ''), on: { click: function () {
        if (cur) { back(); return; }
        if (blocked) return;
        picks.forEach(function (x) { moveTo(x, s.id); });
        back();
      } } }, [
        h('span', {}, [h('span', { text: s.title }), s.seite ? h('small', { text: s.seite }) : null]),
        note ? h('span', { cls: 'pill' + (cur ? ' good' : ''), text: note }) : null
      ]);
      if (blocked) b.disabled = true;
      box.appendChild(b);
    });
    root.appendChild(box);
    var more = h('div', { cls: 'card assign-list' });
    if (one && one.from && !shotById(one.from).extra) more.appendChild(h('button', { type: 'button', cls: 'linkbtn', text: 'Dieses Foto neu aufnehmen', on: { click: function () { var i = SHOTS.indexOf(shotById(one.from)); st.pick = null; go('shot', i); } } }));
    more.appendChild(h('button', { type: 'button', cls: 'linkbtn', text: one ? 'Dieses Foto entfernen' : 'Diese Fotos entfernen', on: { click: function () { picks.forEach(function (x) { unplace(x); URL.revokeObjectURL(x.photo.url); }); back(); } } }));
    root.appendChild(more);
    setBar(back, '');
  }
  function take(s, files) {
    var queue = Array.prototype.slice.call(files || [], 0, Math.max(1, s.max - (s.max === 1 ? 0 : list(s.id).length)));
    if (!queue.length) return;
    stopTimer(); st.flash = ''; st.issue = null;
    (function nextFile() {
      var f = queue.shift();
      if (!f) return;
      shrink(f, function (p) {
        if (zuDunkel(s.id, p)) { st.busy = null; st.issue = { photo: p, text: DUNKEL_TEXT, rest: queue }; render(); return; }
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
    if (window.PORTAL_LIVE && screen !== 'brief') window.PORTAL_LIVE.fortschritt(screen === 'shot' ? 'Fotos, Schritt ' + (st.idx + 1) + ' von ' + SHOTS.length + ' (' + SHOTS[st.idx].title + ')' : screen === 'review' || screen === 'assign' ? 'Fotos, Kontrolle vor dem Absenden' : screen === 'done' ? 'Fotos abgeschickt' : 'Fotos werden einsortiert');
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
        h('li', {}, [h('strong', { text: 'Möglichst keine Personen im Bild.' }), document.createTextNode(' Gesichter machen wir automatisch unkenntlich.')]),
        h('li', {}, [h('strong', { text: 'Handy quer halten.' }), document.createTextNode(' So passt das ganze Auto ins Bild.')]),
        h('li', {}, [h('strong', { text: 'Möglichst bei Tageslicht, ohne Blitz.' }), document.createTextNode(' Im Dunkeln ist der Schaden schlecht zu erkennen.')])
      ])
    ]));
    root.appendChild(h('p', { cls: 'note', text: sampler
      ? 'Jedes Foto wird direkt geprüft. Passt es, geht es von selbst zum nächsten Schritt.'
      : 'Nach jedem Foto geht es von selbst zum nächsten Schritt.' }));
    if (sampler) {
      var many = h('input', { type: 'file', accept: 'image/*', multiple: '', id: 'team-many', cls: 'vh' });
      many.addEventListener('change', function () { st.photos = {}; st.noPersons = false; st.start = new Date(); bulk(many.files); });
      // Mit kleinen Beispielbildern (beispiele/mini, je etwa 5 KB), damit der Kunde sieht, wie es aussehen soll
      var liste = [
        ['4 Fotos vom ganzen Auto', 'je eins schräg von jeder Ecke: vorn links, vorn rechts, hinten rechts, hinten links', ['vl', 'vr', 'hr', 'hl']],
        ['1 bis 2 Fotos vom Schaden', 'aus etwa 2 Metern, damit man sieht, wo er am Auto ist', ['ueb']],
        ['2 bis 4 Nahaufnahmen vom Schaden', 'aus etwa 50 Zentimetern', ['det']],
        ['Frühere Schäden', 'falls vorhanden, je ein Foto', ['vor']],
        ['1 Foto vom Innenraum', 'durch die Fahrertür', ['inn']],
        ['1 Foto vom Tacho', 'mit dem Kilometerstand, Zündung an', ['lau']],
        ['Fahrzeugschein', 'Vorderseite und Rückseite', ['schein']]
      ];
      root.appendChild(h('div', { cls: 'card schnell' }, [
        h('h2', { text: 'Schneller: erst alle Fotos machen, dann alle auf einmal hochladen' }),
        h('p', { text: 'Handy quer halten. Machen Sie diese Fotos mit der normalen Kamera-App:' }),
        h('ul', { cls: 'steps-list mini-liste' }, liste.map(function (z) { return h('li', {}, [h('strong', { text: z[0] }), document.createTextNode(', ' + z[1]), h('span', { cls: 'mini' }, z[2].map(function (b) { return h('img', { src: 'beispiele/mini/' + b + '.jpg', alt: '', loading: 'lazy', width: '80', height: '60' }); }))]); })),
        h('p', { text: 'Danach hier alle auf einmal auswählen. Wir sortieren sie selbst ein und sagen Ihnen, falls noch eins fehlt.' }),
        many, h('label', { for: 'team-many', cls: 'btn shoot', text: 'Alle Fotos auf einmal hochladen' })
      ]));
    }
    setBar(null, 'Lieber Schritt für Schritt', function () { st.start = new Date(); st.end = null; st.photos = {}; st.noPersons = false; st.ret = false; st.aside = []; go('shot', 0); });
  }

  function viewShot() {
    var s = SHOTS[st.idx], ph = list(s.id), single = s.max === 1;
    root.appendChild(h('header', {}, [h('h1', { text: s.title }), s.seite ? h('p', { cls: 'seite', text: s.seite === 'Fahrerseite' ? 'Fahrerseite: die Seite mit dem Lenkrad' : 'Beifahrerseite: die Seite ohne Lenkrad' }) : null, h('p', { text: s.tip })]));
    if (s.id === 'vor' && st.c.vorschaden === 'ja') {
      root.appendChild(h('p', { cls: 'note', text: required(s)
        ? 'Im Fragebogen steht ein Vorschaden, der nicht repariert ist' + (st.c.wo ? ': ' + st.c.wo : '') + '. Bitte fotografieren Sie ihn, mindestens ein Foto.'
        : 'Laut Fragebogen: ' + (st.c.wo || 'Vorschaden vorhanden') + ' (repariert). Ist davon noch etwas zu sehen, bitte fotografieren.' }));
    }
    if (s.id === 'det') root.appendChild(h('p', { cls: 'note', text: 'Sind Reifen oder Felgen beschädigt? Dafür kommt gleich ein eigener Schritt.' }));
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
    actions.appendChild(h('p', { cls: 'remind', text: 'Möglichst keine Personen im Bild. Gesichter machen wir automatisch unkenntlich.' }));
    if (st.err) actions.appendChild(h('p', { cls: 'err', role: 'alert', text: st.err }));
    root.appendChild(card);

    var last = st.idx === SHOTS.length - 1;
    var toReview = st.ret || last;
    var label = ph.length >= 1 ? (toReview ? 'Zur Kontrolle' : single ? 'Weiter' : 'Fertig, weiter') : required(s) ? '' : (st.ret ? 'Zur Kontrolle' : s.skip);
    setBar(function () { if (st.ret) go('review'); else if (st.idx === 0) go('brief'); else go('shot', st.idx - 1); }, label, advance);
  }

  function viewReview() {
    var files = fileList();
    var unchecked = files.filter(function (f) { return f.photo.check !== 'ok'; }).length;
    var open = missing(), choosing = !!st.sel;
    st.ret = true;
    /* Auswahl-Modus: mehrere Fotos antippen und zusammen zuordnen */
    function selIndex(photo) { for (var i = 0; i < st.sel.length; i++) if (st.sel[i].photo === photo) return i; return -1; }
    function selBar() {
      var n = st.sel.length;
      setBar(function () { st.sel = null; render(); }, n ? (n === 1 ? '1 Foto zuordnen' : n + ' Fotos zuordnen') : '', function () {
        if (!st.sel || !st.sel.length) return;
        st.pick = { group: st.sel.slice() }; st.sel = null; go('assign');
      });
    }
    function tap(tile, pick) {
      if (!choosing) { st.pick = pick; go('assign'); return; }
      var i = selIndex(pick.photo);
      if (i > -1) st.sel.splice(i, 1); else st.sel.push(pick);
      tile.classList.toggle('sel', i < 0); tile.setAttribute('aria-pressed', i < 0 ? 'true' : 'false'); selBar();
    }
    root.appendChild(h('header', {}, choosing
      ? [h('h1', { text: 'Fotos auswählen' }), h('p', { text: 'Tippen Sie alle Fotos an, die zusammengehören. Dann unten auf „zuordnen“ tippen.' })]
      : [h('h1', { text: 'Kontrolle' }), h('p', { text: files.length + ' Fotos. Liegt ein Foto an der falschen Stelle? Antippen und richtig zuordnen.' })]));
    if (open.length && !choosing) {
      var todo = h('div', { cls: 'card' }, [h('h2', { text: open.length === 1 ? 'Ein Foto fehlt noch' : open.length + ' Fotos fehlen noch' })]);
      open.forEach(function (s) {
        todo.appendChild(h('button', { type: 'button', cls: 'btn ghost shoot missing', text: s.title + ' aufnehmen', on: { click: function () { go('shot', SHOTS.indexOf(s)); } } }));
      });
      root.appendChild(todo);
    }
    if (!choosing && files.length + st.aside.length > 1) root.appendChild(h('button', { type: 'button', cls: 'btn ghost', text: 'Mehrere Fotos auf einmal zuordnen', on: { click: function () { st.sel = []; render(); } } }));
    if (st.aside.length) {
      var as = h('div', { cls: 'card' }, [h('h2', { text: st.aside.length === 1 ? 'Ein Foto wurde nicht übernommen' : st.aside.length + ' Fotos wurden nicht übernommen' }),
        h('p', { cls: 'small', text: 'Diese Fotos sind nicht dabei. Antippen, um ein Foto selbst zuzuordnen.' })]);
      var ag = h('div', { cls: 'review' });
      st.aside.forEach(function (a) {
        if (!a.photo) { ag.appendChild(h('div', { cls: 'rev' }, [h('span', { cls: 'pill', text: a.why })])); return; }
        var t = h('button', { type: 'button', cls: 'rev', on: { click: function () { tap(t, { from: null, photo: a.photo }); } } }, [h('img', { src: a.photo.url, alt: '' }), h('span', { cls: 'pill', text: a.why })]);
        ag.appendChild(t);
      });
      as.appendChild(ag); root.appendChild(as);
    }
    var extra = choosing ? [] : SHOTS.filter(function (s) { return !required(s) && !list(s.id).length; });
    if (extra.length) {
      var ex = h('div', { cls: 'card' }, [h('h2', { text: 'Falls vorhanden' })]);
      extra.forEach(function (s) { ex.appendChild(h('button', { type: 'button', cls: 'linkbtn', text: s.title + ' hinzufügen', on: { click: function () { go('shot', SHOTS.indexOf(s)); } } })); });
      root.appendChild(ex);
    }
    var grid = h('div', { cls: 'review' });
    files.forEach(function (f) {
      var t = h('button', { type: 'button', cls: 'rev', on: { click: function () { tap(t, { from: f.shot.id, photo: f.photo }); } } }, [
        h('img', { src: f.photo.url, alt: '' }), h('code', { text: f.name }),
        h('span', { cls: 'pill' + (f.photo.check === 'ok' ? ' good' : ''), text: f.photo.dunkel ? 'sehr dunkel' : f.photo.check === 'ok' ? 'geprüft' : f.photo.hand ? 'von Hand zugeordnet' : f.photo.check === 'forced' ? 'von Hand bestätigt' : 'nicht geprüft' })
      ]);
      grid.appendChild(t);
    });
    root.appendChild(h('div', { cls: 'card' }, [grid]));
    if (choosing) { selBar(); return; }
    if (unchecked) {
      var box = h('input', { type: 'checkbox', id: 'team-nop' }); box.checked = st.noPersons;
      box.addEventListener('change', function () { st.noPersons = box.checked; if (box.checked && st.err) { st.err = ''; render(); } });
      var wrap = h('div', { cls: 'card' }, [h('label', { cls: 'tick' }, [box, h('span', { text: 'Ich habe die Fotos angesehen. Auf keinem steht eine Person im Bild.' })])]);
      if (st.err) wrap.appendChild(h('p', { cls: 'err', role: 'alert', text: st.err }));
      root.appendChild(wrap);
    }
    setBar(function () { st.ret = false; go('shot', SHOTS.length - 1); }, open.length ? '' : 'Fotos absenden', function () {
      if (missing().length) return;
      if (unchecked && !st.noPersons) { st.err = 'Bitte erst den Haken setzen.'; render(); return; }
      st.end = new Date();
      if (window.PORTAL_LIVE) {
        var fl = fileList();
        window.PORTAL_LIVE.sendeFotos(fl, reportText(fl), { beginn: period(fl).from.toISOString(), ende: period(fl).to.toISOString(), km: kmRead(), reifen: tiresRead(), anzahl: fl.length })
          .then(function () { go('done'); });
        return;
      }
      go('done');
    });
  }

  function tiresRead() { return list('reif').map(function (p) { return p.tire; }).filter(Boolean).join(' · '); }
  function kmRead() { var p = list('lau')[0]; return p && p.km ? Number(p.km).toLocaleString('de-DE') + ' km' : ''; }
  function reportText(files) {
    var km = kmRead(), z = period(files), tag = dmy(z.from);
    return ['Besichtigung', '', 'Fall: ' + st.c.name + ', ' + st.c.kennz, 'Standort: ' + st.c.standort, 'Datum: ' + tag,
      'Beginn: ' + hm(z.from) + ' Uhr', 'Ende: ' + hm(z.to) + ' Uhr',
      'Zeiten: ' + (z.taken ? 'Aufnahmezeiten der Fotos (früheste bis späteste Aufnahme)' : 'Zeitpunkt des Hochladens, die Fotos enthalten keine Aufnahmezeit'),
      'Hochgeladen: ' + dmy(st.end) + ', ' + hm(st.end) + ' Uhr',
      'Fotos: ' + files.length].concat(km ? ['Kilometerstand (automatisch abgelesen, bitte am Foto prüfen): ' + km] : [])
      .concat(tiresRead() ? ['Reifen (automatisch abgelesen, bitte am Foto prüfen): ' + tiresRead()] : [])
      .concat(['', 'Dateien:']).concat(files.map(function (f) {
        var wann = f.photo.taken ? 'aufgenommen ' + (dmy(f.photo.at) !== tag ? dmy(f.photo.at) + ', ' : '') + hm(f.photo.at) + ' Uhr' : 'ohne Aufnahmezeit';
        return '  ' + f.name + '  (' + wann + ', ' + (f.photo.check === 'ok' ? 'automatisch geprüft' : f.photo.hand ? 'von Hand zugeordnet' : f.photo.check === 'forced' ? 'von Hand bestätigt' : 'nicht geprüft') + ')';
      })).join('\r\n');
  }

  function viewDone() {
    var files = fileList(), docs = window.__portal && window.__portal.docs ? window.__portal.docs() : [];
    root.appendChild(h('header', {}, [
      h('div', { cls: 'done-mark', 'aria-hidden': 'true', text: '✓' }),
      h('h1', { text: 'Vielen Dank, die Fotos sind angekommen.', style: 'margin-top:14px' }),
      h('p', { text: files.length + ' Fotos · ' + dmy(period(files).from) + ', ' + hm(period(files).from) + ' bis ' + hm(period(files).to) + ' Uhr' })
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
    var vt = document.getElementById('view-team'); if (vt) vt.classList.toggle('hero', st.screen === 'brief');
    ({ brief: viewBrief, shot: viewShot, review: viewReview, done: viewDone, bulk: viewBulk, assign: viewAssign })[st.screen]();
    var prog = document.getElementById('team-progress'), inShot = st.screen === 'shot';
    prog.hidden = !inShot;
    if (inShot) {
      document.getElementById('team-progress-text').textContent = 'Foto ' + (st.idx + 1) + ' von ' + SHOTS.length + (required(SHOTS[st.idx]) ? '' : ' · falls vorhanden');
      var dots = document.getElementById('team-dots'); dots.textContent = '';
      SHOTS.forEach(function (s, i) { dots.appendChild(h('i', { cls: i < st.idx || list(s.id).length ? 'on' : i === st.idx ? 'now' : '' })); });
    }
  }
  function reset() {
    stopTimer();
    ALL.forEach(function (s) { list(s.id).forEach(function (p) { URL.revokeObjectURL(p.url); }); });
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
    var jobs = SHOTS.filter(function (s) { return s.id !== 'rs' && (s.id !== 'vor' || st.c.vorschaden === 'ja'); });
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
  window.__team = { init: init, render: render, demo: demo, judge: judge, seenView: seenView, slotFor: slotFor, moveTo: moveTo, helligkeit: helligkeit, zuDunkel: zuDunkel, shotTime: shotTime, period: period, bulk: bulk, missing: missing, shots: SHOTS, sampler: function () { return sampler; },
    files: function () { return fileList().map(function (f) { return f.name; }); }, state: function () { return st; }, report: function () { return reportText(fileList()); } };
})();
