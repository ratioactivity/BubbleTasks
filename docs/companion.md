# Feed and daily log copying

The Feed uses local rules, not AI. It shows task reminders, seven-day completion counts, tracker gaps, and encouragement after three consecutive logged good or difficult mood days. Missing and explicitly approximate days break mood streaks. Days intentionally marked incomplete / approximate do not produce repeated tracker catch-up reminders. Dismissals are per account and device for the current day.

Open **Daily Tracker → Copy from another day**, choose a saved date, and click **Copy day**. There is no preview or per-field selection. The full daily log is copied, including song, sleep, mood, pain, symptoms, reproductive entries, activities, focus, watching, meals, learning, work hours, and notes. Calendar events, tasks and Inventory are separate data and are not duplicated. Replacing an existing daily log requires confirmation. New reading IDs and dates are assigned; sleep keeps its offset into the previous night. The source log remains unchanged.

Each date has an **Incomplete / approximate day** checkbox. Copied days start checked. You can also mark a day manually without copying, then uncheck it after correcting the data. The flag and source date share the existing account sync and backups.

The accuracy label is maintained in the day’s Notes, and appears in the daily summary and text export. The existing deployed Notion function already sends these Notes and the summary. No new Notion property or function deployment is required for the warning to appear. Values remain in their existing numeric properties, accompanied by the log-level warning; they are not silently removed from Notion statistics. A checkbox in Notion itself is not created.

The former catch-up previews and preset interface have been removed. Any previously saved presets remain in the save document.
