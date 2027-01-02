# Link Indexing Dashboards (React)

The React version of the Link Indexing dashboards (github.com/backlinkdgrowth/indexingtool).
Same pages, same design, same Google Sheet. The User logins tab needs `Code.gs` version 14 or newer.
Adding the same link more than once on the same day needs version 15 or newer.

- User dashboard: `user.html` (`index.html` opens it)
- Admin dashboard: `admin.html`

## Work on it

Needs Node.js. Open a terminal in this folder:

    npm install      first time only
    npm run dev      opens the user dashboard; the admin one is at /admin.html
    npm run build    makes the finished website in the "dist" folder

`npm run dev` uses the real Google Sheet set in `public/config.js`.
Links you submit or delete there are real.

## Put it online (GitHub Pages)

1. Run `npm run build`.
2. Upload everything INSIDE `dist` (admin.html, user.html, index.html, config.js and the
   `assets` folder) to the repository. Do not upload this whole folder.
3. When it replaces the old site, delete `store.js` and `styles.css` from the repository.
   They are not used any more.

The page addresses stay the same and people stay signed in. Tabs that are open move to the
new build by themselves; there is no version number to raise by hand.

The pages must be opened from a website or with `npm run dev`. Double-clicking the html files
does not work.

## Where things are

    public/config.js      Google Apps Script URL
    src/styles.css        design
    src/lib/              requests to the Google Sheet, sign-in, search, dates
    src/hooks/            session, 2-second live refresh, 30-minute auto log out (useIdleLogout.js)
    src/components/       parts used by both dashboards
    src/user/             user dashboard
    src/lib/visitor.js    device, IP address and location of a login (from ipwho.is, or geojs.io when that fails)
    src/admin/            admin dashboard (one file per tab)
