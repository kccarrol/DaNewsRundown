// Checks a drafted rundown and saves it where the app reads it.
// Usage: node scripts/save-brief.mjs draft.json
// Writes briefs/<date>.json, briefs/latest.json and updates briefs/index.json.
// Exits with an error (and saves nothing) if the draft is broken or too thin.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { getWeather } from './weather.mjs';

const TZ = 'America/Los_Angeles';
const DIR = new URL('../briefs/', import.meta.url);

export function ptDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

const str = (v, max = 600) => (typeof v === 'string' ? v : v == null ? '' : String(v)).trim().slice(0, max);
const okUrl = u => /^https?:\/\//i.test(String(u || '')) ? String(u) : undefined;
const TITLES = { us: 'United States', world: 'World', california: 'California', slo: 'San Luis Obispo' };

// Longer write-up behind the app's "More" button. Undefined when there's nothing to show.
function cleanMore(m) {
  const out = {
    points: (Array.isArray(m?.points) ? m.points : []).slice(0, 5).map(p => str(p, 400)).filter(Boolean),
    background: str(m?.background, 1000),
    next: str(m?.next, 600)
  };
  return out.points.length || out.background || out.next ? out : undefined;
}

export function clean(raw, date) {
  const out = { date, generated_at: new Date().toISOString(), today: { events: [] }, sections: [], ahead: [] };
  const t = raw.today || {};
  out.today.events = (t.events || []).slice(0, 6)
    .map(e => ({ time: str(e.time, 30), title: str(e.title, 140), detail: str(e.detail, 300) }))
    .filter(e => e.title);
  if (t.on_this_day?.text) out.today.on_this_day = { year: str(t.on_this_day.year, 8), text: str(t.on_this_day.text, 300) };

  for (const id of Object.keys(TITLES)) {
    const sec = (raw.sections || []).find(s => s.id === id) || { stories: [] };
    const seen = new Set();
    const stories = (sec.stories || []).slice(0, 6).map((st, i) => {
      let sid = str(st.id, 40).toLowerCase().replace(/[^a-z0-9-]/g, '-') || 's' + i;
      while (seen.has(sid)) sid += '-' + i;
      seen.add(sid);
      const standard = str(st.standard);
      return {
        id: sid,
        headline: str(st.headline, 160),
        standard,
        plain: str(st.plain) || standard,
        eli5: str(st.eli5) || str(st.plain) || standard,
        why: str(st.why, 200),
        more: cleanMore(st.more),
        terms: (st.terms || []).slice(0, 3).map(x => ({ term: str(x.term, 60), def: str(x.def, 300) })).filter(x => x.term && x.def),
        sources: (st.sources || []).slice(0, 3).map(x => ({ name: str(x.name, 60) || 'Source', url: okUrl(x.url) })).filter(x => x.url)
      };
    }).filter(st => st.headline && st.standard);
    out.sections.push({ id, title: TITLES[id], stories });
  }

  out.ahead = (raw.ahead || []).slice(0, 8)
    .map(a => ({ when: str(a.when, 30), title: str(a.title, 140), detail: str(a.detail, 300) }))
    .filter(a => a.title);

  const problems = [];
  const total = out.sections.reduce((n, s) => n + s.stories.length, 0);
  if (out.sections[0].stories.length < 3) problems.push('fewer than 3 U.S. stories');
  if (total < 8) problems.push(`only ${total} stories in total`);
  const noSrc = out.sections.flatMap(s => s.stories.filter(st => !st.sources.length).map(st => st.headline));
  if (noSrc.length) problems.push('stories with no source link: ' + noSrc.join(' | '));
  if (problems.length) throw new Error('Draft not saved: ' + problems.join('; '));
  return out;
}

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error('Usage: node scripts/save-brief.mjs draft.json');
  const date = process.env.RUNDOWN_DATE || ptDate();
  const raw = JSON.parse(await readFile(path, 'utf8'));
  const { date: d, generated_at, ...rest } = clean(raw, date);
  // The forecast is a nice-to-have: a weather outage never holds up the news.
  let weather, weatherError;
  try { weather = await getWeather(date); } catch (e) { weatherError = e.message; }
  const brief = { date: d, generated_at, weather, ...rest };
  const json = JSON.stringify(brief, null, 2) + '\n';

  await mkdir(DIR, { recursive: true });
  await writeFile(new URL(`${date}.json`, DIR), json);
  await writeFile(new URL('latest.json', DIR), json);

  let index = [];
  try { index = JSON.parse(await readFile(new URL('index.json', DIR), 'utf8')); } catch {}
  index = [date, ...index.filter(d => d !== date)].slice(0, 60);
  await writeFile(new URL('index.json', DIR), JSON.stringify(index) + '\n');

  console.log(`Saved rundown for ${date}: ` + brief.sections.map(s => `${s.id}=${s.stories.length}`).join(' ') +
    `, today=${brief.today.events.length}, ahead=${brief.ahead.length}, weather=${weather ? 'yes' : 'no'}`);
  if (weatherError) console.warn('Warning: saved without weather.\n' + weatherError);
  const noMore = brief.sections.flatMap(s => s.stories.filter(st => !st.more).map(st => st.id));
  if (noMore.length) console.warn('Warning: no "more" details, so no More button, for: ' + noMore.join(', '));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(e => { console.error(e.message || e); process.exit(1); });
}
