# Agenda repeats and notices

Today's Agenda items may have `isPermanent: true` in the existing account-synced agenda. Repeat daily can be set at creation or toggled afterward. Repeating items keep their identities and return unchecked after local midnight. Removing a repeating item stops it recurring; turning repeat off leaves it for today. Existing default tasks and personal-feature access controls are unchanged.

The compact sync button reflects the actual cloud state: local-only, offline, pending uploads, pending online updates, conflicts, and errors remain visible while the normal sync panel is hidden. Clicking the notice exits compact mode and reveals that panel. A current, successfully verified save hides the notice. This concerns saved data, rather than application build versions.

Tracker catch-up checks the seven completed local dates before today. Each of the 12 main tracker sections has equal weight; tasks/events and Inventory are excluded. Music requires a song title, sleep requires a valid duration, and other sections require a recorded entry or note. An explicit menstrual No is recorded information. Missing days count as empty; exactly 50% does not warn. Date buttons open the respective log. It does not create entries or upload missing days.

Tests: `tests/agenda-alerts-browser.cjs` and `tests/tracker-completion.cjs`.
