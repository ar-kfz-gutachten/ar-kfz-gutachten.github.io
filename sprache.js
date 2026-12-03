/* Sprachwahl für Kunden. Nur im echten Portal aktiv (braucht den Server zum Übersetzen).
   Die Seite bleibt auf Deutsch geschrieben; sichtbare Texte werden beim Anzeigen ersetzt und gemerkt. */
(function () {
  'use strict';
  var L = window.PORTAL_LIVE; if (!L || !L.uebersetze) return;
  var SPR = [['de', 'Deutsch'], ['en', 'English'], ['tr', 'Türkçe'], ['ar', 'العربية'], ['ru', 'Русский'], ['uk', 'Українська'], ['sq', 'Shqip'], ['so', 'Soomaali']];
  var NAME = { en: 'Englisch', tr: 'Türkisch', ar: 'Arabisch', ru: 'Russisch', uk: 'Ukrainisch', sq: 'Albanisch', so: 'Somali' };
  var lang = 'de', dict = {}, orig = new WeakMap(), gesetzt = new WeakMap(), phOrig = new WeakMap(), queue = {}, offen = {}, versuche = {}, timer = null;
  function lade(l) { try { return JSON.parse(localStorage.getItem('portal-woerter-' + l) || '{}'); } catch (x) { return {}; } }
  function merke() { try { localStorage.setItem('portal-woerter-' + lang, JSON.stringify(dict)); } catch (x) {} }

  /* Eingaben des Kunden und Zahlen werden vor dem Übersetzen durch Platzhalter ersetzt: Sie gehen nicht an den Übersetzer. */
  var FELDER = ['name', 'fahrer', 'kennz', 'kennzGegner', 'telefon', 'iban', 'standort', 'unfallort', 'versGegner', 'schadennr', 'zeugen', 'bank', 'vertragsnr', 'vorschadenWo', 'schilderung', 'polizei', 'rsDetails'];
  function werte() {
    var d = {}, out = []; try { d = window.__portal.collect(); } catch (x) {}
    FELDER.forEach(function (k) { var v = String(d[k] || '').trim(); if (v.length >= 3 && out.indexOf(v) < 0) out.push(v); });
    return out.sort(function (a, b) { return b.length - a.length; }).slice(0, 26);
  }
  function mask(s) {
    var toks = [], t = s, n = 0;
    werte().forEach(function (v, i) { if (t.indexOf(v) > -1) { var k = '⟦' + String.fromCharCode(65 + i) + '⟧'; t = t.split(v).join(k); toks.push([k, v]); } });
    t = t.replace(/\d+(?:[.,:]\d+)*/g, function (m) { var k = '⟦' + (n++) + '⟧'; toks.push([k, m]); return k; });
    return { key: t, toks: toks };
  }
  function unmask(t, toks) { toks.forEach(function (p) { t = t.split(p[0]).join(p[1]); }); return t; }
  function lohnt(s) { return /[A-Za-zÄÖÜäöüß]{2}/.test(s); }
  function aus(n) {
    for (var e = n.nodeType === 1 ? n : n.parentNode; e && e.nodeType === 1; e = e.parentNode) {
      var t = e.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'TEXTAREA' || t === 'CODE' || e.hasAttribute('data-nt') || e.classList.contains('plate') || e.classList.contains('mono') || e.classList.contains('sprachen') || e.classList.contains('brand')) return true;
    }
    return false;
  }
  function fuer(de) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(de), mk = mask(m[2]), tr = dict[mk.key];
    if (tr == null) { if (!offen[mk.key]) { queue[mk.key] = 1; plane(); } return null; }
    return m[1] + unmask(tr, mk.toks) + m[3];
  }
  function knoten(n) {
    if (aus(n)) return;
    var cur = n.nodeValue;
    if (gesetzt.get(n) !== cur) orig.set(n, cur);
    var de = orig.get(n); if (de == null || !lohnt(de)) return;
    var ziel = lang === 'de' ? de : fuer(de);
    if (ziel != null && cur !== ziel) { gesetzt.set(n, ziel); n.nodeValue = ziel; }
  }
  function platzhalter(e) {
    if (aus(e)) return;
    var cur = e.getAttribute('placeholder'); if (!cur) return;
    if (e.__phGesetzt !== cur) phOrig.set(e, cur);
    var de = phOrig.get(e); if (!de || !lohnt(de)) return;
    var ziel = lang === 'de' ? de : fuer(de);
    if (ziel != null && cur !== ziel) { e.__phGesetzt = ziel; e.setAttribute('placeholder', ziel); }
  }
  function alles(root) {
    if (root.nodeType === 3) { knoten(root); return; }
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, liste = [];
    while ((n = w.nextNode())) liste.push(n);
    liste.forEach(knoten);
    if (root.hasAttribute && root.hasAttribute('placeholder')) platzhalter(root);
    Array.prototype.forEach.call(root.querySelectorAll('[placeholder]'), platzhalter);
  }
  function plane() { if (!timer) timer = setTimeout(hole, 150); }
  function hole() {
    timer = null;
    var keys = Object.keys(queue).slice(0, 30); if (!keys.length || lang === 'de') { queue = {}; return; }
    keys.forEach(function (k) { delete queue[k]; offen[k] = 1; });
    var fuerSprache = lang;
    L.uebersetze(fuerSprache, keys).then(function (res) {
      keys.forEach(function (k, i) {
        if (fuerSprache !== lang) return;
        if (res && typeof res[i] === 'string' && res[i]) { dict[k] = res[i]; delete offen[k]; }
        else { versuche[k] = (versuche[k] || 0) + 1; if (versuche[k] < 3) { delete offen[k]; queue[k] = 1; } }   // später noch einmal
      });
      if (fuerSprache === lang) { merke(); alles(document.body); }
      if (Object.keys(queue).length) plane();
    });
  }
  function setze(l) {
    lang = NAME[l] ? l : 'de'; dict = lang === 'de' ? {} : lade(lang); queue = {}; offen = {}; versuche = {};
    try { localStorage.setItem('portal-sprache', lang); } catch (x) {}
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    Array.prototype.forEach.call(document.querySelectorAll('.sprachen button'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === lang)); });
    alles(document.body);
  }

  /* Auswahl oben auf der Startseite und über der Foto-Strecke */
  function leiste() {
    var box = document.createElement('div'); box.className = 'sprachen'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Sprache / Language');
    SPR.forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = s[1]; b.lang = s[0]; b.setAttribute('data-l', s[0]); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { setze(s[0]); });
      box.appendChild(b);
    });
    return box;
  }
  var start = document.querySelector('#view-kunde .step[data-step="0"]');
  if (start) {
    var hinweis = document.createElement('p'); hinweis.className = 'small'; hinweis.style.margin = '-8px 0 18px';
    hinweis.textContent = 'Sie dürfen alle Antworten in Ihrer Sprache schreiben. Wir übersetzen sie ins Deutsche.';
    start.insertBefore(hinweis, start.firstChild); start.insertBefore(leiste(), start.firstChild);
  }

  /* Freitexte des Kunden vor dem Absenden ins Deutsche bringen, damit Gutachter und Anwalt sie lesen können */
  window.PORTAL_SPRACHE = {
    code: function () { return lang; },
    setze: setze,
    deutsch: function (d) {
      var fremd = function (v) { return /[^\u0000-ɏḀ-ỿ -⁯€]/.test(v); };
      var frei = ['schilderung', 'vorschadenWo', 'zeugen', 'polizei', 'rsDetails'], ort = ['unfallort', 'standort'];
      var keys = frei.concat(ort).filter(function (k) {
        var v = String(d[k] || '').trim(); return v && (fremd(v) || (lang !== 'de' && frei.indexOf(k) > -1));
      });
      var out = lang !== 'de' ? { sprache: NAME[lang] || lang } : keys.length ? { sprache: 'nicht Deutsch' } : {};
      if (!keys.length) return Promise.resolve(out);
      return L.nachDeutsch(keys.map(function (k) { return String(d[k]); })).then(function (res) {
        if (res) keys.forEach(function (k, i) { if (typeof res[i] === 'string' && res[i].trim()) out[k] = res[i].trim() + (k === 'schilderung' ? ' [automatisch übersetzt' + (NAME[lang] ? ' aus: ' + NAME[lang] : '') + ']' : ''); });
        return out;
      });
    }
  };

  var mo = new MutationObserver(function (liste) {
    liste.forEach(function (r) {
      if (r.type === 'characterData') knoten(r.target);
      else if (r.type === 'attributes') platzhalter(r.target);
      else Array.prototype.forEach.call(r.addedNodes, alles);
    });
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder'] });
  var gewaehlt = 'de'; try { gewaehlt = localStorage.getItem('portal-sprache') || 'de'; } catch (x) {}
  setze(gewaehlt);
})();
