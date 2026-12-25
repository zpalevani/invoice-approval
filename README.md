# Invoice Approval
### A second pair of eyes before an invoice goes out.

Most invoice mistakes aren't math mistakes. The price doesn't match the contract. Extra work never gets billed. Someone agreed to a discount in an email and nobody told the person sending the invoice.

Ops people know the fix: check the invoice against the contract, the work and the emails. We also know what happens when it's a busy week.

So I built a simple workflow to do that first check. **It's a starting point for a small business that wants to test this with AI, not a finished product.**

![The demo: five made-up invoices are checked by fixed rules, then by an AI agent, and a person makes each decision](demo/invoice-demo.gif)

*My first version, on made-up invoices. Watch invoice 1005: the customer was disputing the bill and the agent still recommended approving it. The person put it on hold. I've since added a rule that holds every dispute, and I kept the video because it shows why a person decides.*

---

## 💡 How it works

1. You put one client's contract, work notes, emails and draft invoice together.
2. Claude reads them and compares the invoice with everything else.
3. You get one of three answers, with the reason and quotes from the files.
4. **A person decides.** Every time.

| Answer | What it means |
|---|---|
| **Ready for approval** | Nothing looks wrong. Read it, then approve it yourself |
| **Fix first** | Something doesn't match. The report says what and where |
| **Hold** | A file is missing, the customer disagrees, or the evidence is unclear |

---

## 📏 Ground rules

1. **It never sends, changes or approves an invoice.** It recommends. You own the decision.
2. **When in doubt, it holds.** The desktop version reviews each invoice twice, and the more cautious answer wins.
3. **A dispute goes to a person.** If a customer disagrees, it isn't AI's call.
4. **No evidence, no approval.** If the contract or the work notes are missing, it stops there.

Why a workflow and not a fully independent agent? The steps are the same every time. The only part that needs judgment is reading the files, so that's the only part I gave to AI.

---

## ▶️ Try it

### My preferred way: Claude Tag, in Slack

I'd rather run this where the team already talks. You tag Claude in a channel, the answer lands in the thread, and everyone sees the same thing. Nobody installs anything.

You need Slack and a Claude Team or Enterprise plan with [Claude Tag](https://claude.com/docs/claude-tag/overview) set up. Usage is billed to your organization, so set a spend limit first.

1. Use a **private** channel. Everyone in it can see the files and the answer.
2. Start a new thread for one client. Attach the contract, work notes, emails and draft invoice as PDFs, up to 5 MB each. You can use a set from the `practice` folder.
3. In the same message, paste the text of [`agent-instructions.md`](agent-instructions.md) and add:

> @Claude follow these instructions. The attached files are for one customer. If the contract or the work notes are missing, tell me to hold the invoice. Start with Ready for approval, Fix first or Hold, then give me the reason and the quotes that support it.

This gives you one review. The double review, the fixed rules and the PDF report are only in the desktop version.

### On your computer

This version checks a whole folder and creates a PDF report. The launchers are for Windows. You need [Node.js](https://nodejs.org) 24, Google Chrome, and [Claude Code](https://code.claude.com/docs) installed and signed in. It uses your Claude plan.

1. Download the files.
2. Double-click `check-invoices.bat`.
3. Open the newest report in `practice/_Reports`.

It starts with six made-up clients, so you can see it work before you use your own files:

| Client | What's going on | What it should say |
|---|---|---|
| Maple Dental | Everything matches | Ready for approval |
| Harbor Gym | The price is higher than the contract | Fix first |
| Cedar Law | The invoice still mentions a brochure the client cancelled | Fix first |
| Orchard Foods | Approved extra work was never billed | Fix first |
| Summit Travel | The client says they were promised a discount | Hold |
| Birch Cafe | There are no work notes | Hold |

Run it again and it skips what it already checked. `check-all-again.bat` starts over.

### Just want the demo?

The [`demo`](demo) folder has the example from the video. To click through it, download the files and open `demo/index.html`. Nothing to install, and it doesn't use AI. It replays saved results.

To run it for real, see the [demo guide](demo/README.md).

---

## 🧪 Where this stands

I'd rather tell you now than have you find out later.

- **Tested:** the desktop version and the Google Form, on made-up invoices only.
- **Not tested yet:** the Claude Tag steps above, real QuickBooks invoices, and scanned or very long PDFs.
- **It can be wrong.** It can only check what you give it. Open the file and check the quote before you act on it.

**Before you use real customer files,** get your company's approval to process them with AI, and agree on which account to use.

---

## 🛠️ Make it yours

| File | What's in it |
|---|---|
| `agent-instructions.md` | What Claude looks for, in plain English. Start here |
| `config.json` | Which folder to check, and how many reviews per invoice |
| `decide.mjs` | The fixed rules that turn reviews into an answer |
| `TEAM-GUIDE.md` | A one-page guide for your team |
| `form-filing/` | Optional: a Google Form that files documents into client folders |
| `practice/` | The made-up clients |
| `demo/` | The demo from the video, and a 20-invoice test |

**To use your own folder:** give each client a folder with `Contract`, `Work notes`, `Emails` and `Invoices to check` inside. Then change `reviewFolder` in `config.json`.

**To check the fixed rules:** run `node --test`. It doesn't use Claude.

---

## 💚 Are you a non-profit?

Feel free to contact me. I'd be happy to assist. You can reach me through on [LinkedIn](https://www.linkedin.com/in/zara-palevani/).

---

## 📄 License

Free to use, change and share under the [MIT License](LICENSE). Just keep the copyright notice.

---

Created by **[Zara Palevani](https://www.linkedin.com/in/zara-palevani/)**, an operations leader who believes AI can do the checking, but a person should do the approving.
