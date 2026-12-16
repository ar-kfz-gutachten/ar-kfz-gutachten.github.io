/* Sprachwahl für Kunden. Nur im echten Portal aktiv (braucht den Server zum Übersetzen).
   Die Seite bleibt auf Deutsch geschrieben; sichtbare Texte werden beim Anzeigen ersetzt und gemerkt. */
(function () {
  'use strict';
  var L = window.PORTAL_LIVE; if (!L || !L.uebersetze) return;
  var SPR = [['de', 'Deutsch'], ['en', 'English'], ['tr', 'Türkçe'], ['ar', 'العربية'], ['ru', 'Русский'], ['uk', 'Українська'], ['sq', 'Shqip'], ['so', 'Soomaali']];
  var NAME = { du: 'Deutsch (Du-Form)', en: 'Englisch', tr: 'Türkisch', ar: 'Arabisch', ru: 'Russisch', uk: 'Ukrainisch', sq: 'Albanisch', so: 'Somali' };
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
    if (lang !== 'du') { try { localStorage.setItem('portal-sprache', lang); } catch (x) {} }   // Du-Form gilt nur für den Mitarbeiter-Link
    document.documentElement.lang = lang === 'du' ? 'de' : lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    Array.prototype.forEach.call(document.querySelectorAll('.sprachen button[data-l]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-l') === (lang === 'du' ? 'de' : lang))); });
    Array.prototype.forEach.call(document.querySelectorAll('.sw-name'), function (e) { var n = SPR.filter(function (x) { return x[0] === (lang === 'du' ? 'de' : lang); })[0]; e.textContent = n ? n[1] : 'Deutsch'; });
    if (hinweisEl) hinweisEl.hidden = lang === 'de' || lang === 'du';
    alles(document.body);
  }

  /* Kleiner Sprach-Knopf oben rechts (Weltkugel + Sprache), die Liste klappt erst beim Antippen auf */
  function wahl() {
    var box = document.createElement('div'); box.className = 'sprachen sprachwahl'; box.setAttribute('data-nt', '');
    var knopf = document.createElement('button'); knopf.type = 'button'; knopf.className = 'sw-knopf';
    knopf.setAttribute('aria-haspopup', 'true'); knopf.setAttribute('aria-expanded', 'false'); knopf.setAttribute('aria-label', 'Sprache / Language');
    knopf.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg><span class="sw-name">Deutsch</span><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>';
    var liste = document.createElement('div'); liste.className = 'sw-liste'; liste.hidden = true;
    function zu() { liste.hidden = true; knopf.setAttribute('aria-expanded', 'false'); }
    knopf.addEventListener('click', function (e) { e.stopPropagation(); liste.hidden = !liste.hidden; knopf.setAttribute('aria-expanded', String(!liste.hidden)); });
    SPR.forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = s[1]; b.lang = s[0]; b.setAttribute('data-l', s[0]); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { setze(s[0]); zu(); });
      liste.appendChild(b);
    });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) zu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zu(); });
    box.appendChild(knopf); box.appendChild(liste);
    return box;
  }
  var hinweisEl = null;
  var kopf = document.querySelector('#view-kunde .top-in');
  if (kopf) kopf.appendChild(wahl());
  var start = document.querySelector('#view-kunde .step[data-step="0"]');
  if (start) {
    hinweisEl = document.createElement('p'); hinweisEl.className = 'small'; hinweisEl.style.margin = '0 0 14px'; hinweisEl.hidden = true;
    hinweisEl.textContent = 'Sie dürfen alle Antworten in Ihrer Sprache schreiben. Wir übersetzen sie ins Deutsche.';
    start.insertBefore(hinweisEl, start.firstChild);
  }

  /* Freitexte des Kunden vor dem Absenden ins Deutsche bringen, damit Gutachter und Anwalt sie lesen können */
  window.PORTAL_SPRACHE = {
    code: function () { return lang; },
    setze: setze,
    deutsch: function (d) {
      var fremd = function (v) { return /[^\u0000-ɏḀ-ỿ -⁯€]/.test(v); };
      var frei = ['schilderung', 'vorschadenWo', 'zeugen', 'polizei', 'rsDetails'], ort = ['unfallort', 'standort'];
      var deutsch = lang === 'de' || lang === 'du';
      var keys = frei.concat(ort).filter(function (k) {
        var v = String(d[k] || '').trim(); return v && (fremd(v) || (!deutsch && frei.indexOf(k) > -1));
      });
      var out = !deutsch ? { sprache: NAME[lang] || lang } : keys.length ? { sprache: 'nicht Deutsch' } : {};
      if (!keys.length) return Promise.resolve(out);
      return L.nachDeutsch(keys.map(function (k) { return String(d[k]); })).then(function (res) {
        if (res) keys.forEach(function (k, i) { if (typeof res[i] === 'string' && res[i].trim()) out[k] = res[i].trim() + (k === 'schilderung' ? ' [automatisch übersetzt' + (!deutsch && NAME[lang] ? ' aus: ' + NAME[lang] : '') + ']' : ''); });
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
  try { if (new URLSearchParams(location.search).get('du') === '1' && gewaehlt === 'de') gewaehlt = 'du'; } catch (x) {}   // Link für Mitarbeiter: Du-Form
  setze(gewaehlt);
})();
