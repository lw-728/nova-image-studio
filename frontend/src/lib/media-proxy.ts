/**
 * 同源媒体代理：仅用于需要「读取图片字节」的场景。
 *
 * 上游 CDN（image.ai728.cloud / api.aikun.chat）不返回 CORS 头：
 * - 展示用 <img> 直接走上游地址（浏览器直连，不占本机带宽）；
 * - fetch() / canvas / 下载 / 转存本地 IndexedDB 等需要读字节的操作改走同源 /media-proxy。
 */
const PROXY_HOST_PATTERN = /^(?:[a-z0-9-]+\.)*ai728\.cloud$|^api\.aikun\.chat$/i;

export function isProxyableRemoteImage(url: string): boolean {
  if (typeof window === 'undefined') return false;
  if (!/^https?:\/\//i.test(url)) return false;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === window.location.hostname) return false;
    return PROXY_HOST_PATTERN.test(parsed.hostname);
  } catch {
    return false;
  }
}

/** 把需要读取字节的远端图片地址转为同源代理地址；其余原样返回。 */
export function mediaFetchUrl(url: string): string {
  if (!isProxyableRemoteImage(url)) return url;
  const parsed = new URL(url);
  const path = encodeURI(parsed.pathname || '/');
  const query = parsed.search ? `&q=${encodeURIComponent(parsed.search.slice(1))}` : '';
  return `/media-proxy?h=${encodeURIComponent(parsed.hostname)}&p=${path}${query}`;
}
