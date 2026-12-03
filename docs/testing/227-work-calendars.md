# #227 — Import work Events from ICS

[Issue](https://github.com/cajkavlada/GoalCue/issues/227) · [All guides](README.md)

**Benefit:** block work meetings in GoalCue without connecting your work account.

## Try: a meeting and an all-day Event

Save this as `demo-calendar.ics` using a text editor:

```ics
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//GoalCue Demo//EN
BEGIN:VEVENT
UID:demo-standup@example.test
DTSTAMP:20261117T120000Z
DTSTART;TZID=Europe/Prague:20261201T100000
DTEND;TZID=Europe/Prague:20261201T103000
SUMMARY:Demo standup
LOCATION:Office
URL:https://example.test/meeting
RRULE:FREQ=DAILY;COUNT=3
END:VEVENT
BEGIN:VEVENT
UID:demo-offsite@example.test
DTSTAMP:20261117T120000Z
DTSTART;VALUE=DATE:20261204
DTEND;VALUE=DATE:20261205
SUMMARY:Demo offsite
END:VEVENT
END:VCALENDAR
```

1. Settings → **Work calendar imports** → open **Calendar**, type `Demo work`, then choose **Add “Demo work”**. The same searchable picker selects existing calendars. Names matching an existing calendar, ignoring case and surrounding spaces, offer selection instead of creation. Future exports reuse the same calendar.
2. Select the file. Its preview loads automatically. This demo has no export-range metadata, so set Export range start **2026-12-01**, Export range end **2026-12-06**, timezone **Europe/Prague**. End is exclusive. Click **Preview Events** after changing these values.
3. **Remove events missing from this export** defaults on. Turn it off for this first partial-import exercise. Inspect the parsed entries, then **Apply import**.
4. Inspect December 1–4 in Day view.

**Look for:** three 10:00–10:30 meetings and one all-day Event on December 4 only. Fixed Events block planning. Importing the exact file again into the **same Source** should not duplicate them.

## Try each option and refresh behavior

- **Clear imported events:** choose a saved calendar, click **Clear imported events**, and check that confirmation names the calendar and counts its active Events across all dates. Cancel must leave everything unchanged. Confirm must remove its imported Events, including local edits, but keep the calendar in the dropdown. Reimport must work again without preserving old local deletions. Other calendars and manual Events remain.
- **Delete calendar and events:** check the confirmation, then confirm. All imported Events for that calendar are removed and its entry disappears from the dropdown. An empty calendar can also be deleted. Outlook is never changed. If the event count changes while confirmation is open, the action must fail and ask for review again.

- **Source:** reuse `Demo work` for revisions. A new Source is a separate dataset, not a refresh of the old one.
- **Scope start/end:** narrow the preview to December 2–3 (end December 4). Only occurrences in that range should be considered.
- **Timezone:** supplies the interpretation for floating times without `Z` or `TZID`. For the explicitly zoned meeting above, changing the fallback must not change its instant.
- **Update:** change the meeting summary and reimport with the same UID. Existing linked Events should update, not multiply.
- **Local override:** edit one imported Event's time locally; change its source time and reimport. The local time override should survive.
- **Partial refresh (off):** remove the offsite VEVENT block and reimport the original scope. The previously imported offsite should remain.
- **Complete refresh (on):** reimport that reduced file with **Remove events missing from this export** on. The missing offsite should be removed. Repeat with a different export range that still includes December 4: removal must also work across overlapping ranges. Events outside the new range and from other calendars remain. Locally moved Events are matched using their last imported source times.
- **Outlook export range:** add `X-CLIPSTART:20261130T230000Z` and `X-CLIPEND:20261205T230000Z` at calendar level. Upload again with timezone Europe/Prague. The detected range must be December 1–6, with no manual date controls. Conflicting `X-CALSTART`/`X-CALEND` values must not override these export boundaries. Files without clipping metadata still require manual dates, including empty days.
- **Cancellation:** use a copy with `STATUS:CANCELLED` inside an existing VEVENT. Reimport and check cancellation removes its matching reservation. For one recurring occurrence, use an exported cancellation with `RECURRENCE-ID`; the rest of the series remains.
- **AI permission:** new calendars default off. Toggle “Allow this calendar in AI chat” only when intended. The explanation states that event details may be sent to the configured external AI provider for chat; importing and scheduling do not require AI.
- **Bad file:** break a date or VEVENT structure and preview. Look for errors and blocked Apply; previously imported Events must survive. Files must be below 500 KB.
- **Zero-duration reminder:** set a timed Event's end equal to its start. Import must succeed with a two-minute duration in GoalCue, including for recurring occurrences, without changing the source file. Reimport must update the same Events without duplicates. Negative or invalid durations still block the entire import, including removals.

**Location versus travel:** importing `LOCATION:Office` preserves source metadata. Confirm attendance/location requirements in the Event editor before expecting a Journey; an imported address alone is not a route estimate.
