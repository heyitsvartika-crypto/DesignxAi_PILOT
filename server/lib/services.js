// Non-LLM free services: web search (Tavily), live jobs data (Adzuna India), skills taxonomy (ESCO),
// practitioner videos (YouTube Data API), real photos (Pexels). Raw fetchers only — caching and
// logging happen in pipelines.js so every call shows up in the AI Inspector.
const { get, has } = require('./env');
const { fetchJSON } = require('./providers');

async function tavily(query, opts) {
  opts = opts || {};
  if (!has('TAVILY_API_KEY')) { const e = new Error('TAVILY_API_KEY missing'); e.noKey = true; throw e; }
  const body = { query, search_depth: opts.depth || 'basic', max_results: opts.max || 6, include_answer: false, topic: 'general' };
  if (opts.country !== false) body.country = 'india';
  const call = (b) => fetchJSON('https://api.tavily.com/search', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${get('TAVILY_API_KEY')}` }, body: JSON.stringify(b),
  }, 30000);
  let res;
  try { res = await call(body); } catch (e) {
    if (e.status === 400 && body.country) { delete body.country; res = await call(body); } else throw e;
  }
  return (res.results || []).map((r) => ({ title: r.title, url: r.url, snippet: String(r.content || '').slice(0, 700), date: r.published_date || null, score: r.score }));
}

const ADZ = 'https://api.adzuna.com/v1/api/jobs/in';
function adzunaURL(endpoint, params) {
  const q = new URLSearchParams(Object.assign({ app_id: get('ADZUNA_APP_ID'), app_key: get('ADZUNA_APP_KEY') }, params));
  return `${ADZ}/${endpoint}?${q}`;
}
// Adzuna tags every listing link with utm_source=<your app id>; drop it so the id never reaches the UI, cache or demo recording.
function scrubAdzuna(data) {
  const id = get('ADZUNA_APP_ID');
  return id ? JSON.parse(JSON.stringify(data).split().join('utm_source=pivot')) : data;
}

async function adzuna(endpoint, params) {
  if (!has('ADZUNA_APP_ID') || !has('ADZUNA_APP_KEY')) { const e = new Error('ADZUNA_APP_ID / ADZUNA_APP_KEY missing'); e.noKey = true; throw e; }
  // free tier rate-limits bursts (HTTP 429): back off and retry twice
  for (let attempt = 0; ; attempt++) {
    try { return scrubAdzuna(await fetchJSON(adzunaURL(endpoint, Object.assign({ 'content-type': 'application/json' }, params)), {}, 20000)); } catch (e) {
      if (![429, 502, 503].includes(e.status) || attempt >= 2) { if (e.status === 429) e.message = '429 Adzuna rate limit (free tier) — try again in a minute'; else if (e.status >= 500) e.message = `${e.status} Adzuna temporarily unavailable`; throw e; }
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
}

async function esco(text, type) {
  const q = new URLSearchParams({ text, language: 'en', type: type || 'skill', limit: '3', full: 'false' });
  const res = await fetchJSON(`https://ec.europa.eu/esco/api/search?${q}`, {}, 15000);
  return ((res._embedded && res._embedded.results) || []).map((r) => ({ title: r.title || r.preferredLabel, uri: r.uri, type: r.className || type }));
}

async function youtube(query) {
  if (!has('YOUTUBE_API_KEY')) { const e = new Error('YOUTUBE_API_KEY missing'); e.noKey = true; throw e; }
  const q = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '8', q: query, key: get('YOUTUBE_API_KEY'), relevanceLanguage: 'en', videoEmbeddable: 'true', safeSearch: 'strict' });
  const res = await fetchJSON(`https://www.googleapis.com/youtube/v3/search?${q}`, {}, 20000);
  return (res.items || []).map((i) => ({
    videoId: i.id && i.id.videoId, title: i.snippet.title, description: i.snippet.description, channel: i.snippet.channelTitle,
    published: i.snippet.publishedAt, thumb: i.snippet.thumbnails && (i.snippet.thumbnails.medium || i.snippet.thumbnails.default).url,
  })).filter((v) => v.videoId);
}

async function pexels(query) {
  if (!has('PEXELS_API_KEY')) { const e = new Error('PEXELS_API_KEY missing'); e.noKey = true; throw e; }
  const q = new URLSearchParams({ query, per_page: '4', orientation: 'landscape' });
  const res = await fetchJSON(`https://api.pexels.com/v1/search?${q}`, { headers: { Authorization: get('PEXELS_API_KEY') } }, 20000);
  return (res.photos || []).map((p) => ({ src: p.src && (p.src.medium || p.src.small), alt: p.alt, photographer: p.photographer, photographerUrl: p.photographer_url, url: p.url }));
}

function keyStatus() {
  return {
    gemini: has('GEMINI_API_KEY'), groq: has('GROQ_API_KEY'), tavily: has('TAVILY_API_KEY'),
    adzuna: has('ADZUNA_APP_ID') && has('ADZUNA_APP_KEY'), youtube: has('YOUTUBE_API_KEY'), pexels: has('PEXELS_API_KEY'), esco: true,
  };
}

module.exports = { tavily, adzuna, esco, youtube, pexels, keyStatus };
