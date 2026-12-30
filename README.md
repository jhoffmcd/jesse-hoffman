# Jesse Hoffman's personal site

SvelteKit 3 and Svelte 5, deployed on Vercel with Node 24. Content comes from Contentful; the existing Tailwind 1 design is preserved.

## Development

Use Node 24 LTS (minimum 22.17) and Yarn Classic 1.22.22.

```sh
yarn install --frozen-lockfile --ignore-scripts
yarn dev
```

Set `CONTENTFUL_SPACE` and `CONTENTFUL_ACCESS_TOKEN` in your environment or local `.env`. `CONTENTFUL_ENVIRONMENT` defaults to `development`. Builds and fixture verification require no CMS credentials. Keep production values in Vercel's environment settings.

`yarn build` produces Vercel deployment output through the official adapter. `yarn build:test` produces a Node server in `build/`, which `yarn start` serves. The Node adapter is also used for deterministic regression tests.

## Verification

```sh
yarn verify
yarn playwright install chromium
VERIFY_BASE_REF=origin/main yarn visual:prepare
yarn test:browser
```

The gate checks types, both production adapters, generated invariants, real-SDK fixture responses, page/API contracts, static assets, and dependency audits. Browser tests compare eight before/after screenshots and exercise navigation, mobile controls, service-worker upgrade, and offline reload. CI runs server checks on Node 22/24 and saves browser evidence.

See [VERIFICATION.md](VERIFICATION.md) for contracts, tolerances, commands, and limits. `yarn preview:fixture` builds and serves deterministic content for manual review.

## Dependency maintenance

Sapper, Svelte 3, and the legacy Rollup/server stack have been removed. Tailwind 1 and its gradient plugin remain to preserve the design; their existing PostCSS advisories are recorded individually in `audit-baseline.json`. `yarn audit:check` rejects new or changed findings. Vercel tracing's transitive archive library is pinned to patched `tar` 8.2.3 and validated by production builds. A styling-stack upgrade can remove the remaining legacy findings separately.
