# Ledgerly – Expense Tracker
Vanilla JS (ES modules). ES modules need a server, so don't open index.html by double-click:

    npx serve .          # or: python3 -m http.server 8000

Then open the printed URL. Or use the VS Code "Live Server" extension.

Structure: js/main.js (UI), js/validation.js, js/storage.js (Local Storage), js/api.js (Fetch).
API: JSONPlaceholder – GET imports sample expenses; POST/PUT/DELETE mirror your changes.
