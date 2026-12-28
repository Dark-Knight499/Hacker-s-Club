/*
 * Hackers Club signups -> Google Sheet + dashboard
 *
 * 1. Create a new Google Sheet. Open Extensions > Apps Script.
 * 2. Delete what is there, paste this whole file, and save.
 * 3. Choose "setup" in the toolbar, press Run, and allow access.
 * 4. Deploy > New deployment > Web app.
 *    Execute as: Me.  Who has access: Anyone.
 * 5. Copy the web app URL (it ends in /exec) into ENDPOINT in index.html.
 *
 * If you change this code later: Deploy > Manage deployments > Edit > New version.
 * Keep the Sheet itself private. It holds people's personal details.
 */

const HEAD = ["Time", "Email", "Doing", "College or company", "Branch or role", "Year", "WhatsApp", "LinkedIn", "Volunteer", "From", "ID"];

function setup() {
  const ss = SpreadsheetApp.getActive();
  PropertiesService.getScriptProperties().setProperty("SHEET_ID", ss.getId());

  // An older layout is kept safe under another name, never overwritten.
  const was = ss.getSheetByName("Signups");
  if (was && was.getLastRow() > 0 && was.getRange(1, 1, 1, HEAD.length).getValues()[0].join() !== HEAD.join())
    was.setName("Signups old " + Date.now());
  const s = ss.getSheetByName("Signups") || ss.insertSheet("Signups");
  s.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight("bold");
  s.setFrozenRows(1);
  s.getRange("A2:A").setNumberFormat("d mmm yyyy, h:mm am/pm");
  s.hideColumns(11);

  let d = ss.getSheetByName("Dashboard");
  if (d) ss.deleteSheet(d);
  d = ss.insertSheet("Dashboard", 0);
  d.setHiddenGridlines(true);
  d.getRange("A1").setValue("Hackers Club signups").setFontSize(20).setFontWeight("bold");
  d.getRange("A3:D3").setValues([["Total", "Last 7 days", "Today", "Volunteers"]]);
  d.getRange("A4:D4").setFormulas([[
    "=COUNTA(Signups!B2:B)",
    '=COUNTIF(Signups!A2:A,">="&(TODAY()-6))',
    '=COUNTIF(Signups!A2:A,">="&TODAY())',
    '=SUMPRODUCT(--(LEN(Signups!I2:I)>0))'
  ]]).setFontSize(28).setFontWeight("bold").setFontColor("#e3201b").setHorizontalAlignment("left");

  d.getRange("A6:B6").setValues([["Day", "Signups"]]);
  for (let i = 0; i < 14; i++) {
    const r = 7 + i;
    d.getRange(r, 1).setFormula("=TODAY()-" + (13 - i));
    d.getRange(r, 2).setFormula('=COUNTIFS(Signups!A$2:A,">="&A' + r + ',Signups!A$2:A,"<"&A' + r + "+1)");
  }
  d.getRange("A7:A20").setNumberFormat("d mmm").setHorizontalAlignment("left");

  const top = (col, name) =>
    '=IFERROR(QUERY(Signups!' + col + '2:' + col + ',"select ' + col + ", count(" + col + ") where " + col +
    " <> '' group by " + col + " order by count(" + col + ") desc limit 15 label " + col + " '" + name +
    "', count(" + col + ") 'People'\",0),\"No " + name.toLowerCase() + ' yet")';
  d.getRange("A23").setFormula(top("C", "Doing"));
  d.getRange("D23").setFormula(top("D", "College or company"));
  d.getRange("G23").setFormula(top("E", "Branch or role"));
  d.getRange("J23").setFormula(top("F", "Year"));
  d.getRange("M23").setFormula(top("J", "From"));
  d.getRange("A41").setValue("Volunteers to message").setFontSize(16);
  d.getRange("A42").setFormula('=IFERROR(QUERY(Signups!B2:I,"select B, G, I, D, E, F, H where I <> \'\' ' +
    "label B 'Email', G 'WhatsApp', I 'Wants to help with', D 'College or company', E 'Branch or role', F 'Year', H 'LinkedIn'\",0),\"No volunteers yet\")");
  ["A3:D3", "A6:B6", "A23:N23", "A41:G42"].forEach(a => d.getRange(a).setFontWeight("bold"));
  d.setColumnWidths(1, 14, 130);

  d.insertChart(d.newChart().asColumnChart()
    .addRange(d.getRange("A6:B20")).setNumHeaders(1)
    .setTitle("Signups, last 14 days").setColors(["#e3201b"])
    .setLegendPosition(Charts.Position.NONE)
    .setPosition(6, 4, 0, 0).setOption("width", 620).setOption("height", 310).build());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const p = JSON.parse(e.postData.contents);
    if (p.website) return reply({ ok: true }); // a bot filled the hidden field

    const book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("SHEET_ID"));
    if (p.step === "scene") { // a request from the new year page
      const film = clean(p.film, 100), scene = clean(p.scene, 300);
      if (!film || !scene) return reply({ ok: false, error: "empty" });
      let r = book.getSheetByName("Scene requests");
      if (!r) { r = book.insertSheet("Scene requests"); r.appendRow(["Time", "Film, show or song", "Moment"]); r.setFrozenRows(1); }
      r.appendRow([new Date(), text(film), text(scene)]);
      return reply({ ok: true });
    }
    const s = book.getSheetByName("Signups");
    const n = s.getLastRow() - 1;
    const find = (col, value) => n < 1 ? 0 :
      s.getRange(2, col, n, 1).getValues().findIndex(r => String(r[0]).toLowerCase() === value) + 2;
    const id = clean(p.id, 40).toLowerCase();
    if (!id) return reply({ ok: false, error: "id" });

    if (p.step === 2) {
      const row = find(11, id);
      if (row < 2) return reply({ ok: false, error: "unknown" });
      const cells = s.getRange(row, 4, 1, 6);
      const old = cells.getValues()[0];
      const add = [clean(p.place, 150), clean(p.field, 100), clean(p.year, 30), clean(p.phone, 20), clean(p.linkedin, 250), clean(p.help, 80)];
      // Only fills blanks, so nobody can overwrite another person's details.
      cells.setValues([old.map((v, i) => text(v || add[i]))]);
      return reply({ ok: true });
    }

    const email = clean(p.email, 200).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ ok: false, error: "email" });
    const row = find(2, email);
    if (row >= 2) s.getRange(row, 11).setValue(text(id)); // already on the list
    else s.appendRow([new Date(), text(email), text(clean(p.doing, 40)), "", "", "", "", "", "", text(clean(p.from, 40)), text(id)]);
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: "server" });
  } finally {
    lock.releaseLock();
  }
}

function clean(v, max) { return String(v == null ? "" : v).trim().slice(0, max); }
// The leading apostrophe makes Sheets store plain text, so a typed "=formula" never runs.
function text(v) { return v ? "'" + v : ""; }
function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
