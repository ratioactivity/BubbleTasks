# Weekly calendar dashboard

Calendar modes are Events, Weekly, Daily Logs (in that order). Daily Logs and weekly health summaries retain the personal-feature gate. Weekly scheduling and goals are available in each isolated workspace.

Weeks run Sunday–Saturday. The week picker, previous/next controls and This Week button are tab-local. Weekly automatically requests the matching Google Calendar range when connected.

Work includes events titled Details or categorized Work. The dashboard merges exact native/Google copies and unions overlapping timed intervals within each work/non-work group. Intervals are clipped to the week. Non-work events are counted once per occurrence; all-day and untimed records are counted separately and add no booked hours. Tasks with due dates are not counted as events. Saved hidden events remain included, consistent with existing work totals.

For completed weeks, health shows an average of recorded daily averages, peak pain, coverage counts, and a seven-day table linking to full logs. Missing days are excluded. Current/future weeks display a short explanation instead of health totals.

Weekly goals support add, edit, delete and completion. They are stored by Sunday date in the root `weeklyGoals` object, included in cloud sync and JSON backups. Goals remain attached to their original week. No SQL or Notion changes are required.

Tests: `node tests/weekly-calendar-model.cjs` and `node tests/weekly-calendar-browser.cjs`.
