window.GameUI = (function () {
  "use strict";

  var els = {};
  var hintsVisible = false;
  var tutorialStep = 0;
  var tutorialMode = false;
  var tutorialGuideStep = 0;
  var expandedParents = {};
  var guideOpen = false;
  var guideExpandedSections = {};
  var GUIDE_STORAGE_KEY = "accounting_game_guide_state";
  var lastRenderedRound = -1;

  var TUTORIAL_STEPS = [
    {
      title: "Welcome to Perfectly Balanced",
      body: '<p>In this game, you\'ll see everyday personal transactions and figure out how each one affects the <strong>three financial statements</strong>:</p>' +
        '<ul><li><strong>Income Statement</strong> — did you earn income or incur an expense?</li>' +
        '<li><strong>Balance Sheet</strong> — did your assets, liabilities, or net worth change?</li>' +
        '<li><strong>Cash Flow Statement</strong> — did cash move, and was it from operations, investing, or financing?</li></ul>' +
        '<p>You\'ll classify effects for <strong>This Year</strong> and <strong>Next Year</strong>. Most transactions affect multiple statements at once — that\'s the whole point.</p>'
    },
    {
      title: "The + / − Sign Convention",
      body: '<p>After selecting a line item, you specify its <strong>direction</strong>:</p>' +
        '<div class="tutorial-signs">' +
        '<div class="tutorial-sign-row"><span class="tutorial-badge-plus">+</span> <strong>Increase</strong> — the line item goes up</div>' +
        '<div class="tutorial-sign-row"><span class="tutorial-badge-minus">−</span> <strong>Decrease</strong> — the line item goes down</div></div>' +
        '<p>Click once for <strong>+</strong>, click again for <strong>−</strong>, click a third time to deselect.</p>' +
        '<p>Important: <strong>+</strong> doesn\'t mean "good." An expense increasing (+) means you spent more. A liability decreasing (−) means you paid off debt. Think of + and − as direction of movement, not whether it\'s positive or negative for you.</p>'
    },
    {
      title: "Expanding Line Items",
      body: '<p>Some line items have <strong>sub-items</strong>. Click a category header to expand it:</p>' +
        '<div class="tutorial-answer">' +
        '<div class="tutorial-answer-row">▸ <strong>Current Assets</strong> — click to expand</div>' +
        '<div class="tutorial-answer-row" style="padding-left:24px">Cash & Equivalents</div>' +
        '<div class="tutorial-answer-row" style="padding-left:24px">Accounts Receivable</div>' +
        '<div class="tutorial-answer-row" style="padding-left:24px">Prepaid Expenses</div></div>' +
        '<p>You always select <strong>specific sub-items</strong>, never the parent category. The parent shows a count badge when its children are tagged.</p>' +
        '<p>Click a parent row to expand it, then click the specific sub-item to tag it.</p>'
    },
    {
      title: "Income Statement: Revenue",
      body: '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>Revenue</strong> covers all income you receive: salary, freelance pay, interest earned on savings, dividends from investments, gifts received, employer 401(k) matches.</div></div>' +
        '<p><strong>Key concept:</strong> Revenue means you are <em>richer</em> — your net worth went up because you received something of value.</p>' +
        '<p><strong>Common trap — not all money received is revenue:</strong></p>' +
        '<ul><li>A <strong>tax refund</strong> is NOT revenue — it\'s a return of your own overpaid money.</li>' +
        '<li>A <strong>bank loan</strong> is NOT revenue — you got cash but also got an equal debt. Net worth unchanged.</li>' +
        '<li>Getting a <strong>security deposit back</strong> is NOT revenue — it was always your asset (receivable), just held by someone else.</li></ul>'
    },
    {
      title: "Income Statement: Operating Expenses",
      body: '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>General Expenses</strong> — the everyday costs of living: rent, groceries, utilities (electricity, water, gas), health & car insurance premiums, subscriptions, personal care (haircuts), clothing, dining out, taxes, maintenance & repairs.</div>' +
        '<div class="tutorial-li-item"><strong>Depreciation & Amortization</strong> — when you buy a long-term asset (car, laptop, phone), it loses value over time. That decline in value is recognized as a <em>non-cash</em> expense. No money actually moves — it\'s an accounting adjustment that reflects wear and tear.</div></div>' +
        '<p><strong>Repairs vs. Improvements — a critical distinction:</strong></p>' +
        '<ul><li><strong>Repair</strong> (= General Expense): restores something to its original working condition. Fixing a leaky roof, replacing worn tires, repairing a broken screen. The key test: does it merely put things back to how they were supposed to be?</li>' +
        '<li><strong>Improvement</strong> (= Property & Equipment): adds new capability, extends useful life, or increases value <em>beyond</em> the original. A kitchen renovation, adding a deck, upgrading an engine. The key test: is it better than it was before, or just un-broken?</li></ul>' +
        '<p>Size doesn\'t matter — a $10,000 roof repair is still an expense; a $500 improvement is still CapEx.</p>'
    },
    {
      title: "Income Statement: Interest & Gains/Losses",
      body: '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>Interest Expense</strong> — the cost of borrowing money. This includes credit card interest, mortgage interest, student loan interest, auto loan interest, and personal loan interest. Interest is always an operating cost, even on a mortgage.</div>' +
        '<div class="tutorial-li-item"><strong>Gains / Losses on Assets</strong> — the profit (+) or loss (−) when you <em>sell</em> an asset for more or less than you paid. Sell stock at a profit? Gain (+). Sell your bicycle for less than you paid? Loss (−). A friend defaults on money you lent? Loss (−) — the receivable is now worthless.</div></div>' +
        '<p><strong>Critical rule — realized vs. unrealized:</strong></p>' +
        '<p>Gains and losses are only recognized on the Income Statement when <strong>realized</strong> — meaning you actually sold the asset or the value was permanently lost (like a loan default). If your house goes up in value but you haven\'t sold it, that\'s an <strong>unrealized gain</strong>. It changes the Balance Sheet (property value up) but does NOT appear on the Income Statement. No sale = no recognized gain.</p>'
    },
    {
      title: "Balance Sheet: Current Assets",
      body: '<p>Current assets are things you own that are <strong>cash or easily convertible to cash within a year</strong>.</p>' +
        '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>Cash & Equivalents</strong> — all liquid money: checking accounts, savings accounts, wallet cash, PayPal, Venmo balances. Moving money between these (e.g., ATM withdrawal from checking to wallet) has NO financial statement effect — it\'s just reclassifying within the same line item.</div>' +
        '<div class="tutorial-li-item"><strong>Accounts Receivable</strong> — money that someone else owes you. Security deposits held by a landlord (they owe it back to you), loans you made to friends, pending insurance reimbursements. These are assets even though you don\'t have the cash yet — someone has a legal obligation to pay you.</div>' +
        '<div class="tutorial-li-item"><strong>Prepaid Expenses</strong> — money you\'ve paid for something you haven\'t used yet. Paying 6 months of car insurance upfront creates a prepaid asset. As each month passes, a portion moves from Prepaid to General Expenses. The expense is recognized when the benefit is <em>consumed</em>, not when cash is paid.</div></div>'
    },
    {
      title: "Balance Sheet: Non-current Assets",
      body: '<p>Non-current assets are things you own that you expect to hold for <strong>more than one year</strong>.</p>' +
        '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>Property & Equipment</strong> — physical things that last multiple years: your house, car, laptop, phone, bicycle, furniture, appliances. When you buy these, it\'s called <em>capital expenditure</em> (CapEx). The cost isn\'t an immediate expense — instead, the value is spread over time through depreciation. Improvements that add lasting value (kitchen renovation) also go here.</div>' +
        '<div class="tutorial-li-item"><strong>Long-term Investments</strong> — financial assets you plan to hold long-term: stocks, index funds, 401(k) balances, IRA balances, certificates of deposit (CDs), employer matches in retirement accounts. Buying an investment is NOT an expense — you\'re exchanging one asset (cash) for another (the investment). Your total assets stay the same.</div></div>' +
        '<p><strong>Common trap:</strong> Retirement contributions and investment purchases feel like expenses because cash leaves your account. But you still own something of equal value — it\'s an asset swap, not a cost.</p>'
    },
    {
      title: "Balance Sheet: Liabilities",
      body: '<p>Liabilities are what you <strong>owe</strong> to others.</p>' +
        '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-header">Current Liabilities (due within 1 year)</div>' +
        '<div class="tutorial-li-item"><strong>Current Liabilities</strong> — anything you owe that\'s due within 12 months: unpaid credit card charges, bills payable, the current portion of installment plans. When you buy something on a credit card, the expense happens immediately but cash doesn\'t leave yet — instead, current liabilities increase. Cash decreases later when you pay the bill. If you buy a phone on a 24-month plan, the first 12 months of payments go here.</div>' +
        '<div class="tutorial-li-header">Non-current Liabilities (due after 1 year)</div>' +
        '<div class="tutorial-li-item"><strong>Mortgage & Home Equity</strong> — your mortgage balance, any HELOC (home equity line of credit), or home equity loans. These are secured by your home.</div>' +
        '<div class="tutorial-li-item"><strong>Other Long-term Debt</strong> — student loans, auto loans, personal loans, and any other borrowing with repayment beyond 12 months. The portion due after year 1 of a phone installment plan also goes here.</div></div>' +
        '<p><strong>Key insight:</strong> Taking on debt is NOT an expense. It increases both your assets (cash) and your liabilities (debt) equally — net worth unchanged.</p>'
    },
    {
      title: "Cash Flow: Operating Activities",
      body: '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>Operating Activities</strong> — cash moving in or out from your <strong>day-to-day financial life</strong>. This is the cash flow counterpart of the Income Statement.</div></div>' +
        '<p><strong>Inflows (+):</strong> salary deposited, freelance payments received, interest earned, dividends received in cash, tax refunds, security deposit refunds.</p>' +
        '<p><strong>Outflows (−):</strong> rent paid, groceries, utility bills, insurance premiums, interest payments on any debt, tax payments, any expense paid in cash or from your bank account.</p>' +
        '<p><strong>What does NOT go here:</strong></p>' +
        '<ul><li>Buying/selling long-term assets → that\'s <em>Investing</em></li>' +
        '<li>Borrowing or repaying loan <em>principal</em> → that\'s <em>Financing</em></li>' +
        '<li>Non-cash items (depreciation, unrealized gains) → no cash moved at all</li>' +
        '<li>Credit card purchases → cash hasn\'t left your account yet (it will when you pay the bill)</li></ul>'
    },
    {
      title: "Cash Flow: Investing Activities",
      body: '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>Investing Activities</strong> — cash flowing in or out from <strong>buying or selling long-term assets</strong>. Think of it as cash movements related to your "portfolio" of valuable things.</div></div>' +
        '<p><strong>Outflows (−):</strong> buying a car, purchasing stocks or index funds, contributing to a retirement account, buying a CD, lending money to someone, paying for a home renovation (CapEx).</p>' +
        '<p><strong>Inflows (+):</strong> selling a car, selling stocks, receiving repayment of a loan you made to someone.</p>' +
        '<p><strong>Key test:</strong> Did cash move because of a long-term asset being bought or sold? If yes, it\'s investing. Note that dividends received and interest from investments count as <em>Operating</em>, not Investing — only the actual purchase/sale of the asset is an investing activity.</p>' +
        '<p><strong>Auto-reinvested dividends</strong> are tricky: the dividend is Operating income, and reinvestment is an Investing outflow, but since no cash actually hits your bank account, many transactions have no cash flow entry at all.</p>'
    },
    {
      title: "Cash Flow: Financing Activities",
      body: '<div class="tutorial-li-list">' +
        '<div class="tutorial-li-item"><strong>Financing Activities</strong> — cash flowing in or out from <strong>borrowing or repaying debt principal</strong>. This is about the structure of how you fund your life, not day-to-day operations.</div></div>' +
        '<p><strong>Inflows (+):</strong> taking out a personal loan, mortgage proceeds, HELOC draw, student loan disbursement, any new borrowing.</p>' +
        '<p><strong>Outflows (−):</strong> repaying loan principal, making extra mortgage principal payments, paying down credit card balance (the principal portion).</p>' +
        '<p><strong>The big split — interest vs. principal:</strong></p>' +
        '<p>A single loan payment often splits into two cash flow categories:</p>' +
        '<ul><li><strong>Interest portion → Operating</strong> (it\'s a cost of daily life)</li>' +
        '<li><strong>Principal portion → Financing</strong> (you\'re changing your debt structure)</li></ul>' +
        '<p>This is one of the trickiest concepts in the game. A $340 credit card payment might be $45 interest (Operating) + $295 principal (Financing).</p>'
    },
    {
      title: "Let's Practice!",
      skipInGuide: true,
      body: '<p>Time to try it yourself. We\'ll walk you through two scenarios step by step.</p>' +
        '<p>The game grid will appear behind this panel. Follow the instructions to tag the correct line items, then submit your answer.</p>'
    },
    {
      type: "guided",
      title: "Practice: Receiving Salary",
      scenario: {
        id: "T1",
        description: "Your employer direct-deposited your monthly salary of $4,500.",
        correctTargets: [
          { lineItem: "revenue", period: "this", sign: "+" },
          { lineItem: "cash", period: "this", sign: "+" },
          { lineItem: "cfo", period: "this", sign: "+" }
        ],
        explanation: "Salary is revenue (+). Cash increases (+). Operating cash inflow (+)."
      },
      guide: [
        { label: "Revenue (+)", instruction: "Salary is income — click <strong>Revenue</strong> under the Income Statement.", target: "revenue", period: "this", sign: "+" },
        { label: "Cash & Equivalents (+)", instruction: "Your bank balance went up — expand <strong>Current Assets</strong> and click <strong>Cash & Equivalents</strong>.", target: "cash", period: "this", sign: "+" },
        { label: "Operating Activities (+)", instruction: "Cash came in from daily operations — click <strong>Operating Activities</strong> under Cash Flow.", target: "cfo", period: "this", sign: "+" },
        { label: "Submit", instruction: "All effects tagged! Click <strong>Submit Answer</strong> below." }
      ],
      summary: "One salary deposit touches all three financial statements at once.",
      guideBody: '<div class="tutorial-scenario">"Your employer deposited $4,500 salary."</div>' +
        '<div class="tutorial-answer">' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>Revenue</strong> — salary is income</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>Cash & Equivalents</strong> — cash goes up</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>Operating Activities</strong> — day-to-day cash inflow</div></div>' +
        '<p>Three line items affected, all increasing. No Next Year effects. One transaction touches all three financial statements.</p>'
    },
    {
      type: "guided",
      title: "Practice: Paying Rent",
      scenario: {
        id: "T2",
        description: "Paid $1,200 rent for your apartment via bank transfer.",
        correctTargets: [
          { lineItem: "opex", period: "this", sign: "+" },
          { lineItem: "cash", period: "this", sign: "-" },
          { lineItem: "cfo", period: "this", sign: "-" }
        ],
        explanation: "Rent is a general expense (+). Cash decreases (−). Operating cash outflow (−)."
      },
      guide: [
        { label: "General Expenses (+)", instruction: "Rent is a living expense — expand <strong>Operating Expenses</strong> and click <strong>General Expenses</strong>. Expenses <em>increasing</em> is <strong>+</strong>.", target: "opex", period: "this", sign: "+" },
        { label: "Cash & Equivalents (−)", instruction: "Cash left your account — click <strong>Cash & Equivalents</strong>. It starts at +, so <strong>click again</strong> to change to <strong>−</strong>.", target: "cash", period: "this", sign: "-" },
        { label: "Operating Activities (−)", instruction: "Cash flowed out for daily expenses — click <strong>Operating Activities</strong>, then <strong>click again</strong> for <strong>−</strong>.", target: "cfo", period: "this", sign: "-" },
        { label: "Submit", instruction: "All effects tagged! Click <strong>Submit Answer</strong> below." }
      ],
      summary: "Expenses <em>increasing</em> is +, cash <em>decreasing</em> is −. Signs show direction, not whether it's good or bad.",
      guideBody: '<div class="tutorial-scenario">"Paid $1,200 rent via bank transfer."</div>' +
        '<div class="tutorial-answer">' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>General Expenses</strong> — rent is an expense (expenses go up)</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-minus">−</span> <strong>Cash & Equivalents</strong> — cash goes down</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-minus">−</span> <strong>Operating Activities</strong> — cash outflow</div></div>' +
        '<p>Note: expenses <em>increasing</em> is <strong>+</strong>. Cash going <em>down</em> is <strong>−</strong>.</p>'
    },
    {
      title: "Example: Buying a Car (Multi-Year)",
      body: '<div class="tutorial-scenario">"Bought a used car for $8,000 cash."</div>' +
        '<div class="tutorial-answer"><strong>This Year:</strong>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>Property & Equipment</strong> — car is a long-term asset</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-minus">−</span> <strong>Cash & Equivalents</strong> — cash goes down</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-minus">−</span> <strong>Investing Activities</strong> — buying an asset = investing outflow</div>' +
        '<strong>Next Year:</strong>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>Depreciation & Amortization</strong> — car starts losing value</div></div>' +
        '<p>Use "Next Year" only for effects that <strong>first appear later</strong>. The car doesn\'t depreciate in the year you bought it.</p>'
    },
    {
      title: "Example: Credit Card Purchase",
      body: '<div class="tutorial-scenario">"Netflix subscription: $15.99 charged to your credit card. You\'ll pay the bill next year, plus interest."</div>' +
        '<div class="tutorial-answer"><strong>This Year:</strong>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>General Expenses</strong> — subscription expense happens now</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>Current Liabilities</strong> — liability increases</div>' +
        '<strong>Next Year:</strong>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-plus">+</span> <strong>Interest Expense</strong> — interest charged on the balance</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-minus">−</span> <strong>Current Liabilities</strong> — paying off the bill</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-minus">−</span> <strong>Cash & Equivalents</strong> — cash leaves when you pay</div>' +
        '<div class="tutorial-answer-row"><span class="tutorial-badge-minus">−</span> <strong>Operating Activities</strong> — cash outflow</div></div>' +
        '<p>Payment method matters! Credit card = no immediate cash flow. Cash doesn\'t leave until you pay the bill.</p>'
    },
    {
      title: "Common Misconceptions",
      body: '<ul class="tutorial-rules">' +
        '<li><strong>Receiving money ≠ revenue.</strong> Loans, tax refunds, and deposit refunds put cash in your account but are NOT income. A loan creates an equal debt; a refund returns your own overpayment; a deposit was always your asset.</li>' +
        '<li><strong>Paying money ≠ expense.</strong> Loan principal repayments, investment purchases, and security deposits reduce your cash but are NOT expenses. You either reduced a liability or acquired an asset of equal value.</li>' +
        '<li><strong>Unrealized gains ≠ income.</strong> If your house or stocks go up in value but you haven\'t sold, there is no gain on the Income Statement. Only the Balance Sheet changes. Gains are recognized only when <em>realized</em> (sold).</li>' +
        '<li><strong>Depreciation is non-cash.</strong> When your car loses value, that\'s an expense on the Income Statement and a reduction on the Balance Sheet, but no cash moves. No Cash Flow Statement effect.</li>' +
        '<li><strong>Interest = Operating. Principal = Financing.</strong> One loan payment often splits across both cash flow categories.</li>' +
        '<li><strong>Repair = Expense. Improvement = Asset.</strong> A $10,000 roof fix is still an expense if it only restores original condition. A $500 upgrade is an asset if it adds new lasting value.</li></ul>'
    },
    {
      title: "Key Rules & Tips",
      body: '<ul class="tutorial-rules">' +
        '<li>Only tag the <strong>event / change</strong> — not ongoing state. If cash went up this year, don\'t also tag it next year just because you still have it.</li>' +
        '<li>Use <strong>Next Year</strong> only for effects that first appear later (e.g., depreciation on a new purchase, paying off a credit card bill carried forward, expense recognition from a prepaid asset).</li>' +
        '<li>Some trick questions have <strong>no correct answers</strong> — like an ATM withdrawal (moving cash between forms). Just submit empty!</li>' +
        '<li>Pay attention to <strong>how something is paid</strong>. Cash, debit card, credit card, loan, or installment plan each create different Balance Sheet and Cash Flow effects.</li>' +
        '<li>Toggle <strong>Show Hints</strong> in the game header if you need reminders of what each line item covers.</li>' +
        '<li>When in doubt, ask yourself three questions: (1) Am I richer or poorer? (Income Statement) (2) What do I own or owe differently? (Balance Sheet) (3) Did cash physically move, and why? (Cash Flow)</li></ul>'
    }
  ];

  function init() {
    els.app = document.getElementById("app");
    els.screenStart = document.getElementById("screen-start");
    els.screenDifficulty = document.getElementById("screen-difficulty");
    els.screenGame = document.getElementById("screen-game");
    els.screenResult = document.getElementById("screen-result");
    els.screenReport = document.getElementById("screen-report");
    els.btnPlay = document.getElementById("btn-play");
    els.btnTutorial = document.getElementById("btn-tutorial");
    els.btnBackStart = document.getElementById("btn-back-start");
    els.highScoreDisplay = document.getElementById("high-score-display");
    els.difficultyCards = document.getElementById("difficulty-cards");
    els.scoreValue = document.getElementById("score-value");
    els.roundCurrent = document.getElementById("round-current");
    els.roundTotal = document.getElementById("round-total");
    els.streakValue = document.getElementById("streak-value");
    els.transactionCard = document.getElementById("transaction-card");
    els.transactionText = document.getElementById("transaction-text");
    els.gridThis = document.getElementById("grid-this");
    els.gridNext = document.getElementById("grid-next");
    els.btnSubmit = document.getElementById("btn-submit");
    els.btnHints = document.getElementById("btn-hints");
    els.resultOverlay = document.getElementById("result-overlay");
    els.resultIcon = document.getElementById("result-icon");
    els.resultTitle = document.getElementById("result-title");
    els.resultDetails = document.getElementById("result-details");
    els.resultExplanation = document.getElementById("result-explanation");
    els.resultPoints = document.getElementById("result-points");
    els.btnCloseResult = document.getElementById("btn-close-result");
    els.btnNext = document.getElementById("btn-next");
    els.reportContent = document.getElementById("report-content");
    els.btnPlayAgain = document.getElementById("btn-play-again");
    els.btnMainMenu = document.getElementById("btn-main-menu");
    els.tutorialOverlay = document.getElementById("tutorial-overlay");
    els.tutorialTitle = document.getElementById("tutorial-title");
    els.tutorialBody = document.getElementById("tutorial-body");
    els.tutorialProgress = document.getElementById("tutorial-progress");
    els.btnTutorialNext = document.getElementById("btn-tutorial-next");
    els.btnTutorialSkip = document.getElementById("btn-tutorial-skip");
    els.btnGuide = document.getElementById("btn-guide");
    els.btnQuit = document.getElementById("btn-quit");
    els.explanationBar = document.getElementById("explanation-bar");
    els.explanationBarText = document.getElementById("explanation-bar-text");
    els.guideDrawer = document.getElementById("guide-drawer");
    els.guideDrawerBody = document.getElementById("guide-drawer-body");
    els.btnGuideClose = document.getElementById("btn-guide-close");
    els.conventionsBox = document.getElementById("conventions-box");
    els.conventionsToggle = document.getElementById("conventions-toggle");
    els.conventionsBody = document.getElementById("conventions-body");

    bindEvents();
    buildGrid(els.gridThis, "this");
    buildGrid(els.gridNext, "next");
    buildGuideDrawer();

    window.GameEngine.onStateChange(onStateChange);
  }

  function bindEvents() {
    els.btnPlay.addEventListener("click", function () { showScreen("difficulty"); });
    els.btnTutorial.addEventListener("click", function () { openTutorial(); });
    els.btnBackStart.addEventListener("click", function () { showScreen("start"); });
    els.btnSubmit.addEventListener("click", function () {
      var st = window.GameEngine.getState();
      if (st.phase === "ROUND_RESULT") {
        if (tutorialMode) return;
        window.GameEngine.nextRound();
      } else {
        window.GameEngine.submitAnswer();
      }
    });
    function dismissResultOverlay() {
      hideResultOverlay();
      if (tutorialMode) {
        renderGuidedSummary(TUTORIAL_STEPS[tutorialStep]);
      } else {
        showExplanationBar();
        els.btnSubmit.textContent = "Next Round";
        els.btnSubmit.classList.add("btn-next-round");
      }
    }
    els.btnCloseResult.addEventListener("click", function () { dismissResultOverlay(); });
    els.btnNext.addEventListener("click", function () {
      if (tutorialMode) {
        dismissResultOverlay();
      } else {
        hideResultOverlay();
        hideExplanationBar();
        window.GameEngine.nextRound();
      }
    });
    els.resultOverlay.addEventListener("click", function (e) {
      if (e.target === els.resultOverlay) {
        dismissResultOverlay();
      }
    });
    els.btnPlayAgain.addEventListener("click", function () {
      var st = window.GameEngine.getState();
      window.GameEngine.selectDifficulty(st.difficulty);
    });
    els.btnMainMenu.addEventListener("click", function () {
      window.GameEngine.init();
    });

    els.btnHints.addEventListener("click", function () {
      hintsVisible = !hintsVisible;
      document.body.classList.toggle("hints-on", hintsVisible);
      els.btnHints.textContent = hintsVisible ? "Hide Hints" : "Show Hints";
    });

    els.btnTutorialNext.addEventListener("click", function () { advanceTutorial(); });
    els.btnTutorialSkip.addEventListener("click", function () { closeTutorial(); });

    els.btnGuide.addEventListener("click", function () { toggleGuide(); });
    els.btnGuideClose.addEventListener("click", function () { toggleGuide(); });
    els.conventionsToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      els.conventionsBox.classList.toggle("expanded");
    });
    els.btnQuit.addEventListener("click", function () {
      if (tutorialMode) {
        closeTutorial();
        return;
      }
      if (confirm("Quit this game and return to difficulty selection?")) {
        lastRenderedRound = -1;
        hideResultOverlay();
        closeGuide();
        showScreen("difficulty");
      }
    });

    renderDifficultyCards();

  }

  // ===== Tutorial =====

  function openTutorial() {
    tutorialStep = 0;
    tutorialMode = false;
    tutorialGuideStep = 0;
    renderTutorialStep();
    els.tutorialOverlay.classList.add("visible");
  }

  function closeTutorial() {
    els.tutorialOverlay.classList.remove("visible", "guided");
    tutorialMode = false;
    tutorialGuideStep = 0;
    showScreen("start");
  }

  function advanceTutorial() {
    tutorialStep += 1;
    if (tutorialStep >= TUTORIAL_STEPS.length) {
      closeTutorial();
    } else {
      renderTutorialStep();
    }
  }

  function renderTutorialStep() {
    var step = TUTORIAL_STEPS[tutorialStep];
    els.tutorialTitle.textContent = step.title;
    els.tutorialProgress.textContent = (tutorialStep + 1) + " / " + TUTORIAL_STEPS.length;

    if (step.type === "guided") {
      tutorialMode = true;
      tutorialGuideStep = 0;
      lastRenderedRound = -1;
      showScreen("game");
      window.GameEngine.loadTutorialScenario(step.scenario);
      els.tutorialOverlay.classList.add("guided");
      els.btnTutorialNext.style.display = "none";
      renderGuidedInstruction(step);
    } else {
      if (tutorialMode) {
        tutorialMode = false;
        els.tutorialOverlay.classList.remove("guided");
      }
      els.tutorialBody.innerHTML = step.body;
      els.btnTutorialNext.style.display = "";
      els.btnTutorialNext.textContent = tutorialStep === TUTORIAL_STEPS.length - 1 ? "Got it!" : "Next";
    }
  }

  function renderGuidedInstruction(step) {
    var html = '<div class="tutorial-checklist">';
    for (var i = 0; i < step.guide.length; i++) {
      var g = step.guide[i];
      var cls = "pending";
      var icon = "○";
      if (i < tutorialGuideStep) { cls = "done"; icon = "✓"; }
      else if (i === tutorialGuideStep) { cls = "current"; icon = "→"; }
      html += '<div class="checklist-item ' + cls + '">' + icon + ' ' + g.label + '</div>';
    }
    html += '</div>';
    var currentGuide = step.guide[tutorialGuideStep];
    if (currentGuide) {
      html += '<div class="tutorial-coach-instruction">' + currentGuide.instruction + '</div>';
    }
    els.tutorialBody.innerHTML = html;
  }

  function renderGuidedSummary(step) {
    var html = '<div class="tutorial-coach-success">Nice work!</div>';
    html += '<p>' + step.summary + '</p>';
    els.tutorialBody.innerHTML = html;
    els.btnTutorialNext.style.display = "";
    els.btnTutorialNext.textContent = tutorialStep === TUTORIAL_STEPS.length - 1 ? "Got it!" : "Next";
  }

  function checkGuidedProgress() {
    var step = TUTORIAL_STEPS[tutorialStep];
    if (!step || step.type !== "guided") return;
    var st = window.GameEngine.getState();
    if (st.phase !== "PLAYING") return;

    var newGuideStep = step.guide.length - 1;
    for (var i = 0; i < step.guide.length; i++) {
      var g = step.guide[i];
      if (!g.target) continue;
      var currentSign = window.GameEngine.isSelected(g.target, g.period);
      if (currentSign !== g.sign) {
        newGuideStep = i;
        break;
      }
    }
    if (newGuideStep !== tutorialGuideStep) {
      tutorialGuideStep = newGuideStep;
      renderGuidedInstruction(step);
    }
  }

  // ===== Guide Drawer =====

  function loadGuideState() {
    try {
      var raw = localStorage.getItem(GUIDE_STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        guideExpandedSections = parsed.expanded || {};
        return parsed.scrollTop || 0;
      }
    } catch (e) { /* ignore */ }
    guideExpandedSections = {};
    return 0;
  }

  function saveGuideState() {
    try {
      var scrollTop = els.guideDrawerBody ? els.guideDrawerBody.scrollTop : 0;
      localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify({
        expanded: guideExpandedSections,
        scrollTop: scrollTop
      }));
    } catch (e) { /* ignore */ }
  }

  function buildGuideDrawer() {
    var savedScrollTop = loadGuideState();
    var html = "";
    TUTORIAL_STEPS.forEach(function (step, idx) {
      if (step.skipInGuide) return;
      var body = step.guideBody || step.body;
      var isExpanded = guideExpandedSections[idx];
      html += '<div class="guide-section' + (isExpanded ? ' expanded' : '') + '" data-guide-idx="' + idx + '">' +
        '<div class="guide-section-header">' +
        '<span class="guide-section-arrow">▸</span>' +
        '<span class="guide-section-title">' + step.title + '</span>' +
        '</div>' +
        '<div class="guide-section-body">' + body + '</div>' +
        '</div>';
    });
    els.guideDrawerBody.innerHTML = html;

    els.guideDrawerBody.addEventListener("click", function (e) {
      var header = e.target.closest(".guide-section-header");
      if (!header) return;
      var section = header.parentElement;
      var idx = parseInt(section.dataset.guideIdx, 10);
      section.classList.toggle("expanded");
      guideExpandedSections[idx] = section.classList.contains("expanded");
      saveGuideState();
    });

    if (savedScrollTop > 0) {
      els.guideDrawerBody.scrollTop = savedScrollTop;
    }

    els.guideDrawerBody.addEventListener("scroll", function () {
      saveGuideState();
    });
  }

  function toggleGuide() {
    guideOpen = !guideOpen;
    els.guideDrawer.classList.toggle("open", guideOpen);
    document.body.classList.toggle("guide-open", guideOpen);
    els.btnGuide.textContent = guideOpen ? "Close Guide" : "Guide";

    if (guideOpen) {
      var savedScrollTop = 0;
      try {
        var raw = localStorage.getItem(GUIDE_STORAGE_KEY);
        if (raw) savedScrollTop = JSON.parse(raw).scrollTop || 0;
      } catch (e) { /* ignore */ }
      if (savedScrollTop > 0) {
        els.guideDrawerBody.scrollTop = savedScrollTop;
      }
    }
  }

  // ===== Grid =====

  function buildGrid(container, period) {
    container.innerHTML = "";
    window.GameData.STATEMENTS.forEach(function (stmt) {
      var section = document.createElement("div");
      section.className = "statement-section statement-" + stmt.id;

      var header = document.createElement("div");
      header.className = "statement-header";
      header.textContent = stmt.name;
      section.appendChild(header);

      var items = window.GameData.getLineItemsByStatement(stmt.id);
      items.forEach(function (li) {
        var row = document.createElement("div");

        if (li.isParent) {
          row.className = "line-item line-item-parent collapsed";
          row.dataset.parentId = li.id;
          row.dataset.period = period;
          row.innerHTML = '<span class="li-icon">' + li.icon + '</span>' +
            '<span class="li-name">' + li.name + '</span>' +
            '<span class="li-parent-badge"></span>' +
            '<span class="li-expand-arrow">▸</span>';

          row.addEventListener("click", function () {
            toggleParentExpand(li.id);
          });
        } else if (li.parent) {
          row.className = "line-item line-item-child";
          row.dataset.lineItem = li.id;
          row.dataset.period = period;
          row.dataset.parentFor = li.parent;
          row.style.display = "none";
          row.innerHTML = '<span class="li-icon">' + li.icon + '</span>' +
            '<span class="li-name">' + li.name + '</span>' +
            '<span class="li-hint">' + (li.hint || '') + '</span>' +
            '<span class="li-badge"></span>' +
            '<span class="li-result-label"></span>';

          row.addEventListener("click", function (e) {
            e.stopPropagation();
            var st = window.GameEngine.getState();
            if (st.phase !== "PLAYING") return;
            window.GameEngine.toggleTarget(li.id, period);
          });
        } else {
          row.className = "line-item";
          row.dataset.lineItem = li.id;
          row.dataset.period = period;
          row.innerHTML = '<span class="li-icon">' + li.icon + '</span>' +
            '<span class="li-name">' + li.name + '</span>' +
            '<span class="li-hint">' + (li.hint || '') + '</span>' +
            '<span class="li-badge"></span>' +
            '<span class="li-result-label"></span>';

          row.addEventListener("click", function () {
            var st = window.GameEngine.getState();
            if (st.phase !== "PLAYING") return;
            window.GameEngine.toggleTarget(li.id, period);
          });
        }

        section.appendChild(row);
      });

      container.appendChild(section);
    });
  }

  // ===== Expand / Collapse =====

  function toggleParentExpand(parentId) {
    expandedParents[parentId] = !expandedParents[parentId];
    applyParentExpandState(parentId);
  }

  function expandParent(parentId) {
    if (!expandedParents[parentId]) {
      expandedParents[parentId] = true;
      applyParentExpandState(parentId);
    }
  }

  function applyParentExpandState(parentId) {
    var expanded = expandedParents[parentId];

    var parentRows = document.querySelectorAll('[data-parent-id="' + parentId + '"]');
    for (var i = 0; i < parentRows.length; i++) {
      parentRows[i].classList.toggle("collapsed", !expanded);
      parentRows[i].classList.toggle("expanded", expanded);
    }

    var childRows = document.querySelectorAll('[data-parent-for="' + parentId + '"]');
    for (var j = 0; j < childRows.length; j++) {
      childRows[j].style.display = expanded ? "" : "none";
    }
  }

  function collapseAllParents() {
    expandedParents = {};
    var parentRows = document.querySelectorAll('.line-item-parent');
    for (var i = 0; i < parentRows.length; i++) {
      parentRows[i].classList.add("collapsed");
      parentRows[i].classList.remove("expanded");
    }
    var childRows = document.querySelectorAll('.line-item-child');
    for (var j = 0; j < childRows.length; j++) {
      childRows[j].style.display = "none";
    }
  }

  // ===== Screen management =====

  function closeGuide() {
    if (guideOpen) {
      guideOpen = false;
      els.guideDrawer.classList.remove("open");
      document.body.classList.remove("guide-open");
      els.btnGuide.textContent = "Guide";
    }
  }

  function showScreen(name) {
    var screens = [els.screenStart, els.screenDifficulty, els.screenGame, els.screenResult, els.screenReport];
    screens.forEach(function (s) { s.classList.remove("active"); });
    if (name !== "game") closeGuide();

    switch (name) {
      case "start":
        els.screenStart.classList.add("active");
        renderHighScores();
        break;
      case "difficulty":
        els.screenDifficulty.classList.add("active");
        break;
      case "game":
        els.screenGame.classList.add("active");
        break;
      case "result":
        els.screenResult.classList.add("active");
        break;
      case "report":
        els.screenReport.classList.add("active");
        break;
    }
  }

  // ===== Render functions =====

  function renderHighScores() {
    var scores = window.GameEngine.getHighScores();
    var configs = window.GameData.DIFFICULTY_CONFIGS;
    var html = '<div class="high-scores"><h3>High Scores</h3>';
    [1, 2, 3].forEach(function (lvl) {
      html += '<div class="hs-row"><span class="hs-label">' + configs[lvl].name + '</span><span class="hs-score">' + (scores[lvl] || 0) + '</span></div>';
    });
    html += '</div>';
    els.highScoreDisplay.innerHTML = html;
  }

  function renderDifficultyCards() {
    var configs = window.GameData.DIFFICULTY_CONFIGS;
    var html = "";
    [1, 2, 3].forEach(function (lvl) {
      var c = configs[lvl];
      html += '<button class="difficulty-card" data-level="' + lvl + '">' +
        '<div class="dc-name">' + c.name + '</div>' +
        '<div class="dc-desc">' + c.description + '</div>' +
        '<div class="dc-rounds">' + c.rounds + ' rounds</div>' +
        '</button>';
    });
    els.difficultyCards.innerHTML = html;

    els.difficultyCards.addEventListener("click", function (e) {
      var card = e.target.closest(".difficulty-card");
      if (!card) return;
      var level = parseInt(card.dataset.level, 10);
      window.GameEngine.selectDifficulty(level);
    });
  }

  function renderGameRound(st) {
    var isNewRound = st.currentRound !== lastRenderedRound;
    lastRenderedRound = st.currentRound;

    els.scoreValue.textContent = st.score;
    els.roundCurrent.textContent = st.currentRound + 1;
    els.roundTotal.textContent = st.totalRounds;
    els.streakValue.textContent = st.streak;

    if (st.currentScenario) {
      els.transactionText.textContent = st.currentScenario.description;
    }

    if (isNewRound) {
      hideExplanationBar();
      renderConventions(st.currentScenario);
      els.btnSubmit.textContent = "Submit Answer";
      els.btnSubmit.classList.remove("btn-next-round");
      collapseAllParents();
    }

    updateLineItemStates(st);
  }

  function renderConventions(scenario) {
    if (scenario && scenario.conventions && scenario.conventions.length > 0) {
      var html = "<ul>";
      scenario.conventions.forEach(function (c) {
        html += "<li>" + c + "</li>";
      });
      html += "</ul>";
      els.conventionsBody.innerHTML = html;
      els.conventionsBox.classList.add("visible");
      els.conventionsBox.classList.remove("expanded");
    } else {
      els.conventionsBox.classList.remove("visible", "expanded");
      els.conventionsBody.innerHTML = "";
    }
  }

  function updateLineItemStates(st) {
    var allItems = document.querySelectorAll(".line-item[data-line-item]");
    for (var i = 0; i < allItems.length; i++) {
      var el = allItems[i];
      var liId = el.dataset.lineItem;
      var period = el.dataset.period;
      var badge = el.querySelector(".li-badge");
      var label = el.querySelector(".li-result-label");

      el.classList.remove("selected", "sign-plus", "sign-minus", "correct", "wrong", "missed", "wrong-sign");
      if (badge) badge.textContent = "";
      if (label) label.textContent = "";

      if (st.phase === "PLAYING") {
        var sign = window.GameEngine.isSelected(liId, period);
        if (sign === "+") {
          el.classList.add("selected", "sign-plus");
          if (badge) badge.textContent = "+";
        } else if (sign === "-") {
          el.classList.add("selected", "sign-minus");
          if (badge) badge.textContent = "−";
        }
      }
    }

    updateParentBadges(st);
  }

  function updateParentBadges(st) {
    var parentRows = document.querySelectorAll(".line-item-parent");
    for (var i = 0; i < parentRows.length; i++) {
      var row = parentRows[i];
      var parentId = row.dataset.parentId;
      var period = row.dataset.period;
      var badge = row.querySelector(".li-parent-badge");
      if (!badge) continue;

      var children = window.GameData.getChildrenOf(parentId);
      var signs = [];
      children.forEach(function (child) {
        var sign = window.GameEngine.isSelected(child.id, period);
        if (sign === "+") signs.push("+");
        else if (sign === "-") signs.push("−");
      });

      if (signs.length > 0) {
        badge.textContent = signs.join(" ");
        badge.classList.add("has-selections");
      } else {
        badge.textContent = "";
        badge.classList.remove("has-selections");
      }
    }
  }

  function renderResult(st) {
    var r = st.lastResult;
    if (!r) return;

    var correctMap = {};
    r.correctTargets.forEach(function (ct) {
      correctMap[ct.lineItem + "|" + ct.period] = ct.sign;
    });
    var selectedMap = {};
    r.selected.forEach(function (s) {
      selectedMap[s.lineItem + "|" + s.period] = s.sign;
    });
    var wrongSignMap = {};
    r.wrongSigns.forEach(function (ws) {
      wrongSignMap[ws.lineItem + "|" + ws.period] = ws;
    });

    // Auto-expand parents that have result-relevant children
    var relevantItems = {};
    r.correctTargets.forEach(function (ct) { relevantItems[ct.lineItem] = true; });
    r.selected.forEach(function (s) { relevantItems[s.lineItem] = true; });

    window.GameData.LINE_ITEMS.forEach(function (li) {
      if (li.parent && relevantItems[li.id]) {
        expandParent(li.parent);
      }
    });

    var allItems = document.querySelectorAll(".line-item[data-line-item]");
    for (var i = 0; i < allItems.length; i++) {
      var el = allItems[i];
      var key = el.dataset.lineItem + "|" + el.dataset.period;
      var label = el.querySelector(".li-result-label");
      var badge = el.querySelector(".li-badge");
      el.classList.remove("selected", "sign-plus", "sign-minus", "correct", "wrong", "missed", "wrong-sign");
      if (label) label.textContent = "";
      if (badge) badge.textContent = "";

      if (correctMap[key] && selectedMap[key] && selectedMap[key] === correctMap[key]) {
        el.classList.add("correct");
        if (badge) badge.textContent = correctMap[key] === "+" ? "+" : "−";
        if (label) label.textContent = "✓ Correct (" + signLabel(correctMap[key]) + ")";
      } else if (wrongSignMap[key]) {
        el.classList.add("wrong-sign");
        if (badge) badge.textContent = wrongSignMap[key].playerSign === "+" ? "+" : "−";
        if (label) label.textContent = "~ Wrong sign (was " + signLabel(wrongSignMap[key].correctSign) + ")";
      } else if (selectedMap[key] && !correctMap[key]) {
        el.classList.add("wrong");
        if (label) label.textContent = "✗ Wrong";
      } else if (correctMap[key] && !selectedMap[key]) {
        el.classList.add("missed");
        if (badge) badge.textContent = correctMap[key] === "+" ? "+" : "−";
        if (label) label.textContent = "✗ Missed (" + signLabel(correctMap[key]) + ")";
      }
    }

    // Update parent badges for result state
    updateParentResultBadges(r);

    if (r.isPerfect) {
      els.resultIcon.textContent = "✓";
      els.resultIcon.className = "result-icon perfect";
      els.resultTitle.textContent = "Perfect!";
    } else if (r.hits.length > 0 && r.falsePositives.length === 0 && r.wrongSigns.length === 0) {
      els.resultIcon.textContent = "~";
      els.resultIcon.className = "result-icon partial";
      els.resultTitle.textContent = "Partially Correct";
    } else {
      var noTargets = r.correctTargets.length === 0 && r.falsePositives.length === 0;
      if (noTargets) {
        els.resultIcon.textContent = "✓";
        els.resultIcon.className = "result-icon perfect";
        els.resultTitle.textContent = "Perfect!";
      } else {
        els.resultIcon.textContent = "✗";
        els.resultIcon.className = "result-icon incorrect";
        els.resultTitle.textContent = "Not Quite";
      }
    }

    var detailParts = [];
    if (r.hits.length > 0) detailParts.push(r.hits.length + " correct");
    if (r.wrongSigns.length > 0) detailParts.push(r.wrongSigns.length + " wrong sign");
    if (r.misses.length > 0) detailParts.push(r.misses.length + " missed");
    if (r.falsePositives.length > 0) detailParts.push(r.falsePositives.length + " wrong");
    els.resultDetails.textContent = detailParts.join("  •  ");

    els.resultExplanation.textContent = r.scenario.explanation;
    els.resultPoints.textContent = "+" + r.points + " pts";
    els.resultPoints.className = "result-points " + (r.isPerfect ? "perfect" : "");

    showScreen("game");
    els.resultOverlay.classList.add("visible");
  }

  function updateParentResultBadges(r) {
    var parentRows = document.querySelectorAll(".line-item-parent");
    for (var i = 0; i < parentRows.length; i++) {
      var row = parentRows[i];
      var parentId = row.dataset.parentId;
      var period = row.dataset.period;
      var badge = row.querySelector(".li-parent-badge");
      if (!badge) continue;

      var children = window.GameData.getChildrenOf(parentId);
      var correctCount = 0;
      var wrongCount = 0;
      var missedCount = 0;

      children.forEach(function (child) {
        var key = child.id + "|" + period;
        var correctMap = {};
        r.correctTargets.forEach(function (ct) { correctMap[ct.lineItem + "|" + ct.period] = ct.sign; });
        var selectedMap = {};
        r.selected.forEach(function (s) { selectedMap[s.lineItem + "|" + s.period] = s.sign; });

        if (correctMap[key] && selectedMap[key] && selectedMap[key] === correctMap[key]) {
          correctCount++;
        } else if (selectedMap[key] && !correctMap[key]) {
          wrongCount++;
        } else if (correctMap[key] && !selectedMap[key]) {
          missedCount++;
        } else if (correctMap[key] && selectedMap[key] && selectedMap[key] !== correctMap[key]) {
          wrongCount++;
        }
      });

      var total = correctCount + wrongCount + missedCount;
      if (total > 0) {
        badge.textContent = correctCount + "/" + (correctCount + missedCount + wrongCount);
        if (wrongCount > 0 || missedCount > 0) {
          badge.className = "li-parent-badge has-selections result-mixed";
        } else {
          badge.className = "li-parent-badge has-selections result-perfect";
        }
      } else {
        badge.textContent = "";
        badge.className = "li-parent-badge";
      }
    }
  }

  function showExplanationBar() {
    var st = window.GameEngine.getState();
    if (st.lastResult && st.lastResult.scenario) {
      els.explanationBarText.textContent = st.lastResult.scenario.explanation;
      els.explanationBar.classList.add("visible");
    }
  }

  function hideExplanationBar() {
    els.explanationBar.classList.remove("visible");
    els.explanationBarText.textContent = "";
  }

  function hideResultOverlay() {
    els.resultOverlay.classList.remove("visible");
  }

  function renderReport(st) {
    var report = window.GameEngine.buildReport();
    var isNewHigh = window.GameEngine.saveHighScore();

    var html = '<div class="report-header">';
    html += '<div class="report-score">' + report.score + '<span class="report-score-label">Final Score</span></div>';
    if (isNewHigh) html += '<div class="new-high-score">New High Score!</div>';
    html += '</div>';

    html += '<div class="report-stats">';
    html += '<div class="stat"><div class="stat-value">' + report.accuracy + '%</div><div class="stat-label">Accuracy</div></div>';
    html += '<div class="stat"><div class="stat-value">' + report.bestStreak + '</div><div class="stat-label">Best Streak</div></div>';
    html += '<div class="stat"><div class="stat-value">' + report.perfectRounds + '/' + report.totalRounds + '</div><div class="stat-label">Perfect Rounds</div></div>';
    html += '</div>';

    var missEntries = [];
    var stmtNames = { income: "Income Statement", balance: "Balance Sheet", cashflow: "Cash Flow" };
    Object.keys(report.statementMisses).forEach(function (key) {
      if (report.statementMisses[key] > 0) {
        missEntries.push({ name: stmtNames[key], count: report.statementMisses[key] });
      }
    });
    if (missEntries.length > 0 || report.totalWrongSigns > 0) {
      html += '<div class="report-insights"><h3>Areas to Improve</h3>';
      missEntries.sort(function (a, b) { return b.count - a.count; });
      missEntries.forEach(function (me) {
        html += '<div class="insight">You missed <strong>' + me.count + '</strong> ' + me.name + ' classification' + (me.count > 1 ? 's' : '') + '</div>';
      });
      if (report.totalWrongSigns > 0) {
        html += '<div class="insight">You got the <strong>wrong sign</strong> on <strong>' + report.totalWrongSigns + '</strong> item' + (report.totalWrongSigns > 1 ? 's' : '') + ' — right line item, wrong direction</div>';
      }
      html += '</div>';
    }

    html += '<div class="answer-review"><h3>Round-by-Round Review</h3>';
    report.answers.forEach(function (a, idx) {
      var statusClass = a.isPerfect ? "review-perfect" : (a.hits.length > 0 ? "review-partial" : "review-wrong");
      html += '<div class="review-item ' + statusClass + '">';
      html += '<div class="review-header">';
      html += '<span class="review-round">Round ' + (idx + 1) + '</span>';
      html += '<span class="review-status">' + (a.isPerfect ? "✓ Perfect" : a.hits.length + "/" + a.correctTargets.length + " correct") + '</span>';
      html += '<span class="review-pts">+' + a.points + '</span>';
      html += '</div>';
      html += '<div class="review-desc">' + a.scenario.description + '</div>';

      if (!a.isPerfect) {
        if (a.wrongSigns.length > 0) {
          html += '<div class="review-wrong-signs">Wrong sign: ' + a.wrongSigns.map(function (ws) {
            return formatTarget(ws) + ' (you: ' + ws.playerSign + ', correct: ' + ws.correctSign + ')';
          }).join(", ") + '</div>';
        }
        if (a.misses.length > 0) {
          html += '<div class="review-misses">Missed: ' + a.misses.map(function (m) {
            return formatTarget(m) + ' (' + m.sign + ')';
          }).join(", ") + '</div>';
        }
        if (a.falsePositives.length > 0) {
          html += '<div class="review-fps">Wrong: ' + a.falsePositives.map(function (fp) {
            return formatTarget(fp);
          }).join(", ") + '</div>';
        }
        html += '<div class="review-explanation">' + a.scenario.explanation + '</div>';
      }
      html += '</div>';
    });
    html += '</div>';

    els.reportContent.innerHTML = html;
  }

  function signLabel(s) {
    return s === "+" ? "+" : "−";
  }

  function formatTarget(t) {
    var lineItemMap = {};
    window.GameData.LINE_ITEMS.forEach(function (li) { lineItemMap[li.id] = li; });
    var li = lineItemMap[t.lineItem];
    var name = li ? li.name : t.lineItem;
    var periodLabel = t.period === "next" ? " (Next Year)" : "";
    return name + periodLabel;
  }

  // ===== State change handler =====

  function onStateChange(st) {
    switch (st.phase) {
      case "START":
        if (!tutorialMode) showScreen("start");
        break;
      case "PLAYING":
        hideResultOverlay();
        showScreen("game");
        renderGameRound(st);
        if (tutorialMode) checkGuidedProgress();
        break;
      case "ROUND_RESULT":
        renderResult(st);
        break;
      case "GAME_OVER":
        if (tutorialMode) break;
        showScreen("report");
        renderReport(st);
        break;
    }
  }

  return {
    init: init
  };
})();
