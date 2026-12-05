# Daily Spending

A small phone app that shows, day by day, what you spent, what you invested and what money came in.

- **Spent vs invested:** every category is either spending (gone) or an investment that comes back (SIP and mutual funds, stocks, FD and RD, PPF/NPS/EPF, gold, money lent).
- **Money in:** salary, money received, refunds and cashback, interest, investments returned.
- **Reads on the phone:** Google Pay screenshots (payment receipts, bill payments, history), Milkbasket and other order screenshots, Google Pay statement PDFs, and bank statement PDFs (the table of transactions is rebuilt from the page). The same UPI payment found in two places is added once.
- **Change or delete:** tap any entry. Deleting can be undone.
- **Reset:** always saves a backup file and a CSV to Downloads first, and keeps a copy you can bring back.

- Share a Google Pay screenshot or statement PDF to it from your gallery or files. It reads the picture on your phone and shows what it found so you can check it before adding.
- Everything stays on your phone. The app makes no network calls once installed: the text reader (Tesseract) and PDF reader (pdf.js) are bundled in `vendor/`.
- Save a backup file now and then from the Backup section, because clearing Chrome's data would erase your spends.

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
