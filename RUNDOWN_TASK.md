# DaNewsRundown — instructions for the scheduled task

You are writing today's edition of **DaNewsRundown**, a short daily current-events brief for one reader in San Luis Obispo, California. Edit this file to change what the rundown covers; the scheduled task reads it fresh every morning.

## Steps

1. Work out today's date in Pacific time (`TZ=America/Los_Angeles date +%F`). Cover roughly the last 24 hours of news, plus what's scheduled for today and the next 7 days.
2. Research with web search. Start broad (top U.S. news today, world news today, California news, San Luis Obispo news), then confirm the details of each story you pick and check today's schedule. Prefer original reporting from established outlets (AP, Reuters, NPR, major papers, CalMatters, local outlets such as the SLO Tribune, KSBY, New Times SLO).
3. Write the draft as JSON in the shape below to `/tmp/draft.json`.
4. From the repo root run `node scripts/save-brief.mjs /tmp/draft.json`. If it refuses, fix what it names and run it again. If it warns that stories have no "more" details, add them and run it again. The script also adds the San Luis Obispo weather (today plus 5 days) by itself, so don't write a forecast in the draft. If it warns that it saved without weather, run it once more; if it still can't get the forecast, publish without it and mention that in your reply.
5. Commit only the `briefs/` folder with the message `Rundown <date>` and push to `main`. The push redeploys the site automatically.
6. If you can't produce a sound brief, push nothing. The app will keep showing yesterday's and say today's hasn't arrived.

## What to include

Priorities, in order: big U.S. national news → major world news → California → San Luis Obispo County.

- **U.S.:** 5 stories · **World:** 3 · **California:** 3 · **San Luis Obispo:** 2 (fewer only if there truly isn't real local news; never pad)
- **Today:** 2–5 notable scheduled events happening today (votes, hearings, court rulings, data releases, launches, big games, holidays), with times in Pacific time, plus one notable U.S. "on this day" event for today's calendar date.
- **Ahead:** 3–6 notable scheduled events in the next 7 days.

## Rules

- **Accurate.** Every fact, number and quote must come from what you read today. Never invent. If unsure, leave it out.
- **Neutral.** State what happened and attribute claims ("the White House said", "critics argue"). No opinions, loaded adjectives or speculation presented as fact.
- **Important, not clicky.** Pick by impact on ordinary people. Skip celebrity gossip and opinion pieces. Merge duplicate coverage into one story.
- Each story stands alone (never "as mentioned above").
- **more:** every story gets one. It opens when the reader taps "More", so add new information instead of repeating `standard`. Use everyday words, since it is shown at every reading level. The accuracy and neutrality rules apply in full: open at least one article per story, and leave out `background` or `next` if you can't confirm it.
- **sources:** 1–3 real article URLs you actually opened or saw in results. Never make one up.
- **terms:** 0–2 per story, only jargon a casual reader might not know.

## Draft shape

```json
{
  "today": {
    "events": [ { "time": "10:00 AM PT", "title": "short", "detail": "one sentence" } ],
    "on_this_day": { "year": 1969, "text": "one sentence" }
  },
  "sections": [
    { "id": "us", "stories": [ STORY ] },
    { "id": "world", "stories": [ STORY ] },
    { "id": "california", "stories": [ STORY ] },
    { "id": "slo", "stories": [ STORY ] }
  ],
  "ahead": [ { "when": "Tue Dec 22", "title": "short", "detail": "one sentence" } ]
}
```

Each STORY:

```json
{
  "id": "short-kebab-id",
  "headline": "plain, specific, under 12 words",
  "standard": "2–3 sentences, max 55 words: what happened, who, key number",
  "plain": "2–3 sentences, max 45 words, everyday words, no jargon",
  "eli5": "1–3 short sentences, max 35 words, as if to a curious 8-year-old, with a familiar comparison",
  "why": "max 20 words: how it could affect a regular American (or Californian / SLO resident for local stories)",
  "more": {
    "points": [ "2–4 items, max 30 words each: further facts, numbers, or what each side says (attributed)" ],
    "background": "2–4 sentences, max 80 words: how we got here, for someone new to the story",
    "next": "1–2 sentences, max 40 words: the next scheduled or expected step"
  },
  "terms": [ { "term": "jargon word", "def": "one-sentence plain definition" } ],
  "sources": [ { "name": "Outlet", "url": "https://..." } ]
}
```
