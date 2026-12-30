# Verification contracts

The SvelteKit migration preserves the site and public CMS paths while replacing Sapper's routing, hydration, builds, and service worker. These checks are executable contracts, not a proof of the entire application.

## Commands

Use Node 24 LTS (minimum 22.17) and Yarn Classic 1.22.22.

```sh
yarn install --frozen-lockfile --ignore-scripts
yarn verify
yarn playwright install chromium
VERIFY_BASE_REF=origin/main yarn visual:prepare
yarn test:browser
```

`verify` checks application and service-worker types, builds both the Vercel deployment and the Node test server, runs generated properties and server smoke checks, then enforces the dependency audit policy. CI runs it on Node 22 and 24.

`visual:prepare` builds an isolated Git worktree of the requested baseline. It supports the previous Sapper implementation and the new SvelteKit implementation. The browser suite starts both versions with the same mocked Contentful responses. To use an existing, already-built baseline, set `VERIFY_BASE_ROOT` when running `test:browser`. Preparing a second baseline requires explicitly removing the first worktree (`git worktree remove .verification/baseline`).

## Properties and behavior

- CMS queries accept only pages, list, projects, and posts; assets have their separate API. List identifiers use `sys.id`; other identifiers use `fields.slug`.
- Project sorting preserves all entries, never mutates its input, is idempotent, keeps equal ranks stable, and places missing/nonfinite ranks last. A pure comparator replaces the original boolean comparator.
- Rich-text URLs cannot inject attributes or executable URL schemes. A real HTML parser checks the output of 2,000 generated inputs. External links keep safe new-tab attributes.
- Service-worker caching accepts only same-origin HTTP(S) GET requests without byte ranges. Worker upgrade removes old site caches, preserves unrelated caches, and keeps visited pages available offline.
- Server smoke tests exercise the real Contentful SDK with network-isolated fixtures, existing pages and API envelopes, Markdown/rich text, missing-content 404s, compiled CSS, and production assets.
- Browser tests assert hydration without runtime errors, same-document navigation, active navigation, history, direct project loads, mobile drawer controls, and offline reload.
- CMS credentials stay in server-only modules; server responses expose generic upstream-error messages.

## Visual gate

Eight full-page screenshot pairs cover home, projects, project detail, and writing at 1440×1000 and 390×844. Both revisions use the same browser, viewport, content, loaded fonts, and reduced-motion setting. Service workers are blocked for comparisons and tested separately. Analytics requests are blocked.

Screenshot dimensions must match. Pixelmatch uses a 0.1 color-distance threshold and permits at most 0.1% differing pixels, allowing small antialiasing noise. Before, after, difference images, metrics, and failure traces are uploaded by CI. A failing gate requires investigation or an explicitly reviewed design change; increasing tolerance is not a routine fix.

## Security and limits

The migration removes the Sapper/Svelte 3 audit entries. Remaining exact baseline entries belong to the existing Tailwind 1/PostCSS 7 styling stack, which still needs a separate upgrade. New IDs, paths, modules, and severity changes fail closed. Vercel tracing's transitive `tar` is resolved to patched 8.2.3; both deployment tracing and Node runtime builds are checked.

Generated tests use a fixed seed (20261230) and 2,000 cases per property. They sample broad input spaces; they are not exhaustive proofs. Fixture tests do not validate private production CMS records or account configuration. Visual comparisons cover deterministic fixture pages rather than every possible content record. The browser service-worker test seeds legacy cache names; it does not emulate every old open-tab state. Production deployment is confirmed separately after merge.
