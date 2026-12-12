// 구글 지도 짧은 링크를 긴 주소로 바꿔 줍니다. 구글 지도 주소만 따라갑니다.
const short = u => u.hostname === 'maps.app.goo.gl' || (u.hostname === 'goo.gl' && u.pathname.startsWith('/maps/'));
const google = u => /^(www\.|maps\.|consent\.)?google\.(com|co\.kr|co\.jp)$/.test(u.hostname);
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export default async req => {
  let url;
  try { url = new URL(new URL(req.url).searchParams.get('u')); } catch { return json({ error: 'bad url' }, 400); }
  if (url.protocol !== 'https:' || !short(url)) return json({ error: 'not a google maps short link' }, 400);
  for (let i = 0; i < 5 && short(url); i++) {
    const res = await fetch(url, { redirect: 'manual' });
    const next = res.headers.get('location');
    if (!next) break;
    url = new URL(next, url);
    if (url.protocol !== 'https:' || !(short(url) || google(url))) return json({ error: 'unexpected redirect' }, 502);
  }
  if (url.hostname.startsWith('consent.') && url.searchParams.get('continue')) url = new URL(url.searchParams.get('continue'));
  return short(url) ? json({ error: 'could not expand' }, 502) : json({ url: url.href });
};
