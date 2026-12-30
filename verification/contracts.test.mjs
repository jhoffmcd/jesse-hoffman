import test from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { parseFragment } from 'parse5';
import { entryQuery, contentTypes } from '../src/lib/cms-contract.js';
import { safeHref, renderRichText } from '../src/lib/rich-text.js';
import { canCacheRequest } from '../src/lib/cache-policy.js';

const options = { numRuns: 2000, seed: 20261230 };

test('CMS queries accept exactly the declared content types and preserve identifiers', () => {
  fc.assert(
    fc.property(fc.string(), fc.string(), (kind, id) => {
      const query = entryQuery(kind, id);
      if (!Object.hasOwn(contentTypes, kind)) return query === null;
      assert.equal(query.content_type, contentTypes[kind]);
      assert.deepEqual(
        Object.keys(query).sort(),
        (id
          ? ['content_type', kind === 'list' ? 'sys.id' : 'fields.slug']
          : ['content_type']
        ).sort()
      );
      if (id)
        assert.equal(query[kind === 'list' ? 'sys.id' : 'fields.slug'], id);
    }),
    options
  );
  for (const kind of ['constructor', 'toString', '__proto__'])
    assert.equal(entryQuery(kind), null);
  for (const kind of Object.keys(contentTypes))
    assert.ok(entryQuery(kind, 'one'));
});

test('rich-text links cannot create attributes, executable schemes, or extra elements', () => {
  fc.assert(
    fc.property(fc.string(), (uri) => {
      const doc = {
        nodeType: 'document',
        data: {},
        content: [
          {
            nodeType: 'paragraph',
            data: {},
            content: [
              {
                nodeType: 'hyperlink',
                data: { uri },
                content: [
                  { nodeType: 'text', value: 'link', marks: [], data: {} },
                ],
              },
            ],
          },
        ],
      };
      const html = renderRichText(doc);
      const nodes = [];
      function walk(node) {
        nodes.push(node);
        for (const child of node.childNodes || []) walk(child);
      }
      walk(parseFragment(html));
      const links = nodes.filter((x) => x.tagName === 'a');
      assert.equal(links.length, 1);
      assert.equal(
        links[0].attrs.find((x) => x.name === 'href').value,
        safeHref(uri)
      );
      assert.deepEqual(
        links[0].attrs.map((x) => x.name).sort(),
        /^(https?:|\/\/)/i.test(safeHref(uri))
          ? ['href', 'rel', 'target']
          : ['data-sveltekit-preload-data', 'href']
      );
      assert.equal(
        nodes.filter((x) =>
          ['script', 'img', 'iframe', 'svg'].includes(x.tagName)
        ).length,
        0
      );
      assert.ok(!/^(javascript|data|vbscript):/i.test(safeHref(uri)));
    }),
    options
  );
  for (const uri of [
    'javascript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,x',
    '" onmouseover="alert(1)',
  ])
    assert.equal(safeHref(uri), '#');
});

test('cache policy accepts exactly same-origin HTTP GET requests without ranges', () => {
  fc.assert(
    fc.property(
      fc.webUrl(),
      fc.constantFrom('GET', 'POST', 'HEAD', 'PUT', 'DELETE'),
      fc.boolean(),
      (href, method, range) => {
        const url = new URL(href);
        for (const origin of [url.origin, 'https://other.invalid']) {
          assert.equal(
            canCacheRequest(url, origin, method, range),
            method === 'GET' &&
              !range &&
              url.origin === origin &&
              ['http:', 'https:'].includes(url.protocol)
          );
        }
      }
    ),
    options
  );
  assert.equal(
    canCacheRequest(new URL('data:text/plain,hello'), 'null', 'GET', false),
    false
  );
});
