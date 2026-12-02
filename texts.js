/* Alle Rechtstexte des Portals an einer Stelle.
   Aenderungen der Kanzlei werden nur hier eingetragen; Formular und PDF lesen beide von hier. */
(function (root) {
  'use strict';

  var SV = {
    firma: 'A. R.-KFZ-Sachverständiger',
    inhaber: 'Abdi Rashid',
    strasse: 'Ferdinand-Schneider-Straße 10',
    ort: '36043 Fulda',
    mobil: '01738522037',
    mail: 'info@ar-kfz-gutachten.de',
    web: 'https://ar-fulda.de'
  };
  SV.zeile = SV.firma + ' ' + SV.inhaber + ', ' + SV.strasse + ', ' + SV.ort;

  var RA = {
    name: 'Artak Gaspar',
    strasse: 'Eschenweg 4',
    ort: '36272 Niederaula'
  };

  var T = {
    SV: SV,
    RA: RA,

    /* ---------- Fragebogen: Auftrag, Abtretung, Zahlungsanweisung (Kurzfassung) ---------- */
    auftragKurz: 'Sie beauftragen das Gutachten. Wir rechnen direkt mit der gegnerischen Versicherung ab.',
    auftrag: [
      'Ich beauftrage das Kfz-Sachverständigenbüro ' + SV.zeile + ', ein Gutachten zur Schadenhöhe zu erstellen. Das Honorar richtet sich nach der Schadenhöhe gemäß Honorartabelle des Sachverständigenbüros zuzüglich erforderlicher Nebenkosten.',
      'Meinen Anspruch auf Erstattung der Sachverständigenkosten in Höhe des Rechnungsbetrags (brutto; bei Vorsteuerabzugsberechtigung netto) gegen Fahrer, Halter und Versicherer des unfallbeteiligten Fahrzeugs trete ich unwiderruflich, erstrangig und erfüllungshalber an das Sachverständigenbüro ab. Ich weise den Versicherer an, direkt an das Sachverständigenbüro zu zahlen.',
      'Das Sachverständigenbüro darf die Abtretung offenlegen und den Anspruch im eigenen Namen geltend machen. Seine Ansprüche gegen mich aus dem Auftrag bleiben bestehen; es nimmt mich aber nur in Anspruch, soweit der Versicherer nicht oder nur teilweise zahlt, und nur Zug um Zug gegen Rückabtretung der noch offenen Forderung.'
    ],

    datenschutz: 'Ich willige ein, dass meine Daten für das Gutachten und die Schadenregulierung an die von mir beauftragte Anwaltskanzlei, die Reparaturwerkstatt und die regulierungspflichtige Versicherung weitergegeben werden. Diese Einwilligung kann ich jederzeit für die Zukunft widerrufen.',

    widerrufHinweis: 'Sie können diesen Auftrag 14 Tage lang widerrufen.',
    widerrufErhalten: 'Ich habe die Widerrufsbelehrung und das Muster-Widerrufsformular erhalten.',
    widerrufSofort: 'Ich verlange ausdrücklich, dass mit dem Gutachten schon vor Ablauf der Widerrufsfrist begonnen wird. Mir ist bekannt, dass mein Widerrufsrecht erlischt, sobald das Gutachten vollständig erstellt ist, und dass ich bei einem Widerruf davor Wertersatz für die bis dahin erbrachten Leistungen zahlen muss.',

    /* ---------- Widerrufsbelehrung (ungekuerzt, wie im bisherigen Formular) ---------- */
    belehrung: [
      { h: 'Widerrufsrecht' },
      { p: 'Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsschlusses.' },
      { p: 'Um Ihr Widerrufsrecht auszuüben, müssen Sie uns' },
      { adr: SV.zeile + ', ' + SV.mail },
      { p: 'mittels einer eindeutigen Erklärung (zum Beispiel einem mit der Post versandten Brief, einem Telefax oder einer E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist.' },
      { p: 'Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.' },
      { h: 'Folgen des Widerrufs' },
      { p: 'Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.' },
      { p: 'Haben Sie verlangt, dass die Dienstleistungen während der Widerrufsfrist beginnen sollen, so haben Sie uns einen angemessenen Betrag zu zahlen, der dem Anteil, der bis zu dem Zeitpunkt, zu dem Sie uns von der Ausübung des Widerrufsrechts hinsichtlich dieses Vertrages unterrichten, bereits erbrachten Dienstleistungen im Vergleich zum Gesamtumfang der im Vertrag vorgesehenen Dienstleistungen entspricht.' }
    ],
    musterformular: {
      titel: 'Muster-Widerrufsformular',
      intro: 'Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es an nachfolgende Adresse zurück:',
      adresse: SV.zeile + ', ' + SV.mail,
      erklaerung: 'Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über die Erstellung eines Gutachtens zur Schadenhöhe',
      zeilen: ['Bestellt am (*) / erhalten am (*):', 'Name des/der Verbraucher(s):', 'Anschrift des/der Verbraucher(s):', 'Datum:', 'Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier):'],
      fuss: '(*) Unzutreffendes streichen.'
    },

    /* ---------- Vollmacht der Kanzlei (Wortlaut der Vorlage) ---------- */
    vollmacht: {
      titel: 'Vollmacht',
      zustellung: ['Zustellungen werden nur an', 'den Bevollmächtigten erbeten'],
      kopf: 'Hiermit wird dem Rechtsanwalt',
      erteilt: 'Vollmacht erteilt:',
      punkte: [
        'zur Prozessführung (u.a. nach §§ 81 ff ZPO) einschließlich der Befugnis zur Erhebung und Zurücknahme von Widerklagen;',
        'zur Antragstellung in Scheidungs- und Scheidungsfolgesachen, zum Abschluss von Vereinbarungen über Scheidungsfolgen sowie zur Stellung von Anträgen auf Erteilung von Renten- und sonstigen Versorgungsauskünften;',
        'zur Vertretung und Verteidigung in Strafsachen und Bußgeldsachen (§§ 302, 374 StPO) einschließlich der Vorverfahren sowie (für den Fall der Abwesenheit) zur Vertretung nach § 411 Abs. 2 StPO und mit ausdrücklicher Ermächtigung auch nach §§ 233 Abs. 1, 234 StPO zur Stellung von Straf- und anderen nach der Strafprozessordnung zulässigen Anträgen und von Anträgen nach dem Gesetz über die Entschädigung für Strafverfolgungsmaßnahmen, insbesondere auch für das Betragsverfahren;',
        'zur Vertretung in sonstigen Verfahren und bei außergerichtlichen Verhandlungen aller Art (insbesondere in Unfallsachen zur Geltendmachung von Ansprüchen gegen Schädiger, Fahrzeughalter und deren Versicherer);',
        'zur Begründung und Aufhebung von Vertragsverhältnissen und zur Abgabe und Entgegennahme von einseitigen Willenserklärungen (z.B. Kündigungen) im Zusammenhang mit der oben unter „wegen“ genannten Angelegenheit.'
      ],
      absaetze: [
        'Die Vollmacht gilt für alle Instanzen und erstreckt sich auch auf Neben- und Folgeverfahren aller Art (z.B. Arrest und einstweilige Verfügung, Kostenfestsetzungs-, Zwangsvollstreckungs-, Interventions-, Zwangsversteigerungs-, Zwangsverwaltungs- und Hinterlegungsverfahren, Gesamtvollstreckungs-, Konkurs- und Vergleichsverfahren über das Vermögen des Gegners sowie Insolvenzverfahren). Sie umfasst insbesondere die Befugnis, Zustellungen zu bewirken und entgegenzunehmen, die Vollmacht ganz oder teilweise auf andere zu übertragen (Untervollmacht), Rechtsmittel einzulegen, zurückzunehmen oder auf sie zu verzichten, den Rechtsstreit oder außergerichtliche Verhandlungen durch Vergleich, Verzicht oder Anerkenntnis zu erledigen, Geld, Wertsachen und Urkunden, insbesondere auch den Streitgegenstand und die vom Gegner, von der Justizkasse oder von sonstigen Stellen zu erstattenden Beträge entgegenzunehmen sowie Akteneinsicht zu nehmen.',
        'Der Gerichtsvollzieher und jede andere gerichtliche, behördliche und private Stelle, einschließlich des/der gegnerischen Prozessbevollmächtigten, werden angewiesen, die in dieser Sache zu zahlenden/leistenden/hinterlegten Beträge an den Prozessbevollmächtigten auszuzahlen.'
      ],
      hinweisTitel: 'Wichtiger Hinweis gem. § 49 Abs. 5 BRAO:',
      hinweis: 'Es wird darauf hingewiesen, dass sich die Höhe der zu erhebenden Gebühren nach dem Gegenstandswert richtet, soweit das Gesetz nichts anderes bestimmt.',
      kurz: 'Rechtsanwalt Artak Gaspar setzt Ihre Ansprüche gegenüber der gegnerischen Versicherung durch. Dafür braucht er Ihre Vollmacht.'
    }
  };

  /* "in Sachen" und "wegen" werden aus dem Fragebogen gebildet */
  T.inSachen = function (d) {
    var gegner = d.versGegner ? d.versGegner : 'Halter/Versicherer des Fahrzeugs ' + (d.kennzGegner || '');
    return (d.name || '') + ' ./. ' + gegner;
  };
  T.wegen = function (d) {
    return 'Verkehrsunfall vom ' + (d.unfalltagText || '') + (d.unfallort ? ' in ' + d.unfallort : '');
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = T; }
  else { root.PORTAL_TEXTE = T; }
})(typeof window !== 'undefined' ? window : globalThis);
