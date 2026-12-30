/** @param {URL} url @param {string} origin @param {string} method @param {boolean} hasRange */
export function canCacheRequest(url, origin, method, hasRange) {
  return (
    method === 'GET' &&
    !hasRange &&
    url.origin === origin &&
    /^https?:$/.test(url.protocol)
  );
}
