# Daily Spending

A small phone app that shows what you spend each day, by source (Google Pay, Milk Basket, cash, card) and by category.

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

## Licenses

Bundled libraries keep their own licenses: Tesseract.js and tesseract.js-core (Apache 2.0), pdf.js (Apache 2.0). See `vendor/`.
