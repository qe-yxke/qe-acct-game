window.GameData = (function () {
  "use strict";

  var LINE_ITEMS = [
    // Income Statement
    { id: "revenue", name: "Revenue", statement: "income", icon: "💰", hint: "Salary, freelance pay, interest, dividends, gifts" },
    { id: "opex_group", name: "Operating Expenses", statement: "income", icon: "📋", isParent: true },
    { id: "opex", name: "General Expenses", statement: "income", icon: "📋", parent: "opex_group", hint: "Rent, food, utilities, insurance, taxes, personal care" },
    { id: "depreciation", name: "Depreciation & Amortization", statement: "income", icon: "⏳", parent: "opex_group", hint: "Value decline of cars, laptops, equipment over time" },
    { id: "interest_exp", name: "Interest Expense", statement: "income", icon: "📉", hint: "Interest on loans, credit cards, mortgages" },
    { id: "gain_loss", name: "Gains / Losses on Assets", statement: "income", icon: "⚖️", hint: "Profit or loss from selling stocks, cars, furniture, etc." },

    // Balance Sheet — Current Assets
    { id: "ca_group", name: "Current Assets", statement: "balance", icon: "💵", isParent: true },
    { id: "cash", name: "Cash & Equivalents", statement: "balance", icon: "💵", parent: "ca_group", hint: "Checking, savings, wallet cash, PayPal, Venmo" },
    { id: "receivables", name: "Accounts Receivable", statement: "balance", icon: "📝", parent: "ca_group", hint: "Money owed to you: deposits, loans to friends" },
    { id: "prepaid", name: "Prepaid Expenses", statement: "balance", icon: "📅", parent: "ca_group", hint: "Insurance, subscriptions, or rent paid in advance" },

    // Balance Sheet — Non-current Assets
    { id: "nca_group", name: "Non-current Assets", statement: "balance", icon: "🏠", isParent: true },
    { id: "property", name: "Property & Equipment", statement: "balance", icon: "🏠", parent: "nca_group", hint: "House, car, laptop, phone, furniture, bicycle" },
    { id: "investments", name: "Long-term Investments", statement: "balance", icon: "📈", parent: "nca_group", hint: "Stocks, 401(k), IRA, CDs, index funds" },

    // Balance Sheet — Current Liabilities
    { id: "current_liab", name: "Current Liabilities", statement: "balance", icon: "💳", hint: "Credit card balances, bills due, installment payments due within 12 months" },

    // Balance Sheet — Non-current Liabilities
    { id: "ncl_group", name: "Non-current Liabilities", statement: "balance", icon: "🏦", isParent: true },
    { id: "mortgage_debt", name: "Mortgage & Home Equity", statement: "balance", icon: "🏦", parent: "ncl_group", hint: "Mortgage balance, HELOC, home equity loans" },
    { id: "other_lt_debt", name: "Other Long-term Debt", statement: "balance", icon: "📜", parent: "ncl_group", hint: "Student loans, auto loans, personal loans" },

    // Cash Flow Statement
    { id: "cfo", name: "Operating Activities", statement: "cashflow", icon: "🔄", hint: "Cash in/out from day-to-day income & expenses" },
    { id: "cfi", name: "Investing Activities", statement: "cashflow", icon: "📈", hint: "Cash spent on or received from buying/selling assets" },
    { id: "cff", name: "Financing Activities", statement: "cashflow", icon: "🤝", hint: "Cash from borrowing or repaying debt principal" }
  ];

  var STATEMENTS = [
    { id: "income",   name: "Income Statement" },
    { id: "balance",  name: "Balance Sheet" },
    { id: "cashflow", name: "Cash Flow Statement" }
  ];

  function t(lineItem, period, sign) {
    return { lineItem: lineItem, period: period, sign: sign };
  }

  // Reusable convention strings
  var C_DEPRECIATION_NEXT_YEAR = "In this game, newly purchased assets do not depreciate in the year of acquisition — depreciation begins the following year.";
  var C_INTEREST_NEXT_YEAR = "Interest technically accrues daily, but in this game we record the interest expense in the year the bill is paid.";
  var C_GIFTS_ARE_INCOME = "In this game, receiving something of value for free (gifts, inheritances) is treated as income.";
  var C_CHARGE_ONLY = "Only record the charge — the future bill payment is not part of this question.";
  var C_THEFT_IS_LOSS = "In this game, involuntary loss of assets (theft, destruction) is classified as a loss on assets, not a general operating expense.";
  var C_CC_IS_OPERATING = "In this game, credit card debt is treated as revolving operational debt. Both interest and principal portions of a credit card payment are classified as operating activities — unlike long-term loans, where principal repayment is a financing activity.";
  var C_COST_BASIS = "This game uses cost-basis accounting — unrealized gains and losses are not recorded until a sale occurs.";
  var C_LENDING_IS_INVESTING = "In this game, lending money to individuals is treated as an investing activity — you are deploying capital into a financial asset (a receivable), similar to purchasing a bond.";
  var C_GROSS_NOT_NET = "Record the ticket purchase and the prize as separate events — do not net them against each other.";
  var C_TAX_REFUND_REVERSAL = "A tax refund returns money you overpaid — in this game, it reverses part of the original tax expense rather than creating new income.";
  var C_LOAN_FUNDED_GROSS = "Even though the loan proceeds go directly to the school and cash is net zero, record both the financing inflow (borrowing) and the operating outflow (tuition payment) separately.";
  var C_NO_FUTURE_PROJECTION = "Only record the depreciation described — do not project additional depreciation into future years.";

  function cResolution(detail) {
    return "This is a resolution event. " + detail;
  }

  var SCENARIOS = [
    // ===== TIER 1 — Easy =====
    {
      id: "E1",
      tier: 1,
      description: "Your employer direct-deposited your monthly salary of $4,500.",
      correctTargets: [t("revenue","this","+"), t("cash","this","+"), t("cfo","this","+")],
      explanation: "Salary is revenue (+). Cash increases (+). Operating cash inflow (+)."
    },
    {
      id: "E2",
      tier: 1,
      description: "Paid $1,200 rent for your apartment via bank transfer.",
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Rent is a general expense (+). Cash decreases (−). Operating cash outflow (−)."
    },
    {
      id: "E3",
      tier: 1,
      description: "Bought groceries at Whole Foods for $135, paid with debit card.",
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Food is a consumable general expense (+). Cash decreases (−). Operating outflow (−)."
    },
    {
      id: "E4",
      tier: 1,
      description: "Bought a used bicycle for $200, paid cash.",
      conventions: [C_DEPRECIATION_NEXT_YEAR],
      correctTargets: [t("property","this","+"), t("cash","this","-"), t("cfi","this","-"), t("depreciation","next","+"), t("property","next","-")],
      explanation: "A bicycle lasts multiple years — it's Property & Equipment (+), not a consumable expense. Cash decreases (−). Buying a long-term asset is an investing outflow (−). Next year: it starts losing value — depreciation expense (+) and property value decreases (−)."
    },
    {
      id: "E5",
      tier: 1,
      description: "Gym membership: $50/month charged to your credit card. You haven't paid the credit card bill yet.",
      conventions: [C_CHARGE_ONLY],
      correctTargets: [t("opex","this","+"), t("current_liab","this","+")],
      explanation: "Gym is a general expense (+). You used a credit card, so no cash left your account — current liabilities increase (+) instead. No cash flow effect until you actually pay the bill."
    },
    {
      id: "E6",
      tier: 1,
      description: "Received $85 in interest from your high-yield savings account.",
      correctTargets: [t("revenue","this","+"), t("cash","this","+"), t("cfo","this","+")],
      explanation: "Interest earned is income (+). Cash increases (+). Operating cash inflow (+)."
    },
    {
      id: "E7",
      tier: 1,
      description: "Netflix subscription auto-renewed: $15.99 charged to your credit card. You'll pay the bill next year, plus interest.",
      conventions: [C_INTEREST_NEXT_YEAR],
      correctTargets: [t("opex","this","+"), t("current_liab","this","+"), t("interest_exp","next","+"), t("current_liab","next","-"), t("cash","next","-"), t("cfo","next","-")],
      explanation: "Expense recognized now (+). Current liabilities rise (+). Next year: interest is charged (+), you pay the bill — current liabilities decrease (−), cash decreases (−), operating outflow (−)."
    },
    {
      id: "E8",
      tier: 1,
      description: "Sold your old couch on Facebook Marketplace for $100 — exactly what you paid for it.",
      correctTargets: [t("cash","this","+"), t("property","this","-"), t("cfi","this","+")],
      explanation: "Cash increases (+). The couch is removed from Property & Equipment (−). Selling an asset is an investing inflow (+). No gain or loss because you sold it at exactly what you paid."
    },
    {
      id: "E9",
      tier: 1,
      description: "Received $150 cash as a birthday gift from your grandparents.",
      conventions: [C_GIFTS_ARE_INCOME],
      correctTargets: [t("revenue","this","+"), t("cash","this","+"), t("cfo","this","+")],
      explanation: "Gift received is non-salary income (+). Cash increases (+). Operating inflow (+)."
    },
    {
      id: "E10",
      tier: 1,
      description: "Withdrew $300 from your checking account at an ATM.",
      correctTargets: [],
      explanation: "Trick question! Moving money between forms of cash (bank → wallet). Both are Cash & Bank Accounts. No income, no expense, no liability change."
    },
    {
      id: "E11",
      tier: 1,
      description: "Monthly student loan payment of $350 — entirely interest (you're in the grace period for principal).",
      correctTargets: [t("interest_exp","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Interest expense increases (+). Cash decreases (−). Operating outflow (−). No principal was reduced."
    },
    {
      id: "E12",
      tier: 1,
      description: "Your aunt gifted you $500 worth of index fund shares for your birthday.",
      conventions: [C_GIFTS_ARE_INCOME],
      correctTargets: [t("revenue","this","+"), t("investments","this","+")],
      explanation: "A gift is income — revenue increases (+). The shares go into your investment account, so long-term investments increase (+). No cash hit your bank account, so no cash flow effect."
    },

    {
      id: "E13",
      tier: 1,
      description: "You tutored your neighbor's kid for 3 hours ($150) in December. They'll pay you in January next year.",
      correctTargets: [t("revenue","this","+"), t("receivables","this","+"), t("cash","next","+"), t("receivables","next","-"), t("cfo","next","+")],
      explanation: "This year: you earned income — revenue increases (+). No cash yet — the neighbor owes you, creating a receivable (+). Next year: they pay you — cash increases (+), the receivable is removed (−), operating inflow (+). Revenue is recognized when earned, not when cash arrives."
    },
    {
      id: "E14",
      tier: 1,
      description: "Received a $350 medical bill from your doctor in December. Payment is due in January next year.",
      correctTargets: [t("opex","this","+"), t("current_liab","this","+"), t("current_liab","next","-"), t("cash","next","-"), t("cfo","next","-")],
      explanation: "This year: the expense is recognized when the service was received — general expenses increase (+). You haven't paid, so current liabilities increase (+). Next year: you pay the bill — current liabilities decrease (−), cash decreases (−), operating outflow (−). The expense belongs to the year you received the service, not the year you paid."
    },

    // ===== TIER 2 — Medium =====
    {
      id: "M1",
      tier: 2,
      description: "Bought a used Honda Civic for $8,000, paid in full from savings.",
      conventions: [C_DEPRECIATION_NEXT_YEAR],
      correctTargets: [t("property","this","+"), t("cash","this","-"), t("cfi","this","-"), t("depreciation","next","+"), t("property","next","-")],
      explanation: "Car is property (+). Cash decreased (−). Investing outflow (−). Next year: depreciation expense begins (+) and property value decreases (−)."
    },
    {
      id: "M2",
      tier: 2,
      description: "Bought new tires for your car: $640, paid with debit card.",
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Tires are maintenance (general expense, not CapEx) — they restore the car, not improve it. Expense (+), cash down (−)."
    },
    {
      id: "M3",
      tier: 2,
      description: "Dinner at a nice Italian restaurant for your anniversary: $180, paid by credit card. You'll pay the bill next year, plus interest.",
      conventions: [C_INTEREST_NEXT_YEAR],
      correctTargets: [t("opex","this","+"), t("current_liab","this","+"), t("interest_exp","next","+"), t("current_liab","next","-"), t("cash","next","-"), t("cfo","next","-")],
      explanation: "Dining expense (+). Current liabilities rise (+). Next year: interest is charged (+), bill paid — current liabilities down (−), cash down (−), operating outflow (−)."
    },
    {
      id: "M4",
      tier: 2,
      description: "Received $420 in quarterly dividends from your stock portfolio, automatically reinvested.",
      correctTargets: [t("revenue","this","+"), t("investments","this","+")],
      explanation: "Dividends are income (+) even when reinvested. Investment value increases (+). No cash flow since auto-reinvested."
    },
    {
      id: "M5",
      tier: 2,
      description: "Sold 50 shares of Apple stock for $9,500 (originally bought for $7,000).",
      correctTargets: [t("gain_loss","this","+"), t("cash","this","+"), t("investments","this","-"), t("cfi","this","+")],
      explanation: "You sold for more than you paid — a realized gain (+). Cash increases by the sale proceeds (+). The investment is removed from long-term investments (−). The full sale proceeds are an investing cash inflow (+). Note: the gain is just the $2,500 difference, but cash and CFI reflect the full $9,500 received."
    },
    {
      id: "M6",
      tier: 2,
      description: "It's July. You signed a 12-month apartment lease: paid first month's rent ($1,200) plus a $1,200 refundable security deposit. You'll get the deposit back when the lease ends next June.",
      conventions: ["Only record the effects of these two payments (first month's rent and deposit) — ignore the remaining 11 months of rent."],
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("receivables","this","+"), t("cfo","this","-"), t("cash","next","+"), t("receivables","next","-"), t("cfo","next","+")],
      explanation: "This year: rent is a general expense (+). Cash decreases for rent + deposit (−). The refundable deposit is a receivable — the landlord owes it back (+). Operating outflow (−). Next year: the lease ends and the deposit is returned — cash increases (+), the receivable is removed (−), operating inflow (+). The deposit is NOT an expense at any point — it's your money held by the landlord."
    },
    {
      id: "M7",
      tier: 2,
      description: "Your car's value decreased from $18,000 to $15,600 over the past year.",
      conventions: [C_NO_FUTURE_PROJECTION],
      correctTargets: [t("depreciation","this","+"), t("property","this","-")],
      explanation: "Depreciation expense increases (+). Property value decreases (−). Non-cash — no cash flow impact."
    },
    {
      id: "M8",
      tier: 2,
      description: "Transferred $500 from checking to your Roth IRA and bought an index fund.",
      correctTargets: [t("cash","this","-"), t("investments","this","+"), t("cfi","this","-")],
      explanation: "NOT an expense. Cash decreases (−), investment increases (+). Asset form changed. Investing outflow (−)."
    },
    {
      id: "M9",
      tier: 2,
      description: "Earned $800 freelancing as a graphic designer, paid via PayPal.",
      correctTargets: [t("revenue","this","+"), t("cash","this","+"), t("cfo","this","+")],
      explanation: "Freelance income (+). Cash increases (+). Operating inflow (+)."
    },
    {
      id: "M10",
      tier: 2,
      description: "Bought a MacBook Pro for $2,499 on your credit card. You'll pay the bill next year, plus interest.",
      conventions: [C_INTEREST_NEXT_YEAR, C_DEPRECIATION_NEXT_YEAR],
      correctTargets: [t("property","this","+"), t("current_liab","this","+"), t("interest_exp","next","+"), t("current_liab","next","-"), t("cash","next","-"), t("cfo","next","-"), t("depreciation","next","+"), t("property","next","-")],
      explanation: "Laptop is property (+). Current liabilities rise (+). Next year: interest charged (+), bill paid (current liabilities −, cash −, operating outflow −), depreciation expense begins (+), and property value decreases (−)."
    },
    {
      id: "M11",
      tier: 2,
      description: "Received a $3,200 federal tax refund deposited into your bank account.",
      conventions: [C_TAX_REFUND_REVERSAL],
      correctTargets: [t("opex","this","-"), t("cash","this","+"), t("cfo","this","+")],
      explanation: "NOT income — it's a return of overpaid taxes. The overpayment reverses part of your tax expense (−). Cash increases (+). Operating inflow (+). No revenue — a refund is a correction, not new earnings."
    },
    {
      id: "M12",
      tier: 2,
      description: "Paid $6,500 in estimated quarterly federal income taxes.",
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Income taxes are a general expense (+). Cash decreases (−). Operating outflow (−)."
    },
    {
      id: "M13",
      tier: 2,
      description: "Sold your old bicycle on Craigslist for $150 (you originally paid $300 for it).",
      correctTargets: [t("gain_loss","this","-"), t("cash","this","+"), t("property","this","-"), t("cfi","this","+")],
      explanation: "Sold below cost — a realized loss (−). Cash increases (+). Property removed (−). Investing inflow (+)."
    },
    {
      id: "M14",
      tier: 2,
      description: "Your employer matched $375 into your 401(k) this month.",
      correctTargets: [t("revenue","this","+"), t("investments","this","+")],
      explanation: "Employer match is compensation income (+). Investment increases (+). No cash hits your bank."
    },

    {
      id: "M15",
      tier: 2,
      description: "Your freelance client finally paid the $2,000 invoice you sent them last month.",
      conventions: [cResolution("The revenue was already recorded when you completed the work — only record the effects of receiving this payment.")],
      correctTargets: [t("cash","this","+"), t("receivables","this","-"), t("cfo","this","+")],
      explanation: "This is a resolution event — you're collecting on work already done. Cash arrives (+). The receivable is removed (−) — they no longer owe you. Operating inflow (+). No revenue here — income was already recognized when you earned it. This is just converting a receivable into cash."
    },
    {
      id: "M16",
      tier: 2,
      description: "Paid $1,800 upfront for a home warranty plan covering all of next year.",
      correctTargets: [t("cash","this","-"), t("prepaid","this","+"), t("cfo","this","-"), t("opex","next","+"), t("prepaid","next","-")],
      explanation: "Cash leaves now (−). The warranty is a prepaid asset — you paid for coverage you haven't used yet (+). Operating outflow (−). Next year: as you consume the coverage, the prepaid decreases (−) and the expense is recognized (+). The expense matches the period when the benefit is received, not when cash was paid."
    },
    {
      id: "M17",
      tier: 2,
      description: "Your mechanic replaced your brake pads in December: $900. You'll pay the bill in January next year.",
      correctTargets: [t("opex","this","+"), t("current_liab","this","+"), t("current_liab","next","-"), t("cash","next","-"), t("cfo","next","-")],
      explanation: "This year: the repair is a general expense (+) — brake pads are maintenance, not an improvement. You haven't paid, so current liabilities increase (+). Next year: you pay the bill — current liabilities decrease (−), cash decreases (−), operating outflow (−). The expense belongs to the year you received the service, not the year you paid."
    },
    {
      id: "M18",
      tier: 2,
      description: "Returned a defective blender ($80) to the store. The refund was credited to your debit card a few days later.",
      correctTargets: [t("opex","this","-"), t("cash","this","+"), t("cfo","this","+")],
      explanation: "A refund undoes the original transaction — general expenses decrease (−) because it's as if the purchase never happened. Cash returns (+). Operating inflow (+). This is NOT revenue and NOT a gain — it's a reversal. Compare this to losing a prepaid asset (like a resort going bankrupt): there, nothing is being undone, so the loss goes to Gains/Losses instead."
    },

    // ===== TIER 3 — Hard =====
    {
      id: "H1",
      tier: 3,
      description: "Paid $340 credit card minimum payment: $45 was interest, $295 reduced the balance.",
      conventions: [C_CC_IS_OPERATING],
      correctTargets: [t("interest_exp","this","+"), t("current_liab","this","-"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Interest expense (+). Current liabilities decrease (−) as the balance is paid down. Cash decreases (−). Operating outflow (−). Credit cards are revolving operational debt, so the entire payment — interest and principal — is an operating cash flow, unlike structured long-term debt where principal payments are financing activities."
    },
    {
      id: "H2",
      tier: 3,
      description: "Kitchen renovation for $15,000 via a home equity line of credit (HELOC). The appraiser says it added $20,000 to your home's value.",
      correctTargets: [t("property","this","+"), t("mortgage_debt","this","+"), t("cfi","this","-"), t("cff","this","+")],
      explanation: "Home value increases (property +, CapEx not repair). HELOC creates mortgage debt (+). Investing outflow (−) funded by financing inflow (+)."
    },
    {
      id: "H3",
      tier: 3,
      description: "Fixed a leaky roof for $3,200, paid from savings.",
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Roof REPAIR is a general expense (+), not CapEx (Property & Equipment). The key distinction is nature, not dollar amount: a repair restores something to its original working condition — it doesn't extend its useful life, add new capability, or increase its value beyond what it was before. Fixing a leak puts the roof back to 'not leaking,' which is how it was supposed to be. Compare this to a kitchen renovation that genuinely adds new value. Cash decreases (−). Operating outflow (−)."
    },
    {
      id: "H4",
      tier: 3,
      description: "Took out a $25,000 personal loan from the bank, deposited into your checking account.",
      correctTargets: [t("other_lt_debt","this","+"), t("cash","this","+"), t("cff","this","+")],
      explanation: "Borrowing is NOT income. Long-term debt increases (+). Cash increases (+). Financing inflow (+). Net worth unchanged."
    },
    {
      id: "H5",
      tier: 3,
      description: "Made an extra $2,000 principal payment on your mortgage (beyond the required monthly payment).",
      correctTargets: [t("mortgage_debt","this","-"), t("cash","this","-"), t("cff","this","-")],
      explanation: "Paying down debt is NOT an expense. Mortgage debt decreases (−). Cash decreases (−). Financing outflow (−). No income statement impact."
    },
    {
      id: "H6",
      tier: 3,
      description: "Your home's market value increased from $350,000 to $385,000 this year (unrealized).",
      conventions: [C_COST_BASIS],
      correctTargets: [],
      explanation: "Trick question! Nothing happens in the financial statements. The home is worth more, but you haven't sold it. Unrealized gains are not recognized — no revenue, no gain/loss, no asset adjustment, no cash movement. The property stays at its recorded value until a transaction occurs (like a sale). This is the same principle behind why stock portfolios don't generate 'income' from price increases until you sell."
    },
    {
      id: "H7",
      tier: 3,
      description: "Bought a $10,000 Certificate of Deposit (CD) maturing in 18 months.",
      correctTargets: [t("cash","this","-"), t("investments","this","+"), t("cfi","this","-")],
      explanation: "Cash decreases (−). CD is a long-term investment (+). Investing outflow (−). No expense — just an asset swap."
    },
    {
      id: "H8",
      tier: 3,
      description: "Monthly mortgage payment of $1,850: $680 principal + $920 interest + $250 escrow (property tax & insurance).",
      correctTargets: [t("interest_exp","this","+"), t("opex","this","+"), t("mortgage_debt","this","-"), t("cash","this","-"), t("cfo","this","-"), t("cff","this","-")],
      explanation: "Interest expense (+). Escrow is a general expense (+). Mortgage debt decreases (−). Cash decreases (−). Operating outflow for interest + escrow (−). Financing outflow for principal (−)."
    },
    {
      id: "H9",
      tier: 3,
      description: "Lent $2,000 to your friend in November. They'll pay you back in full in March next year.",
      conventions: [C_LENDING_IS_INVESTING],
      correctTargets: [t("cash","this","-"), t("receivables","this","+"), t("cfi","this","-"), t("cash","next","+"), t("receivables","next","-"), t("cfi","next","+")],
      explanation: "This year: cash leaves (−), receivable created — your friend owes you (+), investing outflow (−). Next year: friend repays — cash returns (+), receivable removed (−), investing inflow (+). NOT an expense or income at any point — it's lending and getting your money back."
    },
    {
      id: "H10",
      tier: 3,
      description: "Your friend defaulted on the $2,000 loan you gave them earlier this year. You won't get repaid.",
      conventions: [cResolution("The original loan was already recorded — only record the effects of the default.")],
      correctTargets: [t("gain_loss","this","-"), t("receivables","this","-")],
      explanation: "This is a resolution event — the loan was already on your books as a receivable. The default destroys that asset: receivable is written off (−) and a loss is recognized (−). The loss hits the income statement now, not when you originally lent the money. No cash moves — the cash left your account when you made the loan."
    },
    {
      id: "H11",
      tier: 3,
      description: "Paid $3,500 for 6 months of car insurance coverage starting January next year.",
      correctTargets: [t("cash","this","-"), t("prepaid","this","+"), t("cfo","this","-"), t("opex","next","+"), t("prepaid","next","-")],
      explanation: "Cash leaves now (−). Coverage doesn't start until next year, so it's entirely a prepaid asset (+) — no expense yet. Operating outflow (−). Next year: the coverage is consumed — prepaid decreases (−) and the expense is recognized (+)."
    },
    {
      id: "H12",
      tier: 3,
      description: "In December, you bought a new iPhone for $1,199 on a 24-month 0% installment plan. Monthly payments of ~$50 start in January next year.",
      conventions: [C_DEPRECIATION_NEXT_YEAR],
      correctTargets: [t("property","this","+"), t("current_liab","this","+"), t("other_lt_debt","this","+"), t("depreciation","next","+"), t("property","next","-"), t("current_liab","next","-"), t("cash","next","-"), t("cff","next","-")],
      explanation: "This year: phone is property (+). Installments split — current liabilities for the first 12 months of payments (+), other long-term debt for months 13–24 (+). 0% = no interest. Next year: monthly payments begin — current liabilities decrease (−), cash decreases (−), financing outflow (−). The phone also depreciates — expense (+) and property value decreases (−)."
    },
    {
      id: "H13",
      tier: 3,
      description: "Your previous landlord returned your $950 security deposit.",
      conventions: [cResolution("The deposit was already recorded as a receivable — only record the effects of getting it back.")],
      correctTargets: [t("cash","this","+"), t("receivables","this","-"), t("cfo","this","+")],
      explanation: "This is a resolution event — you're recovering a deposit already on your books. Cash increases (+) as the receivable converts back to cash (−). Operating inflow (+). This is NOT income — you're getting your own money back. No income statement impact."
    },
    {
      id: "H14",
      tier: 3,
      description: "Spent $12,000 on MBA tuition, paid with a new student loan.",
      conventions: [C_LOAN_FUNDED_GROSS],
      correctTargets: [t("opex","this","+"), t("other_lt_debt","this","+"), t("cff","this","+"), t("cfo","this","-")],
      explanation: "Education is a general expense (+) — no 'human capital' asset in accounting. Student loan creates long-term debt (+). Two cash flow effects: the loan proceeds are a financing inflow (+), and the tuition payment is an operating outflow (−). Cash is net zero — the loan funds came in and went straight out to the school."
    },
    {
      id: "H15",
      tier: 3,
      description: "Completed a $5,000 freelance project in November. The client paid $2,000 now and will pay the remaining $3,000 in February next year.",
      correctTargets: [t("revenue","this","+"), t("cash","this","+"), t("receivables","this","+"), t("cfo","this","+"), t("cash","next","+"), t("receivables","next","-"), t("cfo","next","+")],
      explanation: "This year: the full $5,000 is revenue (+) — recognized when earned. $2,000 cash arrives (+). The remaining $3,000 is a receivable (+). Operating inflow (+). Next year: the client pays the balance — cash increases (+), receivable removed (−), operating inflow (+). Revenue was already recognized last year, so no income statement effect next year."
    },
    {
      id: "H16",
      tier: 3,
      description: "Your contractor finished a bathroom remodel in December: $8,000 total. You paid $5,000 cash and owe the remaining $3,000 due in January next year.",
      correctTargets: [t("property","this","+"), t("cash","this","-"), t("current_liab","this","+"), t("cfi","this","-"), t("current_liab","next","-"), t("cash","next","-"), t("cfi","next","-")],
      explanation: "This year: the remodel adds lasting value — property increases (+). Cash decreases for $5,000 paid (−). The $3,000 balance is a current liability (+). Investing outflow (−). Next year: you pay the remaining $3,000 — current liabilities decrease (−), cash decreases (−), investing outflow (−). The full improvement is on the Balance Sheet from this year regardless of when you finish paying."
    },
    {
      id: "H17",
      tier: 3,
      description: "Booked $2,500 in flights for a vacation next year. Charged to your credit card — bill due next year, plus interest.",
      conventions: [C_INTEREST_NEXT_YEAR],
      correctTargets: [t("prepaid","this","+"), t("current_liab","this","+"), t("opex","next","+"), t("prepaid","next","-"), t("interest_exp","next","+"), t("current_liab","next","-"), t("cash","next","-"), t("cfo","next","-")],
      explanation: "Flights for next year are a prepaid asset (+). Credit card balance increases (+). Next year: the trip happens — prepaid consumed (−) and expense recognized (+). Interest is charged on the carried balance (+). You pay the credit card bill — current liabilities decrease (−), cash decreases (−), operating outflow (−)."
    },
    {
      id: "H18",
      tier: 3,
      description: "The vacation resort you prepaid $3,000 for went bankrupt. Your booking is cancelled and you won't get a refund.",
      correctTargets: [t("gain_loss","this","-"), t("prepaid","this","-")],
      explanation: "The prepaid vacation was an asset on your balance sheet. The bankruptcy destroyed that asset — it's gone with no recovery. The prepaid is written off (−) and a loss is recognized on the income statement (−). This is NOT an expense reversal — nothing is being undone or refunded. Compare this to returning a defective blender: there, you get your money back and the original expense is reversed. Here, the asset is simply destroyed, so it's a loss on disposal."
    },

    // ===== EASY (continued) =====
    {
      id: "E15",
      tier: 1,
      description: "Donated $100 cash to a local food bank.",
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Charitable donations are a general expense (+). Cash decreases (−). Operating outflow (−)."
    },
    {
      id: "E16",
      tier: 1,
      description: "Bought $500 worth of Bitcoin using funds from your checking account.",
      correctTargets: [t("cash","this","-"), t("investments","this","+"), t("cfi","this","-")],
      explanation: "Cryptocurrency is treated as an investment asset. Cash decreases (−), investments increase (+). Buying an asset is an investing outflow (−). This is NOT an expense — you exchanged one asset for another."
    },
    {
      id: "E17",
      tier: 1,
      description: "Your bank charged you a $35 overdraft fee, deducted directly from your checking account.",
      correctTargets: [t("opex","this","+"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Bank fees are a general expense (+). Cash decreases (−). Operating outflow (−)."
    },
    {
      id: "E18",
      tier: 1,
      description: "A meal kit subscription you forgot to cancel auto-charged $75 to your credit card. The food was delivered but you threw it all away.",
      conventions: [C_CHARGE_ONLY],
      correctTargets: [t("opex","this","+"), t("current_liab","this","+")],
      explanation: "Whether you use a service or not, the expense is recognized when incurred — general expenses increase (+). Credit card balance increases (+). No cash flow until the bill is paid. Wasting the food doesn't change the accounting."
    },

    // ===== MEDIUM (continued) =====
    {
      id: "M19",
      tier: 2,
      description: "Your wallet was stolen on the subway containing $80 in cash.",
      conventions: [C_THEFT_IS_LOSS],
      correctTargets: [t("gain_loss","this","-"), t("cash","this","-"), t("cfo","this","-")],
      explanation: "Theft is a casualty loss (−). Cash decreases (−). Although theft isn't a voluntary activity, the cash physically left — it's recorded as an operating outflow (−) since it doesn't fit investing or financing."
    },
    {
      id: "M20",
      tier: 2,
      description: "A company you own stock in announced a 2-for-1 stock split. You now have twice as many shares.",
      correctTargets: [],
      explanation: "Trick question! A stock split doubles your shares but halves the price per share. The total value of your investment is unchanged — no financial impact to record."
    },
    {
      id: "M21",
      tier: 2,
      description: "You threw away a broken television that couldn't be repaired. (It was originally recorded as Property & Equipment.)",
      correctTargets: [t("gain_loss","this","-"), t("property","this","-")],
      explanation: "Disposing of a worthless asset removes it from your balance sheet — property decreases (−). Since you received nothing for it, the full amount is a loss on disposal (−). No cash moves."
    },
    {
      id: "M22",
      tier: 2,
      description: "You opened a new credit card and received a $200 sign-up bonus, applied as a statement credit to your balance.",
      correctTargets: [t("revenue","this","+"), t("current_liab","this","-")],
      explanation: "A sign-up bonus is income — revenue increases (+). The statement credit reduces your credit card balance — current liabilities decrease (−). No cash physically hit your bank account."
    },
    {
      id: "M23",
      tier: 2,
      description: "You inherited a vacation cabin from your grandparents, free and clear of any mortgage.",
      conventions: [C_GIFTS_ARE_INCOME],
      correctTargets: [t("revenue","this","+"), t("property","this","+")],
      explanation: "An inheritance is income — revenue increases (+). You gained a long-term asset — property increases (+). No cash was involved, so no cash flow entries."
    },
    {
      id: "M24",
      tier: 2,
      description: "The city tax assessor increased your home's taxable value by $50,000 for property tax purposes. No tax bill has been sent yet.",
      correctTargets: [],
      explanation: "Trick question! A tax assessment is a government valuation for calculating future property taxes — it is not a transaction. No bill has been issued yet, no cash has moved, and the market value of your home may be completely different from the assessed value. Nothing to record."
    },
    {
      id: "M25",
      tier: 2,
      description: "It's January. You prepaid your apartment's entire year of rent last December. Now you're consuming that prepaid asset as you live there.",
      conventions: [cResolution("The original payment was already recorded — only record the effects of consuming the prepaid.")],
      correctTargets: [t("prepaid","this","-"), t("opex","this","+")],
      explanation: "This is a resolution event — you're using up an asset you already paid for. The prepaid asset decreases (−) as the coverage is consumed, and the rent expense is recognized (+). No cash moves now — the cash left your account last year when you made the payment."
    },
    {
      id: "M26",
      tier: 2,
      description: "Bought a $20 scratch-off lottery ticket with cash and won $500 instantly. The clerk handed you the winnings in cash.",
      conventions: [C_GROSS_NOT_NET],
      correctTargets: [t("opex","this","+"), t("revenue","this","+"), t("cash","this","+"), t("cfo","this","+")],
      explanation: "Two events in one. The $20 ticket is a general expense (+). The $500 prize is income — revenue (+). Net cash increased (+) and it's an operating inflow (+). Both the expense and the income are recorded separately even though they happened together."
    },
    {
      id: "M27",
      tier: 2,
      description: "Made your final $400 payment on your auto loan, entirely clearing the debt. The entire payment was principal.",
      correctTargets: [t("other_lt_debt","this","-"), t("cash","this","-"), t("cff","this","-")],
      explanation: "The last principal payment removes the remaining long-term debt (−). Cash decreases (−). Paying off debt principal is a financing outflow (−). No expense — reducing a liability is not the same as incurring a cost."
    },

    // ===== HARD (continued) =====
    {
      id: "H19",
      tier: 3,
      description: "You designed a website for a local bakery. Instead of paying you cash, they gave you a used espresso machine worth $400.",
      conventions: [C_DEPRECIATION_NEXT_YEAR],
      correctTargets: [t("revenue","this","+"), t("property","this","+"), t("depreciation","next","+"), t("property","next","-")],
      explanation: "This is a barter transaction. You earned income — revenue increases (+). Instead of cash, you received a durable asset — property increases (+). No cash changed hands, so no cash flow entries. Next year: the espresso machine depreciates — expense (+) and property value decreases (−)."
    },
    {
      id: "H20",
      tier: 3,
      description: "Used a $10,000 draw from your Home Equity Line of Credit (HELOC) to entirely pay off your high-interest credit card balance.",
      correctTargets: [t("mortgage_debt","this","+"), t("current_liab","this","-"), t("cff","this","+"), t("cfo","this","-")],
      explanation: "Debt consolidation. HELOC increases mortgage debt (+), generating a financing inflow (+). That cash is immediately used to pay off the credit card — current liabilities decrease (−), operating outflow (−). Net cash is zero — money flowed through your accounts from one creditor to another."
    },
    {
      id: "H21",
      tier: 3,
      description: "You told your friend they don't need to pay back the $100 they borrowed from you last year.",
      conventions: [cResolution("The original loan was already recorded as a receivable — only record the effects of forgiving the debt.")],
      correctTargets: [t("gain_loss","this","-"), t("receivables","this","-")],
      explanation: "This is a resolution event — you're writing off a receivable. The receivable is removed (−) and a loss is recognized (−). Forgiving a debt has the same accounting effect as a default: the asset is destroyed and the loss hits the income statement now."
    },
    {
      id: "H22",
      tier: 3,
      description: "Your 18-month CD (Certificate of Deposit) matured. The bank deposited the original $10,000 principal plus $750 in accrued interest into your checking account.",
      correctTargets: [t("cash","this","+"), t("investments","this","-"), t("revenue","this","+"), t("cfi","this","+"), t("cfo","this","+")],
      explanation: "The CD matures, returning your money. Cash increases (+). The investment is removed (−) — investing inflow (+). The $750 interest is income — revenue (+) — operating inflow (+). Two different cash flow categories in one deposit: investing for the principal return, operating for the interest."
    },
    {
      id: "H23",
      tier: 3,
      description: "Wired a $15,000 refundable earnest money deposit to an escrow company for a house you are trying to buy.",
      correctTargets: [t("cash","this","-"), t("receivables","this","+"), t("cfi","this","-")],
      explanation: "Earnest money is a refundable deposit held by a third party — it's a receivable (+) because you can get it back if the deal falls through. Cash decreases (−). Since it's part of a home purchase process, it's an investing outflow (−). This is NOT an expense — you still own the money, it's just held elsewhere."
    },
    {
      id: "H24",
      tier: 3,
      description: "Refinanced your $20,000 student loan with a new lender at a lower interest rate. The new bank paid off the old bank directly — no cash touched your account.",
      correctTargets: [],
      explanation: "Trick question! One liability is extinguished and an identical one takes its place — net zero change on the balance sheet. Since the banks handled the transfer directly and no cash touched your accounts, there are no cash flow entries either. The only real change is a lower interest rate, which affects future payments but has no current financial statement impact."
    },
    {
      id: "H25",
      tier: 3,
      description: "Your $5,000 corporate bond accrued $250 in interest this year, but the issuer won't pay the cash until next year.",
      correctTargets: [t("revenue","this","+"), t("receivables","this","+"), t("cash","next","+"), t("receivables","next","-"), t("cfo","next","+")],
      explanation: "This year: interest is earned when it accrues, not when cash arrives — revenue increases (+). The issuer owes you, creating a receivable (+). Next year: the cash arrives (+), the receivable is cleared (−), and it's an operating inflow (+)."
    }
  ];

  var DIFFICULTY_CONFIGS = {
    1: {
      name: "Beginner",
      description: "Clear-cut transactions, mostly single-year effects",
      tiers: [1],
      rounds: 10,
      pointsPerHit: 50,
      penaltyPerFalsePositive: 25,
      perfectMultiplier: 1.5,
      streakBonus: 10
    },
    2: {
      name: "Intermediate",
      description: "Multi-statement effects and some tricky classifications",
      tiers: [1, 2],
      rounds: 10,
      pointsPerHit: 75,
      penaltyPerFalsePositive: 40,
      perfectMultiplier: 2.0,
      streakBonus: 25
    },
    3: {
      name: "Expert",
      description: "Split transactions, multi-year effects, and counterintuitive scenarios",
      tiers: [1, 2, 3],
      rounds: 10,
      pointsPerHit: 100,
      penaltyPerFalsePositive: 50,
      perfectMultiplier: 2.5,
      streakBonus: 50
    }
  };

  function shuffleArray(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function getScenariosForDifficulty(level) {
    var config = DIFFICULTY_CONFIGS[level];
    if (!config) return [];
    var pool = SCENARIOS.filter(function (s) {
      return config.tiers.indexOf(s.tier) !== -1;
    });
    var shuffled = shuffleArray(pool);
    return shuffled.slice(0, config.rounds);
  }

  function getLineItemsByStatement(statementId) {
    return LINE_ITEMS.filter(function (li) {
      return li.statement === statementId;
    });
  }

  function getChildrenOf(parentId) {
    return LINE_ITEMS.filter(function (li) {
      return li.parent === parentId;
    });
  }

  return {
    LINE_ITEMS: LINE_ITEMS,
    STATEMENTS: STATEMENTS,
    SCENARIOS: SCENARIOS,
    DIFFICULTY_CONFIGS: DIFFICULTY_CONFIGS,
    shuffleArray: shuffleArray,
    getScenariosForDifficulty: getScenariosForDifficulty,
    getLineItemsByStatement: getLineItemsByStatement,
    getChildrenOf: getChildrenOf
  };
})();
