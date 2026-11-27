# Calendar Daily Logs

Activated personal accounts can switch Calendar between Events and Daily Logs. The choice is kept in `sessionStorage` for that browser tab and reset during workspace transitions. Accounts without Daily Tracker access continue to see the event calendar, even if a Logs preference was previously saved.

Each saved day displays its song title (or Daily Log when absent), average mood, average pain, and peak pain. Averages use one decimal place. Missing readings show a dash rather than zero. Cards use the existing average-mood colors and open the full tracker on that date.

Daily Logs replaces native events, due tasks, Google events, event tools and weekly work totals in the grid. Switching back restores the normal event view without altering any data. Month navigation works in either mode.

Test with `node tests/calendar-logs-browser.cjs`. No database or Notion setup is required.
