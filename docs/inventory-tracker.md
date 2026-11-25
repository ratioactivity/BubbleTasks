# Inventory tracker

Inventory replaces the last regular Daily Tracker card. Anything Else spans the full final row. Both remain behind existing personal-feature access controls.

Opening W completes the prior W entry; N is independent. Finishing time is derived from the next opening of the same type, including corrected opening dates. A new opening must follow the most recent one of its type. History lets users correct opening details between neighboring records and edit completion notes/reviews.

Brands, flavors, and product notes offer prefix completion with Tab or the visible completion button. Prior-use checkboxes are inferred from existing history and can be overridden for products used before tracking began. Ratings are optional integers from 1–10, remembered by type/brand/flavor without case sensitivity. Favorites and bans are mutually exclusive for each combination.

Intervals use consecutive opening timestamps of the same type, with sample counts and no estimate until two openings exist. Product amounts and concentrations may be omitted. Remaining percentage is required when replacing a product.

Data is stored in `dailyTracker.inventory` in the existing account save, backups, and cloud sync. No new table or SQL migration is needed. Existing Notion exports are unchanged; inventory history is accessed in BubbleTasks.

Tests: `node tests/inventory-model.cjs` and `node tests/inventory-browser.cjs`. The browser test uses simulated cloud responses and disposable account fixtures.
