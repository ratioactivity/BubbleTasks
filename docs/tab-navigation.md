# Independent browser tabs

Navigation is stored in `sessionStorage`, so each browser tab keeps its own page, task layout/category, expanded task counts, calendar month, daily date, Details subtab, and Watchlist section. Reloading restores that tab's view. A duplicated tab may initially inherit its opener's view; subsequent navigation is independent.

App data remains in the shared local save and cloud account. Real edits still refresh other tabs, which restore their own views afterward. Navigation alone does not upload data or reload other tabs. Legacy layout fields remain as startup fallbacks for tabs without saved navigation.

Account changes still reset navigation through the workspace transition and retain the existing personal-feature access checks. No database migration or backend deployment is needed.

Regression: `node tests/independent-tabs-browser.cjs` uses two pages in one browser context and simulated cloud responses to check independent navigation and shared edits.
