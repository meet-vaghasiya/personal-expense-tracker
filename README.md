# Daily Spending

A small phone app that shows, day by day, what you spent, what you invested and what money came in.

- **Three tabs:** Home (month totals, need vs want, month by month chart, where it went, paid from), Transactions (day list with filters for kind, account, tag and search), Accounts (each bank, card, cash and wallet, transfers, tags, statement check, backup).
- **Buckets:** everyday spending, investment, home loan EMI and loan prepayment, money in. Every spend has a category and a Need or Want tag you can change, plus your own tags.
- **Accounts and transfers:** Kotak, HDFC, Bank of Baroda, Cash and Milkbasket wallet to start, and any credit card you add. Money moving between your own accounts is a transfer and isn't counted as spent or received: ATM withdrawals go to Cash, Milkbasket top-ups go to the Milkbasket wallet (orders are the spending), and paying a card bill moves money to the card. The same transfer seen on two statements is matched into one.
- **Credit cards:** purchases count on the day you buy, on the card. The bill payment is a transfer, so nothing is counted twice.
- **Statement check:** a bank or card statement's opening and closing balance is checked against the app. Rows missing from the app, app entries not on the statement, and balance jumps in the PDF are listed for you to fix.
- **Reads on the phone:** many Google Pay and Milkbasket screenshots at once (Milkbasket orders are split by item into dairy, snacks and drinks, groceries and so on), Google Pay statement PDFs, and bank and credit card statement PDFs. Repeats are left unticked.
- **Better screenshot reading (version 7):** the reader has no ₹ sign and skips very large text, so the app finds each ₹ by its shape, reads the page at a size the reader handles well, and reads every big amount a second time on its own line. Dark mode and coloured backgrounds are evened out first. All of this runs on the phone.
- **Change or delete:** tap any entry. To delete many at once, tap **Select** in Transactions, tick the entries (or **Select all shown**), then **Delete**. Deleting can be undone.
- **Reset:** always saves a backup file and a CSV to Downloads first, and keeps a copy you can bring back.
- **Storage:** everything is kept in the phone's own database (IndexedDB) for this site, and the app asks Chrome not to clear it. Data from earlier versions is copied over on first open, and the old copy is left in place.

- Share a Google Pay screenshot or statement PDF to it from your gallery or files. It reads the picture on your phone and shows what it found so you can check it before adding.
- Everything stays on your phone. The app makes no network calls once installed: the text reader (Tesseract) and PDF reader (pdf.js) are bundled in `vendor/`.
- Save a backup file now and then from Accounts > Backup, because clearing Chrome's data for this site or uninstalling the app would erase your entries.

## Put it online (GitHub Pages, free)

The code goes online; your spending never does.

1. On a computer, sign in to github.com and create a new **public** repository, for example `personal-expense-tracker`.
2. Open the repository, choose **Add file → Upload files**, and drag in everything inside this folder (keep the `icons` and `vendor` folders).
3. Go to **Settings → Pages**. Under Branch, pick `main` and `/ (root)`, then Save.
4. After a minute, your app is at `https://YOUR-USERNAME.github.io/personal-expense-tracker/`.

## Install it on your Android phone

1. Open that address in Chrome on your phone.
2. Tap **Install on this phone** on the page, or Chrome's ⋮ menu → **Install app** (or Add to Home screen → Install).
3. Open it once while online so it can store its reader for offline use.

Now, in your gallery, open a Google Pay screenshot, tap **Share**, and pick **Spending**.

Sharing into the app works on Android with Chrome. On an iPhone you can still use the "Pick screenshots or a PDF" button.

## Updating the installed app

Nothing to do on the phone. Every time the app is opened it loads the page fresh from this site (the saved copy is only used offline), so the newest version shows straight away. If a new version goes live while the app is open in the background, a yellow bar offers **Refresh** when you come back to it. Your entries live in the phone's storage, not in the app files, so updates never touch them.

The big reader files in `vendor/` (about 15 MB) are kept in their own cache across updates, so an update downloads only about 100 KB.

When releasing a change, bump the version in four places together: `VERSION` in `sw.js`, `APP_VERSION` in `app.js`, `v` in `version.json`, and the `?v=` on `app.js` and `styles.css` in `index.html`. Bump `LIB` in `sw.js` only when a file in `vendor/` changes.

## Licenses

Bundled libraries keep their own licenses: Tesseract.js and tesseract.js-core (Apache 2.0), pdf.js (Apache 2.0). See `vendor/`.
