const channel = 'https://kick.com/brevmont';
let pending, expires = 0;

// Kick publishes live broadcasts on the channel's public page. Never infer
// live status from a scheduled time, old clip or channel title alone.
function isLive(html, now = Date.now()) {
  for (const [,json] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let graph;
    try { graph = JSON.parse(json)['@graph']; } catch { continue; }
    if (!Array.isArray(graph)) continue;
    for (const item of graph) {
      if (item?.['@type'] !== 'VideoObject' || item.url !== channel) continue;
      if ([].concat(item.publication || []).some(event =>
        event?.['@type'] === 'BroadcastEvent' && event.isLiveBroadcast === true &&
        Date.parse(event.startDate) <= now && Date.parse(event.endDate) > now
      )) return true;
    }
  }
  return false;
}

function liveStatus() {
  if (!pending || Date.now() >= expires) {
    expires = Date.now() + 45000;
    pending = fetch(channel, {signal: AbortSignal.timeout(5500),redirect:'error'})
      .then(async response => response.ok && isLive(await response.text()))
      .catch(() => false);
  }
  return pending;
}

export default async function handler(req, res) {
  if (!['GET','HEAD'].includes(req.method)) {
    res.setHeader('Allow','GET, HEAD');
    return res.status(405).end();
  }
  const live = await liveStatus();
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control','public, s-maxage=30');
  return res.status(200).json({ live });
}
