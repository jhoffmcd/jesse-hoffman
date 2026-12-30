import { documentToHtmlString } from '@contentful/rich-text-html-renderer';
import { INLINES } from '@contentful/rich-text-types';

export function safeHref(value) {
  if (typeof value !== 'string') return '#';
  const href = value.trim();
  if (!href || /[\u0000-\u0020\u007f]/.test(href)) return '#';
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(href)?.[1]?.toLowerCase();
  return !scheme || ['http', 'https', 'mailto', 'tel'].includes(scheme)
    ? href
    : '#';
}

export function escapeAttribute(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderRichText(content) {
  if (!content) return '';
  return documentToHtmlString(content, {
    renderNode: {
      [INLINES.HYPERLINK]: (node, next) => {
        const href = safeHref(node.data.uri);
        const external = /^(?:https?:|\/\/)/i.test(href);
        const attributes = external
          ? ' rel="external noopener noreferrer" target="_blank"'
          : ' data-sveltekit-preload-data="hover"';
        return `<a href="${escapeAttribute(href)}"${attributes}>${next(node.content)}</a>`;
      },
    },
  });
}
