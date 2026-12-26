// Gets the San Luis Obispo forecast: today plus the next 5 days.
// National Weather Service first, Open-Meteo if that fails.
// save-brief.mjs calls this every morning. To add or refresh the weather in a
// rundown that's already saved: node scripts/weather.mjs

import { execFile } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const PLACE = { name: 'San Luis Obispo', lat: 35.2828, lon: -120.6596 };
const TZ = 'America/Los_Angeles';
const DAYS_AHEAD = 5;
const run = promisify(execFile);

// curl rather than fetch: Node's fetch ignores the proxy settings cloud sessions rely on.
async function getJSON(url) {
  const { stdout } = await run('curl', ['-fsSL', '--max-time', '20', '--retry', '2', '-A', 'weather-fetch/1.0', url], { maxBuffer: 5e6 });
  return JSON.parse(stdout);
}

const num = v => (Number.isFinite(v) ? Math.round(v) : undefined);

function icon(text) {
  const t = text.toLowerCase();
  if (/thunder/.test(t)) return '⛈️';
  if (/snow|sleet|ice|flurr|freezing/.test(t)) return '🌨️';
  if (/rain|shower|drizzle/.test(t)) return '🌧️';
  if (/fog|haze|smoke/.test(t)) return '🌫️';
  if (/partly|mostly sunny|mostly clear/.test(t)) return '⛅';
  if (/cloud|overcast/.test(t)) return '☁️';
  if (/wind|breez/.test(t)) return '💨';
  return '☀️';
}

const addDays = (date, n) => new Date(Date.parse(date + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

// Turns NWS day/night periods into one entry per date.
export function fromNWS(forecast) {
  const days = {};
  for (const p of forecast.properties.periods) {
    const date = p.startTime.slice(0, 10), hour = Number(p.startTime.slice(11, 13));
    if (!p.isDaytime && hour < 6) continue; // rest of last night, not tonight
    const d = days[date] ||= { date };
    const rain = p.probabilityOfPrecipitation?.value ?? 0;
    d.rain = Math.max(d.rain ?? 0, rain);
    if (p.isDaytime) {
      d.high = num(p.temperature);
      d.summary = p.shortForecast;
      d.detail = p.detailedForecast;
      d.wind = [p.windDirection, p.windSpeed].filter(Boolean).join(' ');
    } else {
      d.low = num(p.temperature);
      d.summary ||= p.shortForecast;
      d.detail ||= p.detailedForecast;
    }
  }
  return days;
}

// WMO weather codes, as used by Open-Meteo
const WMO = [[0, 'Sunny'], [1, 'Mostly sunny'], [2, 'Partly cloudy'], [3, 'Cloudy'], [48, 'Fog'], [57, 'Drizzle'],
  [65, 'Rain'], [67, 'Freezing rain'], [77, 'Snow'], [82, 'Rain showers'], [86, 'Snow showers'], [99, 'Thunderstorms']];

export function fromOpenMeteo(r) {
  const d = r.daily, days = {};
  d.time.forEach((date, i) => {
    const code = d.weather_code[i];
    const summary = code == null ? undefined : WMO.find(([max]) => code <= max)?.[1];
    if (!summary) return;
    days[date] = {
      date, summary,
      high: num(d.temperature_2m_max[i]), low: num(d.temperature_2m_min[i]),
      rain: num(d.precipitation_probability_max[i]),
      wind: d.wind_speed_10m_max[i] == null ? '' : `up to ${num(d.wind_speed_10m_max[i])} mph`
    };
  });
  return days;
}

// Picks today and the next 5 days. Throws if any are missing, so a partial forecast is never shown.
export function build(days, date, source) {
  const pick = n => {
    const d = days[addDays(date, n)];
    if (!d?.summary || (d.high == null && d.low == null)) throw new Error(`no forecast for ${addDays(date, n)}`);
    return { ...d, icon: icon(d.summary) };
  };
  const today = pick(0);
  const ahead = Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const { detail, wind, ...d } = pick(i + 1);
    return d;
  });
  return { place: PLACE.name, today, days: ahead, source };
}

export async function getWeather(date) {
  const { lat, lon } = PLACE;
  const errors = [];
  try {
    const point = await getJSON(`https://api.weather.gov/points/${lat},${lon}`);
    return build(fromNWS(await getJSON(point.properties.forecast)), date,
      { name: 'National Weather Service', url: `https://forecast.weather.gov/MapClick.php?lat=${lat}&lon=${lon}` });
  } catch (e) { errors.push('National Weather Service: ' + String(e.message).trim()); }
  try {
    const r = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max' +
      `&temperature_unit=fahrenheit&wind_speed_unit=mph&forecast_days=7&timezone=${encodeURIComponent(TZ)}`);
    return build(fromOpenMeteo(r), date, { name: 'Open-Meteo', url: 'https://open-meteo.com/' });
  } catch (e) { errors.push('Open-Meteo: ' + String(e.message).trim()); }
  throw new Error(errors.join('\n'));
}

async function main() {
  const dir = new URL('../briefs/', import.meta.url);
  const latest = new URL('latest.json', dir);
  const { date, generated_at, weather: _old, ...rest } = JSON.parse(await readFile(latest, 'utf8'));
  const now = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  if (date !== now) throw new Error(`The latest rundown is for ${date}, not today (${now}).`);
  const weather = await getWeather(date);
  const json = JSON.stringify({ date, generated_at, weather, ...rest }, null, 2) + '\n';
  await writeFile(new URL(`${date}.json`, dir), json);
  await writeFile(latest, json);
  console.log(`Weather for ${date} from ${weather.source.name}: ${weather.today.summary}, high ${weather.today.high}, low ${weather.today.low}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(e => { console.error(e.message || e); process.exit(1); });
}
