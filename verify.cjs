const assert = require('node:assert/strict');
const path = require('node:path');
const nockModule = require('nock');
const nock = nockModule.default || nockModule;
const sourceRoot = path.resolve(process.env.VERIFY_SOURCE_ROOT || __dirname);
process.chdir(sourceRoot);
Object.assign(process.env, {
  NODE_ENV: 'production',
  PORT: process.env.VERIFY_PORT || '0',
  CONTENTFUL_SPACE: 'fixture-space',
  CONTENTFUL_ENVIRONMENT: 'development',
  CONTENTFUL_ACCESS_TOKEN: 'fixture-token',
  HTTP_PROXY: '',
  HTTPS_PROXY: '',
  ALL_PROXY: '',
  NO_PROXY: '*',
});
nock.disableNetConnect();
nock.enableNetConnect((host) => /^(127\.0\.0\.1|localhost)(:|$)/.test(host));
const richText = {
  nodeType: 'document',
  data: {},
  content: [
    {
      nodeType: 'paragraph',
      data: {},
      content: [
        { nodeType: 'text', value: 'Fixture biography', marks: [], data: {} },
      ],
    },
  ],
};
const picture =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><rect width="400" height="300" fill="#171717"/><circle cx="200" cy="110" r="55" fill="#ccc"/><path d="M90 300v-30a110 110 0 0 1 220 0v30" fill="#ccc"/></svg>'
  );
const asset = {
  sys: { id: 'asset', type: 'Asset' },
  fields: {
    title: 'Fixture image',
    description: 'Fixture image',
    file: { url: picture, details: { image: { width: 400, height: 300 } } },
  },
};
const entry = (id, fields) => ({ sys: { id, type: 'Entry' }, fields });
const project = entry('project', {
  title: 'Fixture project',
  slug: 'fixture-project',
  description: 'A **bold** project.',
  tech: ['Svelte'],
  roles: ['Engineer'],
  featuredImage: asset,
  thumbnailImage: asset,
  sortOrder: 1,
});
const observed = [];
nock('https://cdn.contentful.com')
  .persist()
  .get('/spaces/fixture-space/environments/development/entries')
  .query(true)
  .reply(function (uri) {
    const query = new URL(
      typeof uri === 'string' ? uri : uri.url,
      'https://cdn.contentful.com'
    ).searchParams;
    const type = query.get('content_type');
    observed.push(type);
    const items =
      query.get('fields.slug') === 'missing' ||
      query.get('sys.id') === 'missing'
        ? []
        : type === 'page'
          ? [
              entry('page', {
                pageHeading: 'Fixture heading',
                body: richText,
                gallery: [asset],
              }),
            ]
          : type === 'list'
            ? [entry('list', { listItems: [] })]
            : type === 'project'
              ? [project]
              : [];
    return [
      200,
      {
        sys: { type: 'Array' },
        total: items.length,
        skip: 0,
        limit: 100,
        items,
      },
      { 'Content-Type': 'application/json' },
    ];
  });
let server;
let preview = false;
(async () => {
  if (
    require('node:fs').existsSync(path.join(sourceRoot, 'build/handler.js'))
  ) {
    const { handler } = await import(
      require('node:url').pathToFileURL(
        path.join(sourceRoot, 'build/handler.js')
      ).href
    );
    server = require('node:http').createServer(handler);
    await new Promise((resolve) =>
      server.listen(Number(process.env.PORT), '127.0.0.1', resolve)
    );
  } else {
    server = require(
      path.join(sourceRoot, '__sapper__/build/server/server.js')
    ).server;
  }
  if (!server.listening)
    await new Promise((resolve) => server.once('listening', resolve));
  process.env.PORT = String(server.address().port);
  const base = `http://127.0.0.1:${server.address().port}`;
  if (process.argv.includes('--serve')) {
    preview = true;
    console.log(`Fixture preview: ${base}`);
    for (const signal of ['SIGINT', 'SIGTERM'])
      process.once(signal, () => {
        server.close(() => process.exit(0));
      });
    return;
  }
  for (const [route, status, match] of [
    ['/', 200, /Fixture heading/],
    ['/projects', 200, /Fixture project/],
    ['/projects/fixture-project', 200, /<b>bold<\/b>/],
    ['/blog', 200, /Writing still in progress/],
    ['/projects/missing', 404, /Not found/i],
    ['/does-not-exist', 404, /Not found/i],
  ]) {
    const response = await fetch(base + route);
    const html = await response.text();
    assert.equal(response.status, status, `${route}: ${html.slice(0, 300)}`);
    assert.match(html, match, route);
    console.log(`PASS ${route} (${status})`);
    if (route === '/') {
      const assets = [
        ...html.matchAll(/(?:href|src)="([^" ]+\.(?:css|js))"/g),
      ].map((m) => m[1]);
      assert.ok(
        assets.some((a) => a.endsWith('.css')),
        'Stylesheet emitted'
      );
      let allCss = '';
      for (const assetUrl of assets) {
        const assetResponse = await fetch(new URL(assetUrl, base + '/'));
        assert.equal(assetResponse.status, 200, assetUrl);
        if (assetUrl.endsWith('.css')) {
          const css = await assetResponse.text();
          assert.ok(!css.includes('@apply'), 'Tailwind directives compiled');
          allCss += css;
        }
      }
      assert.ok(allCss.includes('.bg-retro'), 'Custom gradient generated');
      console.log(
        `PASS ${assets.length} production assets and compiled Tailwind CSS`
      );
    }
  }
  for (const [route, status] of [
    ['/api/cms/projects', 200],
    ['/api/cms/projects/fixture-project', 200],
    ['/api/cms/pages/about', 200],
    ['/api/cms/list/fixture', 200],
    ['/api/cms/unknown', 404],
    ['/api/cms/projects/missing', 404],
  ]) {
    const response = await fetch(base + route);
    assert.equal(response.status, status, route);
    const content = await response.text();
    assert.ok(!content.includes('fixture-token'), 'Credential remains private');
    if (status === 200) {
      const body = JSON.parse(content);
      assert.ok(
        route === '/api/cms/projects' ? Array.isArray(body.items) : body.fields,
        route
      );
    }
    console.log(`PASS ${route} (${status})`);
  }
  assert.ok(
    ['page', 'list', 'project'].every((t) => observed.includes(t)),
    'Real SDK requested all CMS content types'
  );
  console.log(
    'PASS Contentful SDK responses, rich-text HTML, and Markdown conversion'
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    if (!preview) {
      nock.cleanAll();
      nock.enableNetConnect();
      server.close();
    }
  });
