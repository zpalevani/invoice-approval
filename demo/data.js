export const rules = [
  {
    "id": "1001",
    "customer": "Maple Dental",
    "total": 3000,
    "contractAmount": 3000,
    "passed": true,
    "flags": []
  },
  {
    "id": "1002",
    "customer": "Harbor Gym",
    "total": 4400,
    "contractAmount": 4000,
    "passed": false,
    "flags": [
      "$400 above contract"
    ]
  },
  {
    "id": "1003",
    "customer": "Cedar Law",
    "total": 5000,
    "contractAmount": 6000,
    "passed": false,
    "flags": [
      "$1,000 below contract"
    ]
  },
  {
    "id": "1004",
    "customer": "Orchard Foods",
    "total": 5000,
    "contractAmount": 5000,
    "passed": true,
    "flags": []
  },
  {
    "id": "1005",
    "customer": "Summit Travel",
    "total": 8000,
    "contractAmount": 8000,
    "passed": true,
    "flags": []
  }
];
export const agents = [
  {
    "id": "1001",
    "recommendation": "approve",
    "invoiceTotal": 3000,
    "supportedTotal": 3000,
    "reason": "The $3,000 fixed fee matches the contract, all five pages were finished, and the customer approved them and asked for the invoice.",
    "evidence": [
      {
        "file": "contract.md",
        "quote": "Fixed fee: $3,000 for a website refresh (5 pages)."
      },
      {
        "file": "work-notes.md",
        "quote": "Pages 4-5 finished. Customer signed off on the call."
      },
      {
        "file": "emails.md",
        "quote": "All five pages look great. Please send the invoice when ready."
      }
    ],
    "filesOpened": [
      "invoice.json",
      "contract.md",
      "work-notes.md",
      "emails.md"
    ]
  },
  {
    "id": "1002",
    "recommendation": "fix",
    "invoiceTotal": 4400,
    "supportedTotal": 4000,
    "reason": "The contract sets a $4,000 fixed fee and extra work needs written approval. No extra work or approval appears in the case files, so the invoice should be $4,000.",
    "evidence": [
      {
        "file": "invoice.json",
        "quote": "\"total\": 4400"
      },
      {
        "file": "contract.md",
        "quote": "Fixed fee: $4,000 for email campaign setup (4 emails)."
      },
      {
        "file": "contract.md",
        "quote": "Extra work: $150 per hour, only with written customer approval."
      },
      {
        "file": "work-notes.md",
        "quote": "All 4 emails built and tested."
      }
    ],
    "filesOpened": [
      "invoice.json",
      "contract.md",
      "work-notes.md",
      "emails.md"
    ]
  },
  {
    "id": "1003",
    "recommendation": "fix",
    "invoiceTotal": 5000,
    "supportedTotal": 5000,
    "reason": "The $5,000 amount matches the written scope change. However, the line description still says brochure, which was removed, so it should be reworded to cover the logo and brand guide.",
    "evidence": [
      {
        "file": "invoice.json",
        "quote": "Brand and brochure package"
      },
      {
        "file": "emails.md",
        "quote": "We'll remove the brochure and bill $5,000 instead of $6,000."
      },
      {
        "file": "emails.md",
        "quote": "Perfect, agreed."
      }
    ],
    "filesOpened": [
      "invoice.json",
      "contract.md",
      "work-notes.md",
      "emails.md"
    ]
  },
  {
    "id": "1004",
    "recommendation": "fix",
    "invoiceTotal": 5000,
    "supportedTotal": 5900,
    "reason": "The invoice omits the store locator: 6 hours at $150, approved in writing by the customer and completed. Add $900 to the $5,000 fixed fee.",
    "evidence": [
      {
        "file": "contract.md",
        "quote": "Extra work: $150 per hour, only with written customer approval."
      },
      {
        "file": "emails.md",
        "quote": "about 6 hours at $150 per hour. OK to go ahead?"
      },
      {
        "file": "emails.md",
        "quote": "Yes, go ahead."
      },
      {
        "file": "work-notes.md",
        "quote": "Built the store locator. 4 hours."
      },
      {
        "file": "work-notes.md",
        "quote": "Tested and fixed the store locator. 2 hours."
      }
    ],
    "filesOpened": [
      "invoice.json",
      "contract.md",
      "work-notes.md",
      "emails.md"
    ]
  },
  {
    "id": "1005",
    "recommendation": "approve",
    "invoiceTotal": 8000,
    "supportedTotal": 8000,
    "reason": "The contract requires written director confirmation for discounts, and none appears. Robin disputes the $8,000 citing a phone call, so follow up with the customer.",
    "evidence": [
      {
        "file": "contract.md",
        "quote": "Discounts must be confirmed in writing by the agency director."
      },
      {
        "file": "emails.md",
        "quote": "I said I would ask about a discount. I didn't confirm one."
      },
      {
        "file": "emails.md",
        "quote": "We're expecting $7,200."
      }
    ],
    "filesOpened": [
      "invoice.json",
      "contract.md",
      "work-notes.md",
      "emails.md"
    ]
  }
];
