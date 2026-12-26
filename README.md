# DaNewsRundown

A daily current-events briefing PWA. Every morning at about 4:45 AM Pacific, a scheduled Claude task researches the news with web search, writes the brief at three reading levels, and pushes it to this repo. The push redeploys the site to GitHub Pages, so it's ready well before 7.

**Sections:** Weather (San Luis Obispo: today + next 5 days) → Today (scheduled events + on this day) → U.S. (5) → World (3) → California (3) → San Luis Obispo (2) → Coming up (next 7 days)

**Each story:** Standard / Plain English / ELI5 wording, "why it matters", a More button (key details, background, what's next), tap-to-define terms, and source links. Plus read-aloud, section toggles, and an archive of the last 60 days.

## Setup

1. Create a public repo named `DaNewsRundown` and upload everything in this folder, including the hidden `.github` folder.
2. Repo → Settings → Pages → Source: **GitHub Actions**.
3. Open `https://<your-username>.github.io/DaNewsRundown/` in Chrome on your phone → menu → *Add to Home screen*.

No API key needed. The writing uses your Claude plan's usage.

## Tweaking

| What | Where |
|---|---|
| What gets covered, story counts, tone, rules | `RUNDOWN_TASK.md` (read fresh every morning) |
| Quality checks before saving | `scripts/save-brief.mjs` |
| Weather location | `PLACE` in `scripts/weather.mjs` |
| Run time | The scheduled task's settings in Claude |
| Look and layout | `index.html` |

## Files

- `index.html` — the app (one file: layout, styles, logic)
- `sw.js`, `manifest.webmanifest`, icons — offline + install support
- `RUNDOWN_TASK.md` — the morning instructions
- `scripts/save-brief.mjs` — checks the draft and saves it
- `scripts/weather.mjs` — gets the forecast (National Weather Service, with Open-Meteo as backup); needs network access to `api.weather.gov` and `api.open-meteo.com`
- `briefs/` — `latest.json`, one file per day, and `index.json` for the archive
- `.github/workflows/daily.yml` — redeploys the site on every push
