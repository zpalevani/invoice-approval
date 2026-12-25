# Set up the form (optional)

I use a Google Form so my team never has to think about folders. They pick a client, attach PDFs and submit. A small script files everything.

You need a Google account and a review folder in Google Drive, with one folder per client.

1. Create a Google Form with these questions. The names must match exactly.

| Question | Type |
|---|---|
| Client | Dropdown, required. Add one option: `New client` |
| New client name (only if you picked New client) | Short answer |
| Contract | File upload, PDF only |
| Work notes | File upload, PDF only |
| Emails | File upload, PDF only |
| Invoices to check | File upload, PDF only |

2. In the form's **Settings**, set **Collect email addresses** to **Verified**.
3. Open the form's three-dot menu, choose **Apps Script**, and paste in `Code.gs`.
4. At the top of the script, fill in `FOLDER_ID` and `APPROVED_SENDERS`. Save.
5. Choose `setup`, click **Run**, and approve Google's request. It covers your Drive, this form, and running when you're away. Read it before you say yes.
6. Publish the form to specific people only, not to anyone with the link.

Then set `reviewFolder` in `config.json` to the same folder on your computer. Google Drive for desktop makes it show up there.

**To add a person:** add them as a responder on the form *and* to `APPROVED_SENDERS`.

**To turn it off:** run `stop` in the script.

**If a client name is unclear,** the files go to `_Needs sorting`, and a person moves them.
