import test from 'node:test';
import assert from 'node:assert/strict';
import nock from 'nock';
import * as fc from 'fast-check';
import { readCms } from '../src/lib/server/cms.js';

test('project collections preserve upstream order and fields through the real SDK', async () => {
  const previous = { ...process.env };
  Object.assign(process.env, {
    CONTENTFUL_SPACE: 'fixture-space',
    CONTENTFUL_ACCESS_TOKEN: 'secret-marker',
    CONTENTFUL_ENVIRONMENT: 'development',
  });
  nock.disableNetConnect();
  try {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.option(fc.integer(), { nil: undefined }), {
          maxLength: 20,
        }),
        async (ranks) => {
          const items = ranks.map((sortOrder, index) => ({
            sys: { type: 'Entry', id: String(index) },
            fields:
              sortOrder === undefined
                ? { title: String(index) }
                : { title: String(index), sortOrder },
          }));
          const scope = nock('https://cdn.contentful.com')
            .get('/spaces/fixture-space/environments/development/entries')
            .query({ content_type: 'project' })
            .reply(200, {
              sys: { type: 'Array' },
              items,
              total: items.length,
              skip: 0,
              limit: 100,
            });
          const result = await readCms('projects');
          assert.deepEqual(result.items, items);
          assert.ok(scope.isDone());
        }
      ),
      { numRuns: 2000, seed: 20261230 }
    );
  } finally {
    for (const key of [
      'CONTENTFUL_SPACE',
      'CONTENTFUL_ACCESS_TOKEN',
      'CONTENTFUL_ENVIRONMENT',
    ]) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    nock.cleanAll();
    nock.enableNetConnect();
  }
});

test('CMS errors preserve status contracts and never expose upstream credentials', async () => {
  const keys = [
    'CONTENTFUL_SPACE',
    'CONTENTFUL_ACCESS_TOKEN',
    'CONTENTFUL_ENVIRONMENT',
  ];
  const previous = keys.map((key) => process.env[key]);
  nock.disableNetConnect();
  try {
    delete process.env.CONTENTFUL_SPACE;
    delete process.env.CONTENTFUL_ACCESS_TOKEN;
    await assert.rejects(readCms('unknown'), (error) => error.status === 404);
    await assert.rejects(
      readCms('constructor'),
      (error) => error.status === 404
    );
    await assert.rejects(
      readCms('pages', 'about'),
      (error) =>
        error.status === 503 &&
        error.body.message === 'Content is temporarily unavailable'
    );
    Object.assign(process.env, {
      CONTENTFUL_SPACE: 'fixture-space',
      CONTENTFUL_ACCESS_TOKEN: 'secret-marker',
      CONTENTFUL_ENVIRONMENT: 'development',
    });
    for (const status of [401, 404]) {
      const scope = nock('https://cdn.contentful.com')
        .get('/spaces/fixture-space/environments/development/entries')
        .query(true)
        .reply(status, {
          message: 'secret-marker',
          requestId: 'private-request',
          sys: {
            id: status === 404 ? 'NotFound' : 'AccessTokenInvalid',
            type: 'Error',
          },
        });
      await assert.rejects(readCms('pages', 'about'), (error) => {
        assert.equal(error.status, status === 404 ? 404 : 502);
        assert.ok(!JSON.stringify(error).includes('secret-marker'));
        assert.ok(!JSON.stringify(error).includes('private-request'));
        return true;
      });
      assert.ok(scope.isDone());
    }
    const scope = nock('https://cdn.contentful.com')
      .get('/spaces/fixture-space/environments/development/entries')
      .query(true)
      .reply(200, {
        items: [],
        total: 0,
        skip: 0,
        limit: 100,
        sys: { type: 'Array' },
      });
    await assert.rejects(
      readCms('pages', 'missing'),
      (error) => error.status === 404
    );
    assert.ok(scope.isDone());
  } finally {
    keys.forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    });
    nock.cleanAll();
    nock.enableNetConnect();
  }
});
