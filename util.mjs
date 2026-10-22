import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENT ={ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ENT[c]);

/** Plain text with blank-line breaks -> <p> tags. */
export const paragraphs = (text = '') =>
  String(text)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${esc(p)}</p>`)
    .join('\n');

/** True for the sample values that ship with the site and must be replaced before launch. */
export const isPlaceholder = (v = '') =>
  !v || /example\.com|555-01\d\d|^https:\/\/www\.facebook\.com\/?$/.test(v);

export const telHref = (phone = '') => 'tel:+1' + phone.replace(/\D/g, '').replace(/^1/, '');

export const absUrl = (site, path) => site.site_url.replace(/\/$/, '') + path;

/** JSON-LD that is safe to inline in a <script> tag. */
export const jsonLd = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;

const ROOT = dirname(fileURLToPath(import.meta.url));
const sizeCache = new Map();

/** Pixel size of a local PNG or JPEG, read from its header. Returns null if unknown. */
function imageSize(src) {
  if (sizeCache.has(src)) return sizeCache.get(src);
  let size = null;
  try {
    const b = readFileSync(join(ROOT, src.replace(/^\//, '')));
    if (b[0] === 0x89 && b[1] === 0x50) {
      size = [b.readUInt32BE(16), b.readUInt32BE(20)];
    } else if (b[0] === 0xff && b[1] === 0xd8) {
      for (let i = 2; i < b.length - 9; ) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          size = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
          break;
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
  } catch { /* file missing or unreadable: skip the dimensions */ }
  sizeCache.set(src, size);
  return size;
}

/** ` width="…" height="…"` for a local image, so the browser reserves space before it loads. */
export const dims = (src) => {
  const s = imageSize(src);
  return s ? ` width="${s[0]}" height="${s[1]}"` : '';
};

export const img = (src, alt = '', { cls = '', eager = false } = {}) =>
  `<img${cls ? ` class="${cls}"` : ''} src="${esc(src)}" alt="${esc(alt)}"${dims(src)}${
    eager ? ' fetchpriority="high"' : ' loading="lazy"'
  } decoding="async">`;

export const mediaPlaceholder = () =>
  `<div class="media-placeholder"><img src="/images/logo-mark-cream.png" alt=""${dims('/images/logo-mark-cream.png')} loading="lazy"><span>Photo coming soon</span></div>`;
