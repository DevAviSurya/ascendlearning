const SHEET_NAME = 'Contact Submissions';
const HEADERS = ['Timestamp', 'Name', 'Email', 'Phone', 'Reason for contacting'];

// Keep this in sync with CONTACT_EMAIL in src/consts.ts.
const NOTIFY_EMAIL = 'ascendlearning.courses@gmail.com';

// Kept in sync with the client-side rules in ContactForm.astro.
const NAME_PATTERN = /^[A-Za-zÀ-ɏ' .-]{2,100}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[0-9]{7,15}$/;
const REASON_MIN_LENGTH = 10;
const REASON_MAX_LENGTH = 2000;

function doPost(e) {
  try {
    const params = (e && e.parameter) || {};

    // Honeypot: real users never see or fill this field. A bot that does
    // gets a fake success response rather than a tell that the trap fired.
    if (params.company) {
      return respond(true, "Thanks! Your message has been sent — we'll be in touch shortly.");
    }

    const name = String(params.name || '').trim();
    const email = String(params.email || '').trim();
    const phone = String(params.phone || '').trim();
    const reason = String(params.reason || '').trim();

    const error = validate(name, email, phone, reason);
    if (error) {
      return respond(false, error);
    }

    appendSubmission([new Date(), name, email, phone, reason]);
    sendNotification(name, email, phone, reason);

    return respond(true, "Thanks! Your message has been sent — we'll be in touch shortly.");
  } catch (err) {
    return respond(false, 'Something went wrong. Please try again or email us directly.');
  }
}

function validate(name, email, phone, reason) {
  if (!name || !NAME_PATTERN.test(name)) {
    return 'Enter a valid name (letters only, 2–100 characters).';
  }
  if (!email || !EMAIL_PATTERN.test(email)) {
    return 'Enter a valid email address.';
  }
  if (phone && !PHONE_PATTERN.test(phone)) {
    return 'Enter a valid phone number: digits only, optional leading + for country code (7–15 digits total).';
  }
  if (!reason || reason.length < REASON_MIN_LENGTH || reason.length > REASON_MAX_LENGTH) {
    return `Reason for contacting must be between ${REASON_MIN_LENGTH} and ${REASON_MAX_LENGTH} characters.`;
  }
  return null;
}

function appendSubmission(row) {
  getOrCreateSheet().appendRow(row);
}

function sendNotification(name, email, phone, reason) {
  try {
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      replyTo: email,
      subject: `New contact form submission from ${name}`,
      body:
        `Name: ${name}\n` +
        `Email: ${email}\n` +
        `Phone: ${phone || '(not provided)'}\n\n` +
        `Reason for contacting:\n${reason}`,
    });
  } catch (err) {
    // Don't fail the submission just because the notification email
    // couldn't be sent (e.g. MailApp quota exhausted) — the row is already
    // safely in the Sheet.
  }
}

function getOrCreateSheet() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = spreadsheet.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function respond(ok, message) {
  return ContentService.createTextOutput(JSON.stringify({ ok, message })).setMimeType(
    ContentService.MimeType.JSON
  );
}
