// Keep the Workiz source label separate from GA4 and Google Ads conversions.
const STORAGE_KEY = 'fluid-paid-google-booking';
const MAX_AGE_MS = 30 * 60 * 1000;
const ATTRIBUTION_KEYS = ['gclid', 'gbraid', 'wbraid', 'utm_source', 'utm_medium', 'utm_campaign'];

export function paidGoogleSource(url, referrer, storage, now = Date.now()) {
  const params = url.searchParams;
  const source = params.get('utm_source')?.trim().toLowerCase() || '';
  const medium = params.get('utm_medium')?.trim().toLowerCase() || '';
  const googleClick = ['gclid', 'gbraid', 'wbraid'].some(key => params.get(key)?.trim());
  const googlePaidUtm = source === 'google' && /^(cpc|ppc|paid[-_ ]?search|paid)$/.test(medium);
  const paid = (!source || source === 'google') && (googleClick || googlePaidUtm);
  if (paid) {
    try { storage?.setItem(STORAGE_KEY, String(now)); } catch { /* Tag this page even without storage. */ }
    return true;
  }
  let otherSite = false;
  try { otherSite = Boolean(referrer) && new URL(referrer).origin !== url.origin; } catch { /* No usable referrer. */ }
  if (otherSite || ATTRIBUTION_KEYS.some(key => params.has(key))) {
    try { storage?.removeItem(STORAGE_KEY); } catch { /* No attribution to carry. */ }
    return false;
  }
  try {
    const previous = Number(storage?.getItem(STORAGE_KEY));
    return previous > 0 && previous <= now && now - previous < MAX_AGE_MS;
  } catch { return false; }
}

export function taggedWorkizUrl(rawUrl) {
  if (!rawUrl) return null;
  const url = new URL(rawUrl, 'https://www.fluidplumbingllc.com/');
  if (url.origin !== 'https://online-booking.workiz.com' ||
      !url.searchParams.get('ac') || url.searchParams.has('ad_group')) return null;
  // Send only the source label, never the click ID, UTMs, or customer details.
  url.searchParams.set('ad_group', 'Google Ads');
  return url.href;
}

if (typeof document !== 'undefined') {
  let storage;
  try { storage = window.sessionStorage; } catch { /* Storage is optional. */ }
  if (paidGoogleSource(new URL(location.href), document.referrer, storage)) {
    for (const el of document.querySelectorAll('a[href], iframe[src]')) {
      const attribute = el instanceof HTMLAnchorElement ? 'href' : 'src';
      try {
        const tagged = taggedWorkizUrl(el.getAttribute(attribute));
        if (tagged) el.setAttribute(attribute, tagged);
      } catch { /* Keep the existing link for any unrelated malformed URL. */ }
    }
  }
}
