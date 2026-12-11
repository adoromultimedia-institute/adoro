/**
 * Adoro enquiry form → Google Sheets
 *
 * Bound to the target spreadsheet (Extensions → Apps Script). Deploy as a Web app
 * (Execute as: Me, Who has access: Anyone) and put the /exec URL in SHEET_ENDPOINT in script.js.
 *
 * Each submission is one row on the "Leads" tab. A repeat submission with the same
 * coupon code (the visitor went back and edited their details) updates that row instead of adding a new one.
 */
var SHEET_NAME = 'Leads';

var COLUMNS = [
  ['Submitted At', 'timestamp'],
  ['Coupon Code', 'couponCode'],
  ['Coupon Value (INR)', 'couponValue'],
  ['Programme', 'course'],
  ['Name', 'name'],
  ['Phone', 'phone'],
  ['Email', 'email'],
  ['Preferred Batch', 'slot'],
  ['Primary Goal', 'goal'],
  ['Message', 'message'],
  ['Page URL', 'pageUrl'],
  ['Referrer', 'referrer'],
  ['UTM Source', 'utm_source'],
  ['UTM Medium', 'utm_medium'],
  ['UTM Campaign', 'utm_campaign'],
  ['Device', 'userAgent'],
  ['Screen', 'screen'],
  ['Language', 'language'],
  ['Lead Form Link', 'leadFormLink'],
  ['Pass / WhatsApp Link', 'passLink']
];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var p = (e && e.parameter) || {};
    if (p.website) return json_({ ok: true }); // honeypot: bots fill hidden fields

    var sheet = getSheet_();
    var row = COLUMNS.map(function (c) {
      return c[1] === 'timestamp' ? new Date() : clean_(p[c[1]]);
    });

    var existing = p.couponCode ? findRow_(sheet, p.couponCode) : 0;
    if (existing) {
      sheet.getRange(existing, 1, 1, row.length).setValues([row]);
    } else {
      sheet.appendRow(row);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, service: 'Adoro enquiry endpoint' });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  // Create or refresh the header row, so columns added later appear on an existing sheet
  var headers = COLUMNS.map(function (c) { return c[0]; });
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  return sheet;
}

function findRow_(sheet, code) {
  var last = sheet.getLastRow();
  if (last < 2) return 0;
  var codes = sheet.getRange(2, 2, last - 1, 1).getValues();
  for (var i = 0; i < codes.length; i++) {
    if (codes[i][0] === code) return i + 2;
  }
  return 0;
}

// Keep cell values as text and stop "=..." / "+..." / "-..." / "@..." being run as formulas
function clean_(v) {
  var s = v == null ? '' : String(v).slice(0, 5000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
