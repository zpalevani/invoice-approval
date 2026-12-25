# The demo

This is where the project started: five made-up invoices, a few fixed rules, and one AI agent that reads the files behind each invoice.

Everything here is made up. Nothing connects to QuickBooks.

## Click through it
Open `index.html`. It replays saved results from my first version, the one in the video. No AI runs.

## Run it for real
You need [Node.js](https://nodejs.org) 24 and [Claude Code](https://code.claude.com/docs) installed and signed in. Each run uses your Claude plan.

- **The 5 demo invoices:** double-click `run-demo.bat` on Windows. The report opens when it's done.
- **The 20-invoice test:** open a terminal in this folder and type `node run.mjs test`.
- **One invoice:** type `node run.mjs demo 1005`.

The live run includes the dispute rule I added later, so 1005 now goes on hold.

## What I learned from the 20-invoice test
- The fixed rules alone caught 4 of the 13 problem invoices, and flagged 4 of the 7 good ones by mistake.
- With the agent and the dispute rule, all 20 came out as expected, both times it ran.

These are made-up invoices with answers decided in advance, so don't read that as a promise. AI answers can change between runs. Real invoices are messier.

## Where things are
| File | What's in it |
|---|---|
| `cases/` | The 5 demo invoices |
| `test-cases/` | The 20 test invoices |
| `test-expected.json` | The answers I expected |
| `run-rules.mjs` | The fixed rules. No AI |
| `agent-instructions.md` | What the agent is told to do, in plain English |
| `run.mjs` | Runs the rules, the agent and the dispute rule in order |

**Try breaking it:** change a file in `cases`, save it, and run the demo again. To reset the five invoices, run `node build-cases.mjs`.
