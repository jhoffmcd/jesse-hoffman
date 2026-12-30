# Jesse Hoffman - V2 - The Svelte Edition

## Development

Use Node.js 20.12.1 or newer and Yarn Classic 1.22.22. Use a supported Node.js LTS
release when deploying.

```sh
yarn install --frozen-lockfile
yarn build
yarn test
yarn dev
```

CMS-backed pages need `CONTENTFUL_SPACE` and `CONTENTFUL_ACCESS_TOKEN` in `.env`.
`CONTENTFUL_ENVIRONMENT` defaults to `development`. Building does not require CMS
credentials.

### Dependency maintenance

The current Sapper setup requires Svelte 3. The custom gradient plugin requires
Tailwind CSS 1. Upgrade these together with a SvelteKit and styling migration,
rather than overriding their transitive PostCSS dependencies across major versions.
`yarn audit` still reports advisories in this legacy stack after compatible updates.

`yarn test` checks the production build's home, projects, project-detail, blog,
404, and static assets using fixture Contentful responses. It exercises the real
SDK, Markdown conversion, rich-text rendering, and compiled Tailwind styles without
credentials or outbound network calls. Run `yarn build` first.

`yarn audit:check` fails on new advisories, dependency paths, or severity changes.
`audit-baseline.json` records only the existing legacy-stack findings; it is not a
clean-security result. Remove resolved entries during the framework migration.
The HTML minifier entries include the original `main` revision and review rationale:
they affect the unchanged `sapper > html-minifier@4.0.0` dependency too. The fixed
5.x minifier is asynchronous, so a cross-major override would break Sapper's
synchronous build/export API. Recording these risks does not resolve them.
`yarn verify` runs build, smoke tests, and the audit check together. CI runs these
checks on Node.js 22 and 24 for pull requests and pushes to `main`.

`yarn preview:fixture` serves deterministic CMS content for desktop/mobile visual
review. The Cypress directory and `cy:*` scripts are historical starter-template
tests; Cypress is not installed and those scripts are not the verification gate.

## Observations

While working on this Svelte.js/Sapper.js I want to explore things like composition, developer experience, interoperablity, performance, etc. Here are some thoughts.

### Ability to create dynamic `HTML` element types in a component.

This could be useful for a few types of component use cases:
  - `List` components (`ul`, `ol`)
  - `Button` components (`button`, `a`)
  - `Typography` components (`h1-h6`, `p`)

As noted in [this GitHub issue](https://github.com/sveltejs/svelte/pull/3928), this could take the form of something like this.

```html
<svelte:element tag='h1'>I'm a heading</svelte:element>
```

### Composition of styles related to components

If you wanted to extend a components base style, the only real way to do it is to append the class string provided by `$$props.class`, see the `Container` component at `/src/components/Container.svelte`.

It seems there is some discussion of this with no clear resolution reached [here](https://github.com/sveltejs/svelte/issues/2870)

### Svelte VS Code Extension and ESlint Problems

I have not been able to get ESLint and the Svelte VS Code extension to work at the same time. I can either have Svelte syntax highlighting or live linting, but not both.
