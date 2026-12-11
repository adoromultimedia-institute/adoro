# Save enquiry form responses to Google Sheets

1. Create a Google Sheet (e.g. "Adoro Leads").
2. **Extensions → Apps Script**, replace the contents of `Code.gs` with [`Code.gs`](Code.gs), save.
3. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Authorize when prompted, then copy the **Web app URL** (ends in `/exec`).
4. Paste that URL into `SHEET_ENDPOINT` at the top of `script.js`, commit and deploy the site.
5. Submit the form once. A `Leads` tab is created with a header row and your entry.

Editing `Code.gs` later requires **Deploy → Manage deployments → Edit → New version** for changes to go live.

## Columns
Submitted At, Coupon Code, Coupon Value (INR), Programme, Name, Phone, Email, Preferred Batch, Primary Goal,
Message, Page URL, Referrer, UTM Source/Medium/Campaign, Device, Screen, Language,
Lead Form Link (opens the enquiry popup on that programme) and Pass / WhatsApp Link (sends the pass details to the admissions WhatsApp).

A row is saved when the visitor submits "Your Info" (step 2). If they go back and resubmit with the same coupon,
their row is updated rather than duplicated.
