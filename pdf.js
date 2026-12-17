/* Erzeugt die beiden PDFs aus den Formulardaten.
   Laeuft im Browser (window.PORTAL_PDF) und in Node (module.exports) mit derselben jsPDF-Version. */
(function (root) {
  'use strict';

  var NAVY = [23, 24, 27];
  var INK = [23, 24, 27];
  var GREY = [100, 96, 90];
  var FIELD_BG = [248, 246, 242];
  var FIELD_LINE = [203, 196, 183];
  var ML = 15, MR = 15, PW = 210, PH = 297, CW = PW - ML - MR;
  var MM = 0.3528; // 1 pt in mm

  function lh(size, f) { return size * MM * (f || 1.25); }

  function setFont(doc, style, size, color) {
    doc.setFont('helvetica', style || 'normal');
    doc.setFontSize(size);
    var c = color || INK;
    doc.setTextColor(c[0], c[1], c[2]);
  }

  /* Absatz mit Umbruch; gibt die neue y-Position zurueck */
  function para(doc, text, x, y, w, size, opt) {
    opt = opt || {};
    setFont(doc, opt.style, size, opt.color);
    var lines = doc.splitTextToSize(String(text), w);
    var step = lh(size, opt.lead);
    for (var i = 0; i < lines.length; i++) {
      var last = i === lines.length - 1;
      if (opt.justify && !last && lines[i].indexOf(' ') > -1) {
        justifyLine(doc, lines[i], x, y + i * step, w);
      } else {
        doc.text(lines[i], x, y + i * step);
      }
    }
    return y + lines.length * step;
  }

  /* Blocksatz von Hand: verteilt den Restplatz auf die Wortzwischenraeume */
  function justifyLine(doc, line, x, y, w) {
    var words = line.trim().split(/\s+/);
    if (words.length < 2) { doc.text(line, x, y); return; }
    var total = 0, i;
    for (i = 0; i < words.length; i++) total += doc.getTextWidth(words[i]);
    var gap = (w - total) / (words.length - 1);
    var normal = doc.getTextWidth(' ');
    if (gap > normal * 4) { doc.text(line, x, y); return; }
    var cx = x;
    for (i = 0; i < words.length; i++) {
      doc.text(words[i], cx, y);
      cx += doc.getTextWidth(words[i]) + gap;
    }
  }

  function paraHeight(doc, text, w, size, lead) {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(size);
    return doc.splitTextToSize(String(text), w).length * lh(size, lead);
  }

  function sectionBar(doc, y, title) {
    doc.setFillColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.rect(ML, y, CW, 6.5, 'F');
    setFont(doc, 'bold', 10, [255, 255, 255]);
    doc.text(title, ML + 2.5, y + 4.6);
    return y + 6.5 + 3.5;
  }

  /* Beschriftetes Feld; Hoehe waechst mit dem Inhalt. Gibt die Unterkante zurueck. */
  function field(doc, x, y, w, label, value, minLines) {
    setFont(doc, 'normal', 7.5, GREY);
    doc.text(label, x, y);
    var top = y + 1.3;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    var lines = doc.splitTextToSize(value ? String(value) : '', w - 4);
    var n = Math.max(lines.length, minLines || 1);
    var h = n * lh(10, 1.2) + 2.6;
    doc.setFillColor(FIELD_BG[0], FIELD_BG[1], FIELD_BG[2]);
    doc.setDrawColor(FIELD_LINE[0], FIELD_LINE[1], FIELD_LINE[2]);
    doc.setLineWidth(0.2);
    doc.rect(x, top, w, h, 'FD');
    setFont(doc, 'normal', 10, INK);
    for (var i = 0; i < lines.length; i++) doc.text(lines[i], x + 2, top + 4.4 + i * lh(10, 1.2));
    return top + h;
  }

  function box(doc, x, y, checked) {
    doc.setDrawColor(NAVY[0], NAVY[1], NAVY[2]);
    doc.setLineWidth(0.3);
    doc.setFillColor(255, 255, 255);
    doc.rect(x, y - 3, 3.2, 3.2, 'FD');
    if (checked) {
      doc.setLineWidth(0.5);
      doc.line(x + 0.6, y - 2.4, x + 2.6, y - 0.4);
      doc.line(x + 2.6, y - 2.4, x + 0.6, y - 0.4);
    }
  }

  /* Zeile "Frage:  [ ] nein  [x] ja ..." ; gibt die x-Position hinter der letzten Option zurueck */
  function choiceRow(doc, y, label, options, selected, labelW) {
    setFont(doc, 'normal', 10, INK);
    doc.text(label, ML, y);
    var x = ML + (labelW || 52);
    for (var i = 0; i < options.length; i++) {
      box(doc, x, y, options[i].v === selected);
      setFont(doc, 'normal', 10, INK);
      doc.text(options[i].t, x + 4.6, y);
      x += 4.6 + doc.getTextWidth(options[i].t) + 7;
    }
    return x;
  }

  function checkPara(doc, y, text, checked, size) {
    box(doc, ML, y, checked);
    return para(doc, text, ML + 6, y, CW - 6, size || 9, { justify: true });
  }

  function footer(doc, d, title) {
    var n = doc.getNumberOfPages();
    for (var p = 1; p <= n; p++) {
      doc.setPage(p);
      doc.setDrawColor(FIELD_LINE[0], FIELD_LINE[1], FIELD_LINE[2]);
      doc.setLineWidth(0.2);
      doc.line(ML, PH - 13, PW - MR, PH - 13);
      setFont(doc, 'normal', 7, GREY);
      doc.text(title + ' · Vorgang ' + (d.vorgang || '–') + ' · elektronisch unterschrieben am ' + d.datumText + ' um ' + d.zeitText + ' Uhr', ML, PH - 9);
      doc.text('Seite ' + p + ' von ' + n, PW - MR, PH - 9, { align: 'right' });
    }
  }

  // Für die Unterschriftszeile nur den Ort (ohne Straße und PLZ) und so klein, dass er nicht in das Datum läuft
  function nurOrt(t) {
    t = String(t || '').trim();
    var m = /\b\d{5}\s+([^,]+)/.exec(t); if (m) return m[1].trim();
    var teile = t.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    return teile.length ? teile[teile.length - 1].replace(/^\d{4,5}\s+/, '') : '';
  }
  function ortSchreiben(doc, d, x, y, breite, groesse) {
    var o = nurOrt(d.standort), g = groesse;
    while (g > 6.5 && doc.getTextWidth(o) * 1 > breite) { g -= 0.5; doc.setFontSize(g); }
    if (doc.getTextWidth(o) > breite) o = doc.splitTextToSize(o, breite)[0];
    doc.text(o, x, y); doc.setFontSize(groesse);
  }

  function signature(doc, d, y, sig, ortLabel) {
    var lineY = y + 22;
    if (sig) {
      try { doc.addImage(sig, 'PNG', ML + 98, y - 0.5, 55, 22); } catch (e) { /* ohne Bild weiter */ }
    }
    setFont(doc, 'normal', 10.5, INK);
    ortSchreiben(doc, d, ML + 1, lineY - 1.5, 46, 10.5);
    doc.text(d.datumText || '', ML + 56, lineY - 1.5);
    doc.setDrawColor(INK[0], INK[1], INK[2]);
    doc.setLineWidth(0.3);
    doc.line(ML, lineY, ML + 48, lineY);
    doc.line(ML + 55, lineY, ML + 88, lineY);
    doc.line(ML + 95, lineY, PW - MR, lineY);
    setFont(doc, 'normal', 7.5, GREY);
    doc.text(ortLabel || 'Ort', ML, lineY + 3.4);
    doc.text('Datum', ML + 55, lineY + 3.4);
    doc.text('Unterschrift', ML + 95, lineY + 3.4);
    return lineY + 7;
  }

  var JA_NEIN = [{ v: 'nein', t: 'nein' }, { v: 'ja', t: 'ja' }];

  /* ================= Fragebogen fuer Anspruchsteller ================= */
  function buildFragebogen(JsPDF, d, T) {
    var doc = new JsPDF({ unit: 'mm', format: 'a4' });
    doc.setProperties({ title: 'Fragebogen für Anspruchsteller – ' + (d.name || ''), author: T.SV.firma });
    var half = (CW - 5) / 2;
    var y = 21;

    setFont(doc, 'bold', 18, NAVY);
    doc.text('Fragebogen für Anspruchsteller', ML, y);
    setFont(doc, 'bold', 8.5, INK);
    doc.text(T.SV.firma + ' ' + T.SV.inhaber, PW - MR, y - 5.5, { align: 'right' });
    setFont(doc, 'normal', 8, GREY);
    doc.text(T.SV.strasse + ', ' + T.SV.ort, PW - MR, y - 2, { align: 'right' });
    doc.text(T.SV.mail + ' · ' + T.SV.mobil, PW - MR, y + 1.5, { align: 'right' });
    y += 5;
    setFont(doc, 'normal', 8, GREY);
    doc.text('Digital ausgefüllt und elektronisch unterschrieben. Pflichtangaben sind mit * markiert.', ML, y);
    y += 5;

    y = sectionBar(doc, y, 'Mandant / Fahrzeug');
    y = field(doc, ML, y, CW, 'Name *', d.name) + 4;
    var y2 = field(doc, ML, y, half, 'Telefon *', d.telefon);
    field(doc, ML + half + 5, y, half, 'IBAN', d.iban || 'nicht angegeben');
    y = y2 + 4;
    y2 = field(doc, ML, y, half, 'Fahrer', d.fahrer);
    field(doc, ML + half + 5, y, half, 'Kennzeichen Ihres Fahrzeugs *', d.kennz);
    y = y2 + 6.5;

    var xv = choiceRow(doc, y, 'vorsteuerabzugsberechtigt:', JA_NEIN, d.vorsteuer);
    if (d.scheckheft) { setFont(doc, 'normal', 10, INK); doc.text('Scheckheftgepflegt: ' + (d.scheckheft === 'ja' ? 'ja' : d.scheckheft === 'nein' ? 'nein' : 'nicht bekannt'), xv + 2, y); }
    y += 6.5;
    var x = choiceRow(doc, y, 'Vollkasko-Versicherung: *', JA_NEIN, d.vollkasko);
    if (d.vollkasko === 'ja') {
      setFont(doc, 'normal', 10, INK);
      doc.text('Selbstbeteiligung: ' + (d.sb ? d.sb + ' EUR' : 'nicht angegeben'), x + 2, y);
    }
    y += 6.5;
    choiceRow(doc, y, 'Rechtsschutz-Versicherung: *', JA_NEIN, d.rechtsschutz);
    y += 5;
    y = field(doc, ML, y, CW, 'Versicherer und Versicherungsnummer (Rechtsschutz)', d.rechtsschutz === 'ja' ? d.rsDetails : '') + 6.5;

    choiceRow(doc, y, 'Das Fahrzeug wurde', [
      { v: 'bar', t: 'bar bezahlt' }, { v: 'geleast', t: 'geleast' },
      { v: 'finanziert', t: 'finanziert' }, { v: 'sicherungsuebereignet', t: 'sicherungsübereignet' }
    ], d.bezahlt, 36);
    y += 5;
    var fremd = d.bezahlt && d.bezahlt !== 'bar';
    y2 = field(doc, ML, y, half, 'Bank oder Leasinggesellschaft', fremd ? d.bank : '');
    field(doc, ML + half + 5, y, half, 'Vertragsnummer', fremd ? d.vertragsnr : '');
    y = y2 + 6.5;

    choiceRow(doc, y, 'Hat das Fahrzeug Vorschäden? *', JA_NEIN, d.vorschaden, 58);
    y += 5;
    var hatVor = d.vorschaden === 'ja';
    y2 = field(doc, ML, y, CW - 45, 'Wenn ja: wo am Fahrzeug?', hatVor ? d.vorschadenWo : '');
    setFont(doc, 'normal', 7.5, GREY);
    doc.text('repariert?', PW - MR - 40, y);
    var bx = PW - MR - 40;
    box(doc, bx, y + 6.2, hatVor && d.vorschadenRepariert === 'ja');
    setFont(doc, 'normal', 10, INK); doc.text('ja', bx + 4.6, y + 6.2);
    box(doc, bx + 16, y + 6.2, hatVor && d.vorschadenRepariert === 'nein');
    doc.text('nein', bx + 20.6, y + 6.2);
    y = y2 + 5;

    y = sectionBar(doc, y, 'Unfall');
    var w1 = CW - 70;
    y2 = field(doc, ML, y, w1, 'Unfallort u. Straße *', d.unfallort);
    field(doc, ML + w1 + 5, y, 32, 'Unfalltag *', d.unfalltagText);
    field(doc, ML + w1 + 42, y, 28, 'Unfallzeit', d.unfallzeit);
    y = y2 + 4;
    var third = (CW - 10) / 3;
    y2 = field(doc, ML, y, third, 'Kennzeichen des Unfallgegners *', d.kennzGegner);
    y2 = Math.max(y2, field(doc, ML + third + 5, y, third, 'Versicherung des Unfallgegners', d.versGegner));
    y2 = Math.max(y2, field(doc, ML + 2 * (third + 5), y, third, 'Schadennummer', d.schadennr));
    y = y2 + 4;
    y = field(doc, ML, y, CW, 'Kurze Unfallschilderung *', d.schilderung, 4) + 4;
    y = field(doc, ML, y, CW, 'Name und Anschrift von Unfallzeugen', d.zeugen) + 4;
    y = field(doc, ML, y, CW, 'Polizeidienststelle und Aktenzeichen', d.polizei) + 4;
    var schein = d.scheinSpaeter ? 'wird nachgereicht'
      : 'Vorderseite ' + (d.scheinVorn ? 'liegt bei' : 'fehlt') + ' · Rückseite ' + (d.scheinHinten ? 'liegt bei' : 'fehlt');
    if (!d.scheinSpaeter && d.scheinGeprueft) schein += ' · automatisch geprüft';
    if (d.fin) schein += ' · FIN laut Foto: ' + d.fin;
    y = field(doc, ML, y, CW, 'Foto Fahrzeugschein (Zulassungsbescheinigung Teil I)', schein);

    /* ---- Seite 2: Auftrag, Erklaerungen, Unterschrift ---- */
    doc.addPage();
    y = 18;
    y = sectionBar(doc, y, 'Auftrag / Abtretung (erfüllungshalber) / Zahlungsanweisung');
    y += 1.5;
    for (var i = 0; i < T.auftrag.length; i++) {
      y = para(doc, T.auftrag[i], ML, y, CW, 9.5, { justify: true }) + 2.2;
    }
    y += 3;
    y = sectionBar(doc, y, 'Einwilligung Datenschutz');
    y += 1.5;
    y = checkPara(doc, y, T.datenschutz, !!d.okDatenschutz, 9.5) + 5;

    y = sectionBar(doc, y, 'Widerrufsrecht');
    y += 1.5;
    y = para(doc, 'Der Vertrag wurde im Fernabsatz bzw. außerhalb von Geschäftsräumen geschlossen. Verbraucher haben ein 14-tägiges Widerrufsrecht; die Widerrufsbelehrung mit Muster-Widerrufsformular ist diesem Dokument beigefügt.', ML, y, CW, 9.5, { justify: true }) + 2.5;
    y = checkPara(doc, y, T.widerrufErhalten, !!d.okWiderrufErhalten, 9.5) + 2.5;
    y = checkPara(doc, y, T.widerrufSofort, !!d.okSofort, 9.5) + 8;

    y = signature(doc, d, y, d.sigFragebogen, 'Ort (= Standort des Fahrzeugs)');
    y += 3;
    para(doc, 'Die Unterschrift wurde vom Auftraggeber auf dem eigenen Gerät mit dem Finger geleistet (einfache elektronische Signatur). Sie gilt für die Angaben im Fragebogen, den Auftrag mit Abtretung und Zahlungsanweisung, die Einwilligung und die Erklärungen zum Widerrufsrecht.', ML, y, CW, 7.5, { color: GREY });

    /* ---- Seite 3: Widerrufsbelehrung ---- */
    doc.addPage();
    y = 22;
    setFont(doc, 'bold', 14, INK);
    doc.text('WIDERRUFSBELEHRUNG', PW / 2, y, { align: 'center' });
    y += 9;
    for (i = 0; i < T.belehrung.length; i++) {
      var b = T.belehrung[i];
      if (b.h) { setFont(doc, 'bold', 10.5, INK); doc.text(b.h, ML, y); y += 5.2; }
      else if (b.adr) { y = para(doc, b.adr, ML, y, CW, 10, { style: 'italic' }) + 2.5; }
      else { y = para(doc, b.p, ML, y, CW, 10, { justify: true }) + 2.5; }
    }
    y += 3;
    doc.setLineDashPattern([1.5, 1.2], 0);
    doc.setDrawColor(INK[0], INK[1], INK[2]); doc.setLineWidth(0.3);
    doc.line(ML, y, PW - MR, y);
    doc.setLineDashPattern([], 0);
    y += 8;
    var M = T.musterformular;
    setFont(doc, 'bold', 11, INK);
    doc.text(M.titel.toUpperCase(), PW / 2, y, { align: 'center' });
    y += 6;
    y = para(doc, M.intro, ML, y, CW, 10, { justify: true }) + 1;
    y = para(doc, M.adresse, ML, y, CW, 10, { style: 'italic' }) + 3;
    y = para(doc, M.erklaerung, ML, y, CW, 10, { justify: true }) + 5;
    for (i = 0; i < M.zeilen.length; i++) {
      setFont(doc, 'normal', 10, INK);
      doc.text(M.zeilen[i], ML, y);
      var lx = Math.max(ML + 78, ML + doc.getTextWidth(M.zeilen[i]) + 3);
      doc.setLineWidth(0.2);
      doc.line(lx, y + 0.6, PW - MR, y + 0.6);
      y += 8.5;
    }
    setFont(doc, 'normal', 9, INK);
    doc.text(M.fuss, ML, y);

    footer(doc, d, 'Fragebogen für Anspruchsteller');
    return doc;
  }

  /* ================= Vollmacht ================= */
  function buildVollmacht(JsPDF, d, T) {
    var V = T.vollmacht;
    var doc = new JsPDF({ unit: 'mm', format: 'a4' });
    doc.setProperties({ title: 'Vollmacht – ' + (d.name || ''), author: T.SV.firma });
    var L = 25, R = 25, W = PW - L - R, S = 10, y = 26, i;

    setFont(doc, 'bold', 14, INK);
    doc.text(V.titel, PW / 2, y, { align: 'center' });
    var tw = doc.getTextWidth(V.titel);
    doc.setDrawColor(INK[0], INK[1], INK[2]); doc.setLineWidth(0.4);
    doc.line(PW / 2 - tw / 2, y + 1.2, PW / 2 + tw / 2, y + 1.2);
    y += 10;
    setFont(doc, 'bold', S, INK);
    doc.text(V.zustellung[0], PW - R, y, { align: 'right' });
    doc.text(V.zustellung[1], PW - R, y + lh(S), { align: 'right' });
    y += lh(S) * 2 + 1;
    setFont(doc, 'normal', S, INK);
    doc.text(V.kopf, L, y);
    y += lh(S) * 2;
    setFont(doc, 'bold', S, INK);
    doc.text(T.RA.name, L, y); y += lh(S);
    doc.text(T.RA.strasse, L, y); y += lh(S);
    doc.text(T.RA.ort, L, y); y += lh(S) * 2;

    setFont(doc, 'normal', S, INK);
    doc.text('in Sachen', L, y);
    y = para(doc, T.inSachen(d), L + 22, y, W - 22, S, { style: 'bold' }) + lh(S) * 0.6;
    setFont(doc, 'normal', S, INK);
    doc.text('wegen', L, y);
    y = para(doc, T.wegen(d), L + 22, y, W - 22, S, { style: 'bold' }) + lh(S) * 0.9;

    setFont(doc, 'bold', S, INK);
    doc.text('Vollmacht', L, y);
    var vw = doc.getTextWidth('Vollmacht ');
    setFont(doc, 'normal', S, INK);
    doc.text('erteilt:', L + vw, y);
    y += lh(S);
    for (i = 0; i < V.punkte.length; i++) {
      setFont(doc, 'normal', S, INK);
      doc.text((i + 1) + '.', L + 6, y);
      y = para(doc, V.punkte[i], L + 12, y, W - 12, S, { justify: true, lead: 1.18 });
    }
    y += lh(S) * 0.9;
    for (i = 0; i < V.absaetze.length; i++) {
      y = para(doc, V.absaetze[i], L, y, W, S, { justify: true, lead: 1.18 });
    }
    y += lh(S) * 0.9;
    setFont(doc, 'bold', S, INK);
    var hw = doc.getTextWidth(V.hinweisTitel + ' ');
    doc.text(V.hinweisTitel, L, y);
    doc.setLineWidth(0.25);
    doc.line(L, y + 0.8, L + hw - 1, y + 0.8);
    /* erster Teil des Hinweises laeuft hinter der Ueberschrift weiter */
    setFont(doc, 'normal', S, INK);
    var first = doc.splitTextToSize(V.hinweis, W - hw)[0];
    justifyLine(doc, first, L + hw, y, W - hw);
    var rest = V.hinweis.slice(first.length).trim();
    y += lh(S, 1.18);
    y = para(doc, rest, L, y, W, S, { justify: true, lead: 1.18 });

    y += 10;
    var lineY = y + 20;
    if (d.sigVollmacht) {
      try { doc.addImage(d.sigVollmacht, 'PNG', L + 86, y - 1, 51, 20.4); } catch (e) { /* ohne Bild weiter */ }
    }
    setFont(doc, 'normal', S, INK);
    ortSchreiben(doc, d, L + 1, lineY - 1.5, 39, S);
    doc.text(d.datumText || '', L + 43, lineY - 1.5);
    doc.setLineWidth(0.3);
    doc.line(L, lineY, L + 36, lineY);
    doc.line(L + 42, lineY, L + 72, lineY);
    doc.line(L + 82, lineY, PW - R, lineY);
    setFont(doc, 'bold', S, INK);
    doc.text('[Ort]', L, lineY + 4.5);
    doc.text('[Datum]', L + 42, lineY + 4.5);
    doc.text('[Unterschrift]', L + 82, lineY + 4.5);
    setFont(doc, 'normal', 8, GREY);
    doc.text(d.name || '', L + 82, lineY + 9);

    footer(doc, d, 'Vollmacht');
    return doc;
  }

  var API = { buildFragebogen: buildFragebogen, buildVollmacht: buildVollmacht };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; }
  else { root.PORTAL_PDF = API; }
})(typeof window !== 'undefined' ? window : globalThis);
