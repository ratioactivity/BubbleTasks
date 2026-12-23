# Feed and tracker catch-up

The Feed uses local rules, not an AI service. It shows due-task reminders, seven-day completion counts, tracker gaps, and encouraging messages after three consecutive logged good or difficult mood days. Missing days break a streak; estimated/recalled mood entries do not establish a streak. Dismissals are per account and device, last for the current local day, and can be restored with **Show dismissed updates**.

Open **Daily Tracker → Catch up** for the selected date. Add a short recollection, select a nearby day or an activity-only built-in preset, then **Preview additions**. Check the additions you want and apply them. Calendar events and due tasks start unchecked because a plan does not prove it happened. Copied values also start unchecked. Completed-task suggestions use recorded completion dates; older tasks without those dates can only be suggested by their due dates as plans.

Existing sections are preserved, including partial sleep or music records. Activities are added without duplicates. Symptoms, reproductive information, and Inventory are never copied. Copied sleep is moved to the target date, keeping its previous-night offset. Copied or recalled broad mood/pain ratings use an all-day entry and are explicitly estimated. Recalled meals do not claim a remembered meal time.

Every applied addition writes its source and whether it is estimated or retrospective to **Anything Else**. These labels are visible in the daily summary, text exports, and the existing Notion upload. The existing deployed Notion function can carry these labels through its normal Notes property; this feature does not require a new Notion property or function deployment.

**Reusable presets** stores only the explicitly checked sections of the selected day, without symptoms, reproductive data, Inventory, or free-form notes. Presets live inside `dailyTracker.catchUpPresets` and share the existing account sync and backup mechanism. Saving a preset does not apply it to other dates.
