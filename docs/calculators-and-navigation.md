# Grouped navigation and calculators

All page buttons are always visible, grouped under Planner, Tasks, Library, Work, and Tools captions. Groups wrap naturally on smaller screens, with compact buttons and labels; no category click or horizontal scrolling is needed. Utility buttons also wrap on mobile. Existing personal-feature gates still control Tracker and Bubblemarks.

Tools → Calculators offers arithmetic, time, and paycheck tools. Arithmetic uses a parser rather than evaluating JavaScript. The Time tool accepts hours:minutes or 12/24-hour start/end times, with an explicit next-day option for overnight shifts. Temporary entries store integer minutes. Sending a batch to Paycheck retains exact minutes while showing decimal hours rounded to four places. Editing the hours field uses the manually entered value instead.

Pay estimates use straight-time hours × hourly rate, an editable tax percentage (default 7.65%), and after-tax itemized deductions. Money is rounded to cents. Workweeks are normalized to Sunday–Saturday, with payday on the Wednesday after that week ends: 2026-11-22 → 2026-12-02. Saving again replaces that week's estimate after confirmation. Clearing temporary hours leaves saved paychecks intact.

Matching native and imported Google Pay Day/Payday events display the saved estimate on its calculated pay date. Clicking it opens the editable breakdown. No calendar events are created or modified.

`calculators` lives in the account/guest root save, cloud snapshot and backups. Account logout switches to the separate guest workspace. No new backend schema is required. Added entries, calculated drafts and saved estimates survive refresh; unfinished form edits use the existing discard-confirmation pattern.

Validation: `node tests/calculator-model.cjs`, `node tests/calculators-browser.cjs`. Browser suites use `tests/navigation.cjs` to switch through the grouped header.
