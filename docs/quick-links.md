# Quick Links

The Links navigation group contains Bubblemarks and Quick Links. Bubblemarks keeps its personal-feature access rules; Quick Links is available to all workspaces, with each account and the local guest workspace keeping separate data.

Cards store a name, HTTP(S) URL, purpose, date added, and optional picture. Bare domains are saved with HTTPS. Images can be supplied by URL or uploaded as PNG, JPEG, WebP or AVIF. Uploads are resized to at most 640px and compressed into a small JPEG thumbnail in the saved document. Editing keeps the original date added.

`quickLinks` is an array in the existing root save, cloud snapshot, workspace cache and JSON backup. No backend migration is required. Navigation uses the existing tab-local page selection.

Run `node tests/quick-links-browser.cjs` for the simulated browser workflow.
