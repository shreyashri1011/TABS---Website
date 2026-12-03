# TABS (web)

Web version of the TABS Mac app: a PDF reader with tabs, highlights, stickers,
bookmarks, paperclips, folders and notes.

All data (PDFs, tabs, highlights, notes, covers) is stored in your own browser
via IndexedDB. Nothing is uploaded to a server. Clearing site data erases it.

## Run locally
```
npm install
npm run dev
```

## Deploy on GitHub Pages
1. Push this folder's contents to a GitHub repository (branch `main`).
2. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` builds and publishes the site automatically.
   It will be live at `https://<username>.github.io/<repo>/`.
