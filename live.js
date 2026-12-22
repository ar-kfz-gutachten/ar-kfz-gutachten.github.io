/* Verbindung des Portals zum Speicher (Supabase). Nur aktiv, wenn konfig.js geladen ist.
   In der Vorschau (ohne konfig.js) macht diese Datei nichts. */
(function () {
  'use strict';
  var K = window.PORTAL_KONFIG;
  if (!K || !K.url) return;

  var token = '';
  try { token = (new URLSearchParams(location.search).get('f') || '').trim(); } catch (x) {}
  var FN = K.url + '/functions/v1/portal';
  var fallVomServer = null, fortschrittTimer = null, letzterSchritt = '';

  function ruf(body) {
    body.token = token;
    return fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { j.http = r.status; return j; }); });
  }
  function pfadUrl(pfad) { return pfad.split('/').map(encodeURIComponent).join('/'); }
  function ladeHoch(datei, blob, versuch) {
    var h = { 'Content-Type': blob.type || 'application/octet-stream', 'x-upsert': 'true', 'cache-control': 'max-age=3600' };
    if (K.key) { h.apikey = K.key; }
    return fetch(K.url + '/storage/v1/object/upload/sign/faelle/' + pfadUrl(datei.pfad) + '?token=' + encodeURIComponent(datei.uploadToken), { method: 'PUT', headers: h, body: blob })
      .then(function (r) { if (!r.ok) throw new Error('upload ' + r.status); })
      .catch(function (e) {
        if ((versuch || 1) >= 3) throw e;
        return new Promise(function (ok) { setTimeout(ok, 1200 * (versuch || 1)); }).then(function () { return ladeHoch(datei, blob, (versuch || 1) + 1); });
      });
  }
  function dataUrlBlob(u) {
    var p = u.split(','), bin = atob(p[1]), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: (/data:([^;]+)/.exec(p[0]) || [])[1] || 'image/jpeg' });
  }
  function ascii(n) {
    return String(n).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'Ae').replace(/Ö/g, 'Oe').replace(/Ü/g, 'Ue').replace(/ß/g, 'ss')
      .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 ._-]/g, '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- Übertragungs-Anzeige ---------- */
  var veil = null;
  function zeige(titel, text, knopf, beiKlick, anteil, zweit) {
    if (!veil) {
      var st = document.createElement('style');
      st.textContent = '.lv{position:fixed;inset:0;z-index:999;background:#f2efe9;display:flex;align-items:center;justify-content:center;padding:24px}' +
        '.lv div.in{max-width:440px;width:100%;text-align:center;font-family:Inter,system-ui,sans-serif;color:#17181b}' +
        '.lv h1{font-family:"Playfair Display",Georgia,serif;font-size:28px;line-height:1.2;margin:0 0 12px}' +
        '.lv p{font-size:19px;line-height:1.5;margin:0 0 18px;color:#5d5a55}' +
        '.lv .bal{height:10px;border-radius:5px;background:#e3ddd1;overflow:hidden;margin:0 0 18px}.lv .bal i{display:block;height:100%;background:#17181b;width:0;transition:width .3s}' +
        '.lv button{font:600 20px Inter,system-ui,sans-serif;min-height:60px;width:100%;border:0;border-radius:8px;background:#17181b;color:#fff;padding:0 20px}' +
        '.lv button.zweit{margin-top:10px;background:#fff;color:#17181b;border:1px solid #17181b}.lv button[hidden]{display:none}' +
        'body.live .preview{display:none!important}body.live #view-kunde .forhim #restart,body.live #view-kunde .forhim #dlNote{display:none}';
      document.head.appendChild(st);
      veil = document.createElement('div'); veil.className = 'lv'; veil.setAttribute('role', 'alert');
      veil.innerHTML = '<div class="in"><h1></h1><p></p><div class="bal"><i></i></div><button type="button"></button><button type="button" class="zweit"></button></div>';
      document.body.appendChild(veil);
    }
    veil.hidden = false;
    veil.querySelector('h1').textContent = titel;
    veil.querySelector('p').textContent = text || '';
    var bal = veil.querySelector('.bal'); bal.hidden = anteil == null; if (anteil != null) bal.firstChild.style.width = Math.round(anteil * 100) + '%';
    var b = veil.querySelector('button'); b.hidden = !knopf; b.textContent = knopf || ''; b.onclick = beiKlick || null;
    var z = veil.querySelector('button.zweit'); z.hidden = !zweit; z.textContent = zweit ? zweit[0] : ''; z.onclick = zweit ? zweit[1] : null;
  }
  function weg() { if (veil) veil.hidden = true; }

  /* Lädt alle Dateien hoch und meldet danach den Abschluss. Klappt eine einzelne Datei nicht, laufen die anderen weiter;
     am Ende steht, welche Fotos fehlen. Schon übertragene Dateien bleiben erhalten, ein neuer Versuch schickt nur die fehlenden. */
  function sende(dateien, abschluss, titel) {
    return new Promise(function (fertig) {
      var hochgeladen = {};   // name -> Eintrag vom Server
      function einmal(ziel, d, versuch) {     // eine Datei, bis zu 3 Versuche
        return ladeHoch(ziel, d.blob).catch(function (e) {
          if (versuch >= 3) throw e;
          return new Promise(function (r) { setTimeout(r, 1200 * versuch); }).then(function () { return einmal(ziel, d, versuch + 1); });
        });
      }
      function abschliessen(liste) {
        return abschluss(liste).then(function (a) { if (!a.ok) throw new Error(a.fehler || 'abschluss'); weg(); fertig(a); });
      }
      function lauf() {
        zeige(titel, 'Bitte lassen Sie diese Seite geöffnet.', '', null, 0.02);
        var offen = dateien.filter(function (d) { return !hochgeladen[d.name]; });
        var teile = []; for (var i = 0; i < offen.length; i += 20) teile.push(offen.slice(i, i + 20));
        var kette = Promise.resolve(), fehlerServer = null;
        teile.forEach(function (teil) {
          kette = kette.then(function () {
            return ruf({ aktion: 'upload', dateien: teil.map(function (d) { return { art: d.art, name: d.name }; }) }).then(function (a) {
              if (!a.ok) throw new Error(a.fehler || 'upload');
              var k = Promise.resolve();
              a.dateien.forEach(function (ziel, idx) {
                k = k.then(function () { return einmal(ziel, teil[idx], 1); }).then(function () {
                  hochgeladen[teil[idx].name] = { art: ziel.art, name: ziel.name, pfad: ziel.pfad, pruefung: teil[idx].pruefung || null };
                  var n = Object.keys(hochgeladen).length;
                  zeige(titel, n + ' von ' + dateien.length + ' übertragen. Bitte lassen Sie diese Seite geöffnet.', '', null, n / (dateien.length + 1));
                }, function () { /* diese Datei fehlt, die anderen laufen weiter */ });
              });
              return k;
            }).catch(function (e) { fehlerServer = e; });     // dieser Teil fehlt, der nächste läuft weiter
          });
        });
        kette.then(function () {
          var fehlen = dateien.filter(function (d) { return !hochgeladen[d.name]; });
          if (fehlerServer && /abgeschlossen/.test(String(fehlerServer.message))) throw fehlerServer;
          if (!fehlen.length) return abschliessen(dateien.map(function (d) { return hochgeladen[d.name]; }));
          var nurFotos = fehlen.every(function (d) { return !/_pdf$/.test(d.art); });   // Unterschriebenes darf nie fehlen
          var namen = fehlen.map(function (d) { return d.name.replace(/\.[a-z]+$/i, '').replace(/^\d+\s+/, ''); });
          zeige(fehlen.length === 1 ? '1 Foto konnte nicht übertragen werden' : fehlen.length + ' Dateien konnten nicht übertragen werden',
            (dateien.length - fehlen.length) + ' von ' + dateien.length + ' sind angekommen und bleiben gespeichert. Es fehlt: ' + namen.slice(0, 8).join(', ') + (namen.length > 8 ? ' und ' + (namen.length - 8) + ' weitere' : '') + '. Bitte prüfen Sie Ihr Internet und versuchen Sie es noch einmal.',
            'Noch einmal versuchen', lauf, null,
            nurFotos ? [fehlen.length === 1 ? 'Ohne dieses Foto abschließen' : 'Ohne diese Fotos abschließen', function () {
              zeige(titel, 'Einen Moment bitte …', '', null, 0.95);
              abschliessen(dateien.map(function (d) { return hochgeladen[d.name]; }).filter(Boolean)).catch(fehler);
            }] : null);
        }).catch(fehler);
        function fehler(e) {
          var abgeschlossen = /abgeschlossen/.test(String(e && e.message));
          zeige(abgeschlossen ? 'Dieser Vorgang ist abgeschlossen' : 'Das hat noch nicht geklappt',
            abgeschlossen ? 'Bitte rufen Sie uns an: 0173 8522037.' : 'Ihre Angaben sind nicht verloren. Bitte prüfen Sie Ihr Internet und tippen Sie auf den Knopf.',
            abgeschlossen ? '' : 'Noch einmal versuchen', lauf, null);
        }
      }
      lauf();
    });
  }

  /* ---------- Prüfung der Fotos über den Server ---------- */
  function klein(blob, max) {
    return new Promise(function (ok, nein) {
      var url = URL.createObjectURL(blob), img = new Image();
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', 0.8).split(',')[1]);
      };
      img.onerror = function () { URL.revokeObjectURL(url); nein(new Error('bild')); };
      img.src = url;
    });
  }
  var geladen = token ? ruf({ aktion: 'laden' }) : Promise.resolve({ ok: false, http: 404 });
  var pruefer = {
    limits: function () { return Promise.resolve({ images: true }); },
    json: function (prompt, opt) {
      var m = /Erwartetes Motiv: "([^"]+)"/.exec(prompt);
      var body = m ? { aktion: 'pruefen', art: 'foto', motiv: m[1] } : { aktion: 'pruefen', art: 'schein' };
      return klein(opt.images[0], m ? 1400 : 1700).then(function (b64) { body.bild = b64; return ruf(body); }).then(function (a) {
        if (a.ok && a.verfuegbar && a.ergebnis) return a.ergebnis;
        var e = new Error('Prüfung nicht verfügbar'); if (a.ok && a.dauerhaft) e.code = 'sampling_disabled'; throw e;
      });
    }
  };
  var speichern = {
    save: function (o) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(o.data); a.download = o.filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000);
      return Promise.resolve();
    }
  };
  window.claude = {
    use: function (name) {
      if (name === 'downloads') return Promise.resolve(speichern);
      if (name === 'sample') return geladen.then(function (l) { if (l.ok && l.pruefung) return pruefer; throw new Error('aus'); });
      return Promise.reject(new Error('unbekannt'));
    }
  };

  /* Büro: Ist auf diesem Gerät jemand im Büro-Bereich angemeldet, führt das Logo oben links zurück zur Übersicht. Für Kunden bleibt es ein Bild. */
  (function () {
    var buero = false;
    try { for (var i = 0; i < localStorage.length; i++) if (/^sb-.*-auth-token$/.test(localStorage.key(i))) buero = true; } catch (e) { buero = false; }
    if (!buero) return;
    function heim() {
      var s = window.__team && window.__team.state ? window.__team.state() : null;
      if ((s && s.screen === 'done') || window.confirm('Zurück zur Übersicht? Was noch nicht abgesendet ist, geht verloren.')) location.href = 'buero.html';
    }
    Array.prototype.forEach.call(document.querySelectorAll('.brand'), function (b) {
      b.style.cursor = 'pointer'; b.setAttribute('role', 'link'); b.tabIndex = 0; b.title = 'Zur Übersicht (Büro)';
      b.addEventListener('click', heim);
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter') heim(); });
    });
  })();

  window.PORTAL_LIVE = {
    fall: function () { return fallVomServer || { name: '', kennz: '', standort: '–', vorschaden: '' }; },
    sendeFragebogen: function (d, docs, fotos) {
      var daten = {}; Object.keys(d).forEach(function (k) { if (k !== 'sigFragebogen' && k !== 'sigVollmacht') daten[k] = d[k]; });
      var dateien = docs.map(function (x) { return { art: /^Vollmacht/.test(x.name) ? 'vollmacht_pdf' : 'fragebogen_pdf', name: ascii(x.name), blob: x.blob }; });
      [['scheinVorn', 'schein_vorn', 'Fahrzeugschein vorn.jpg'], ['scheinHinten', 'schein_hinten', 'Fahrzeugschein hinten.jpg']].forEach(function (s) {
        var ph = fotos[s[0]];
        if (ph && ph.data && ph.status !== 'bad') dateien.push({ art: s[1], name: s[2], blob: dataUrlBlob(ph.data), pruefung: ph.status === 'ok' ? 'ok' : ph.status === 'forced' ? 'forced' : 'none' });
      });
      return sende(dateien, function (liste) { return ruf({ aktion: 'fragebogen', daten: daten, dateien: liste }); }, 'Ihre Unterlagen werden übertragen');
    },
    sendeFotos: function (files, bericht, besichtigung) {
      var dateien = files.map(function (f) { return { art: 'foto', name: f.name, blob: f.photo.blob, pruefung: f.photo.check }; });
      dateien.push({ art: 'besichtigung', name: 'Besichtigung.txt', blob: new Blob([bericht], { type: 'text/plain' }) });
      return sende(dateien, function (liste) { return ruf({ aktion: 'fotos', besichtigung: besichtigung, dateien: liste }); }, 'Ihre Fotos werden übertragen');
    },
    /* Meldet dem Büro, wo der Kunde gerade ist. Fehler dabei sind egal. */
    fortschritt: function (text) {
      clearTimeout(fortschrittTimer);
      fortschrittTimer = setTimeout(function () { if (text !== letzterSchritt) { letzterSchritt = text; ruf({ aktion: 'fortschritt', schritt: text }).catch(function () {}); } }, 600);
    },
    sendeVollmacht: function (d, docs) {
      var dateien = docs.filter(function (x) { return /^Vollmacht/.test(x.name); }).map(function (x) { return { art: 'vollmacht_pdf', name: ascii(x.name), blob: x.blob }; });
      return sende(dateien, function (liste) { return ruf({ aktion: 'vollmacht', dateien: liste }); }, 'Ihre Vollmacht wird übertragen').then(function () {
        zeige('Vielen Dank, die Vollmacht ist angekommen', 'Der Rechtsanwalt kümmert sich jetzt um alles Weitere. Sie können diese Seite schließen.', '', null, null);
      });
    },
    uebersetze: function (sprache, texte) { return ruf({ aktion: 'uebersetzen', sprache: sprache, texte: texte }).then(function (a) { return a.ok && a.texte ? a.texte : null; }, function () { return null; }); },
    nachDeutsch: function (texte) { return ruf({ aktion: 'uebersetzen', nachDeutsch: true, texte: texte }).then(function (a) { return a.ok && a.texte ? a.texte : null; }, function () { return null; }); },
    /* Alle Fotos gemeinsam einordnen lassen: liefert je Foto die Kategorie (vl, hr, ueb, det …) oder null */
    sortieren: function (blobs) {
      return Promise.all(blobs.map(function (b) { return klein(b, 900); })).then(function (b64) {
        return ruf({ aktion: 'sortieren', bilder: b64.map(function (x, i) { return { id: String(i), b64: x }; }) });
      }).then(function (a) {
        if (!a.ok || !a.verfuegbar || !Array.isArray(a.zuordnung) || !a.zuordnung.length) return null;
        var k = {}; a.zuordnung.forEach(function (z) { k[z.id] = z.kat; });
        return blobs.map(function (_, i) { return k[String(i)] || 'unklar'; });
      }, function () { return null; });
    },
    widerruf: function () { return ruf({ aktion: 'widerruf' }).then(function (a) { return !!a.ok; }, function () { return false; }); }
  };

  /* ---------- Beim Öffnen: Link prüfen und an die richtige Stelle springen ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    document.body.classList.add('live');
    var h2 = document.querySelector('#view-kunde .forhim h2'); if (h2) h2.textContent = 'Ihre Unterlagen zum Speichern';
    zeige('Einen Moment bitte', 'Die Seite wird geladen.', '', null, null);
    geladen.then(function (l) {
      if (!l.ok) {
        zeige(l.http === 404 ? 'Dieser Link ist nicht gültig' : 'Die Seite ist gerade nicht erreichbar',
          l.http === 404 ? 'Bitte öffnen Sie den Link aus unserer Nachricht noch einmal. Oder rufen Sie uns an: 0173 8522037.' : 'Bitte versuchen Sie es in ein paar Minuten noch einmal.',
          l.http === 404 ? '' : 'Neu laden', function () { location.reload(); }, null);
        return;
      }
      if (l.status === 'abgeschlossen' || l.status === 'widerrufen') { zeige('Dieser Vorgang ist abgeschlossen', 'Fragen? Mobil 0173 8522037 oder info@ar-kfz-gutachten.de', '', null, null); return; }
      if (/^#vollmacht$/.test(location.hash)) {
        if (!l.fragebogen) { weg(); return; }                       // ohne Fragebogen: normal von vorn
        if (l.vollmacht) { zeige('Die Vollmacht liegt uns schon vor', 'Vielen Dank. Sie müssen nichts weiter tun.', '', null, null); return; }
        window.__portal.nurVollmacht(l.fall); weg(); return;
      }
      if (l.fragebogen && l.fotos) { zeige('Vielen Dank, alles ist angekommen', 'Ihre Unterlagen und Fotos liegen uns vor. Wir melden uns bei Ihnen.', '', null, null); return; }
      if (l.fragebogen) { fallVomServer = l.fall; window.__portal.setMode(true, true); }
      weg();
    }, function () {
      zeige('Keine Verbindung', 'Bitte prüfen Sie Ihr Internet.', 'Neu laden', function () { location.reload(); }, null);
    });
  });
})();
