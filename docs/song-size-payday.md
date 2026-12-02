# Song recall, size-adjusted timing and calendar controls

Typing an exact saved song title (ignoring case and extra spaces) recalls artists from previous daily logs. A unique association is previewed and saved with the song; conflicting artist associations offer explicit choices. Recalled artists use their existing genre library. Title edits and previews do not silently save a day.

Inventory timing keeps W and N separate. The adjusted statistic is total completed elapsed time divided by total grams consumed; consumed grams exclude the recorded percentage remaining. W entries without a positive size use the user's 1g standard. N intervals without a usable size are excluded from the adjusted rate. Raw opening-to-opening averages remain visible alongside the adjusted rate, with sample/assumption counts. Entry timestamps, sizes and history are unchanged.

Native and Google Pay Day/Payday events render as small markers at the bottom of their calendar dates. Existing paycheck estimate buttons remain available. Pay Day entries are excluded from all weekly dashboard event counts, durations and event listings. Original calendar events are not modified.

Events mode has a Show Tasks checkbox. Its choice is tab-local, survives reload, resets on workspace transitions, and affects only task visibility in the calendar. It does not change task due dates, completion or other task views.

Tests: `tests/recall-size.cjs`, `tests/song-size-payday-browser.cjs`, existing Inventory/Tracker and calculator regression suites. The bundled Notion model is kept in sync; these changes do not require a backend redeployment.
