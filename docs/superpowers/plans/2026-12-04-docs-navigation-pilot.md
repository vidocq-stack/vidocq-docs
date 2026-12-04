# Documentation Navigation, Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A local preview of doc.vidocq.dev with the new UI and Cassini on `dev` reorganised around a Configuration page, for the maintainer to iterate on.

**Architecture:** UI changes live in `ui-bundle/` of vidocq-docs; Cassini and runtime page changes live in a monorepo worktree. A preview playbook builds `dev` from those two worktrees and the released lines from their published branches.

**Tech Stack:** Antora 3.1, Handlebars UI bundle, plain browser JavaScript, `node:test`, AsciiDoc.

**Spec:** `docs/superpowers/specs/2026-12-04-docs-navigation-design.md`

**Not in this plan:** the other components and the 0.5.0 and 0.4.0 content (spec, order of work, step 2). They get their own plan once the pilot model is approved. No push, no pull request.

## Global Constraints

- Worktrees: `DOCS=/Users/yblazart/projects/perso/vidocq-workspace/vidocq-docs/train/docs-navigation` (exists) and `MONO=/Users/yblazart/projects/perso/vidocq-workspace/vidocq/train/docs-pilot` (Task 1). Nothing is edited in a `main` checkout.
- No push. No branch named `docs/*`.
- Commits: `git commit -S -s`, Conventional Commits in English, with the session's `Co-Authored-By:` trailer.
- English only. No per-component styling.
- Preview port 4180; never 3030, 5005 or 8080. Stop your own server by its PID, never with a `pkill` pattern.
- No Maven build is needed. Never write into `~/.m2`.
- A new file takes the licence header of a sibling, if its siblings have one.
- Tests: `node --test scripts/*.test.js ui-bundle/test/*.test.js` from `$DOCS`.

## Review Focus

- A browser that still holds `vidocq-docs-version=0.4.0`: the home links to the latest release (Task 2).
- A component whose `nav.adoc` has no single root entry (erasmus, tassis, the runtime's nesting): every page stays in the tree (Task 4).
- An old 0.3.0 address of a page that no longer exists: it reaches the component's home, not a 404 (Task 3).
- An address with an anchor published by the IntelliJ plugin after sections moved: the anchor still exists (Task 7).
- A page with no or one heading: no empty "On this page" column (Task 5).

## Deviation to confirm

The mockup shows other components unfoldable in place. This plan renders them as links: choosing one opens its pages. Antora gives a page the navigation of its own component only.

---

### Task 1: Preview harness

**Files:**
- Create: `$DOCS/antora-playbook-preview.yml`, `$DOCS/scripts/preview.sh`
- Modify: `$DOCS/.gitignore` (only if `build/` is not already ignored)

**Interfaces:**
- Produces: `bash scripts/preview.sh` builds the UI bundle and the site into `$DOCS/build/preview` and serves it on `http://localhost:4180`.

- [ ] **Step 1:** `git -C <workspace>/vidocq/main fetch origin && git -C <workspace>/vidocq/main worktree add -b train/docs-pilot <MONO> origin/main`.
- [ ] **Step 2:** Write the playbook from `antora-playbook-local.yml` with these differences: `site.url: http://localhost:4180`; `output.dir: ./build/preview`; monorepo `dev` from `url: ../../../vidocq/train/docs-pilot`, `branches: HEAD`, same `start_paths`; monorepo `docs/0.5.0` and `docs/0.4.0` from `https://codefloe.com/Vidocq/vidocq.git`; erasmus and tassis from their https URLs; `content/home` and `content/tutorials` from `../..` for `HEAD`, tutorials `docs/0.5.0` and `docs/0.4.0` from `https://codefloe.com/Vidocq/vidocq-docs.git`; no 0.3.0 source.
- [ ] **Step 3:** Write `preview.sh`: `build-local.sh --ui-only`, `npm ci` at the root if `node_modules/@antora` is absent, `antora --fetch antora-playbook-preview.yml`, then `python3 -m http.server 4180 --bind 127.0.0.1 -d build/preview`.
- [ ] **Step 4:** Run it. Expected: build succeeds; `/cassini/dev/index.html` and `/cassini/0.5.0/index.html` answer 200; no `/cassini/0.3.0/`. If Antora rejects a linked worktree as source URL, use the main repository URL with the source key `worktrees:` naming `train/docs-pilot`, and say so in the commit.
- [ ] **Step 5:** Commit `build(docs): preview playbook for the new documentation layout`.

### Task 2: No remembered version

**Files:**
- Modify: `$DOCS/ui-bundle/src/js/site.js` (`setupVersionSelector`), `ui-bundle/src/helpers/version-options.js` (comment)
- Test: `$DOCS/ui-bundle/test/site.test.js`, with `ui-bundle/test/dom.js` (a minimal fake document, run `site.js` through `node:vm`)

**Interfaces:**
- Produces: `loadSite({ html, storage, hash }) -> { document, window, location }` in `dom.js`, reused by Tasks 5 and 6.

- [ ] **Step 1: Failing tests**

```js
test('a stored version does not rewrite the links of a versionless page', () => {
  const s = loadSite({ html: versionlessPage, storage: { 'vidocq-docs-version': '0.4.0' } });
  assert.equal(s.link('cassini').href, '../cassini/0.5.0/index.html');
  assert.equal(s.selector().value, '0.5.0');
});
test('choosing a version on a versionless page rewrites its links, without storing it', () => {
  const s = loadSite({ html: versionlessPage, storage: {} });
  s.choose('0.4.0');
  assert.equal(s.link('cassini').href, '/cassini/0.4.0/index.html');
  assert.deepEqual(s.storage, {});
});
test('choosing a version on a versioned page goes to the same page in that version', () => {
  const s = loadSite({ html: versionedPage, storage: {} });
  s.choose('0.4.0');
  assert.equal(s.location.href, '../0.4.0/usage.html');
});
```

- [ ] **Step 2:** Run; the first two fail.
- [ ] **Step 3:** Remove every read and write of `STORAGE_VERSION`; remove the stored key once on load (`localStorage.removeItem`, inside `try`). Theme storage stays.
- [ ] **Step 4:** Run; all pass.
- [ ] **Step 5:** Commit `fix(ui): the home page always links to the latest release`.

### Task 3: Two releases and dev

**Files:**
- Modify: `antora-playbook.yml`, `antora-playbook-local.yml` (remove every 0.3.0 source and branch), `scripts/cut-docs-release.js` (default `--keep` 2), `scripts/gen-redirects.js`, `CLAUDE.md`, `AGENTS.md` (retention)
- Create: `scripts/dropped-releases.json` (`["0.3.0"]`), `scripts/gen-redirects.test.js`

**Interfaces:**
- Produces: `redirectRules(siteDir, { retired, dropped }) -> string[]` exported by `gen-redirects.js`; the script still writes `_redirects` when run directly.

- [ ] **Step 1: Failing tests** on a temporary site tree holding `cassini/0.5.0/{index,usage}.html` and `cassini/dev/index.html`:

```js
test('a page of a dropped release redirects to the same page of the latest one', () => {
  assert.ok(rules.includes('/cassini/0.3.0/usage /cassini/0.5.0/usage 301'));
  assert.ok(rules.includes('/cassini/0.3.0/usage.html /cassini/0.5.0/usage.html 301'));
});
test('any other address of a dropped release reaches the component home, after the exact rules', () => {
  const splat = rules.indexOf('/cassini/0.3.0/* /cassini/0.5.0/ 301');
  assert.ok(splat > rules.indexOf('/cassini/0.3.0/usage /cassini/0.5.0/usage 301'));
});
test('the rules stay within the limits of Cloudflare Pages', () => {
  assert.ok(rules.filter((r) => !r.includes('*')).length <= 2000);
  assert.ok(rules.filter((r) => r.includes('*')).length <= 100);
});
```

- [ ] **Step 2:** Run; fail (`redirectRules` is not exported).
- [ ] **Step 3:** Implement: for each component with a latest release, exact rules (both address forms) per page of that release for each dropped version, then one splat to the component home.
- [ ] **Step 4:** Run tests, then the preview build followed by `redirectRules` on `build/preview`; record both rule counts. If a limit is passed, stop and report.
- [ ] **Step 5:** Commit `build(docs): publish two releases and dev, redirect the 0.3.0 addresses`.

### Task 4: One tree on the left

**Files:**
- Create: `ui-bundle/src/helpers/site-tree.js`, `ui-bundle/src/partials/site-tree.hbs`, `ui-bundle/test/site-tree.test.js`
- Delete: `helpers/components-quick-nav.js`, `partials/components-quick-nav.hbs`
- Modify: `partials/nav.hbs`, `css/nav.css`, `js/site.js` (menu button on narrow screens), `CLAUDE.md`, `AGENTS.md` (section order), and an ADR in `docs/adr` for the new order and retention if the existing ADRs record such rules

**Interfaces:**
- Produces: helper `site-tree(options) -> { top: Entry[], domains: { label, items: Entry[] }[] }` with `Entry = { name, title, spec, url, isCurrent, preview, pages }`; `pages` is non-null for the current component only.
- Domains, in order: `Transport` [chappe], `Jakarta EE Core` [vauban, champollion, cassini], `Jakarta EE Web Profile` [foy, peano, ibarra, bodoni, mansart, noether, erasmus, kerckhoffs], `Jakarta EE Platform` [tassis], `MicroProfile` [ravel, knock, dirac, heisenberg, humboldt, cervantes, cyrano, grimm]. `top`: home, tutorials, vidocq. `preview`: noether, kerckhoffs. Unlisted components form a last domain `Other`. Spec short names and version filtering: as in the deleted helper.

- [ ] **Step 1: Failing tests:** only the current entry has `pages`; a navigation with one root linking the component index gives `pages[0] = { content: 'Overview', url }` followed by the root's children; a navigation with several roots, or a root without url, is returned unchanged; `kerckhoffs.preview === true`; on a `0.5.0` page a dev-only component is absent; an unknown component appears under `Other`.
- [ ] **Step 2:** Run; fail.
- [ ] **Step 3:** Implement helper and templates; `nav-items.hbs` keeps rendering the page levels. Domain headings are plain headings; components are single lines.
- [ ] **Step 4:** Tests pass; preview: on `/cassini/dev/`, one list on the left; on the runtime's pages, the dev console pages and reactor sub-modules are present; at 390 px width the tree is behind a "Menu" button.
- [ ] **Step 5:** Commit `feat(ui): one navigation tree on the left`.

### Task 5: Full width and "On this page"

**Files:**
- Modify: `css/layout.css`, `layouts/default.hbs`, `js/site.js`
- Create: `css/toc.css` (imported by `site.css`)
- Test: `ui-bundle/test/site.test.js`

**Interfaces:**
- Consumes: `loadSite` (Task 2).
- Produces: `<aside class="toc">` filled from the `h2`/`h3` with an id in `article.doc`, `hidden` when fewer than 2.

- [ ] **Step 1: Failing tests:** two headings give two links `#<id>` with the heading texts (badge text `NEW` excluded); one heading leaves the aside hidden.
- [ ] **Step 2:** Run; fail.
- [ ] **Step 3:** Implement. Grid `18rem minmax(0,1fr) 13rem`, no `max-width` on `.body main`; running text keeps `--content-max`; tables and listings use the column and scroll inside it. Aside hidden under 1100 px, single column under 800 px.
- [ ] **Step 4:** Tests pass; preview at 1920, 1280 and 390 px: no horizontal page scroll on `/cassini/dev/reference.html`.
- [ ] **Step 5:** Commit `feat(ui): use the window width and list the sections of a page`.

### Task 6: Folded explanations that open on their link

**Files:**
- Modify: `js/site.js`, `css/content.css`
- Test: `ui-bundle/test/site.test.js`

**Interfaces:**
- Produces: on load and on `hashchange`, every `<details>` that is the target of the hash, or contains it, is open. Authors write `[#<id>%collapsible]`, `.Title`, `====`.

- [ ] **Step 1: Failing tests:** `loadSite({ hash: '#max-number-length-explained' })` opens that block and leaves another closed; an unknown hash throws nothing.
- [ ] **Step 2:** Run; fail.
- [ ] **Step 3:** Implement, and style the block as in the mockup (accent bar on the left).
- [ ] **Step 4:** Run; pass.
- [ ] **Step 5:** Commit `feat(ui): an explanation opens when the reader follows its link`.

### Task 7: Cassini Configuration page and its extension's section (`dev`)

`C=$MONO/vidocq-components/vidocq-components-jakartaee/vidocq-components-jakartaee-core/cassini/docs/en/modules/ROOT`,
`R=$MONO/vidocq-runtime/docs/en/modules/ROOT/pages/modules/vidocq-runtime-extensions.adoc`,
`K=$MONO/vidocq-runtime/vidocq-runtime-extensions/vidocq-runtime-extensions-jakartaee-core/vidocq-runtime-cassini-rest-extension/src/main/resources/META-INF/vidocq/config-user-keys.properties`

**Files:**
- Create: `$C/pages/configuration.adoc`, `$C/pages/vidocq-extension.adoc`, `$DOCS/scripts/check-pages.js`, `$DOCS/scripts/check-pages.test.js`, `$DOCS/scripts/published-anchors.json`
- Modify: `$C/nav.adoc`, `$C/pages/{reference,getting-started,whats-new}.adoc`, `$R`, every page whose xref targets a moved anchor

**Interfaces:**
- Produces: `missingKeys(propertiesText, adocText) -> string[]` (keys written `<x>` may appear as `<name>`); `missingAnchors(siteDir, addresses) -> string[]`; CLI `node scripts/check-pages.js keys <properties> <adoc>` and `... anchors <siteDir> scripts/published-anchors.json`, exit 1 with the list.
- `published-anchors.json`: `/vidocq/dev/reference.html#microprofile-config-keys`, and `/vidocq/dev/modules/vidocq-runtime-extensions.html#` + `keys-of-every-mount`, `static-files`, `https`, `schema-migration-keys`, `naming`, `noether-persistence`, `servlet`, `foy-websocket`, `cassini-rest-report`, `cassini-rest-live`, `rest-as-servlet`, `declarative-mounts`.

- [ ] **Step 1: Failing tests** for both functions (a missing key, a `<mount>` key written `<name>`, a missing id, a missing page); implement; run; pass.
- [ ] **Step 2:** Run both CLIs before any page change. Expected: `keys` fails (no page); `anchors` passes, except any address the list gets wrong, which you correct now against the unchanged build.
- [ ] **Step 3:** Write `configuration.adoc`: `== With Vidocq` (artifact `io.vidocq.runtime.extensions.jakartaee.core:vidocq-runtime-cassini-rest-extension`, table of every key of `$K` with default and description, `vidocq.http.mount.<name>.type`/`.path`, one `vidocq.properties` example with `include-packages`), `== Standalone` (the table and the free-port subsection of `reference.adoc`), `== System properties` (`io.vidocq.cassini.maxNumberLength`, keeping `[.tag-new]#NEW#`).
- [ ] **Step 4:** Add two folded blocks, each answering why, what is observed, when to change, what it does not cover: `max-number-length-explained` (from today's `#number-limits` text) and `rest-mode-explained` (`vidocq.rest.mode`). Check every statement against the sources of `cassini` and of the extension in `$MONO`; list in the commit body the files that prove each block.
- [ ] **Step 5:** Move to `vidocq-extension.adoc` the runtime page's REST material: the `rest` startup report and its dev console panel (`#cassini-rest-report`, `#cassini-rest-live`), REST as a Servlet (`#rest-as-servlet`) and the details of `restful` mounts. In `$R` keep each heading and anchor with one sentence and an xref `{page-component-version}@cassini::...`. In `reference.adoc` do the same for `#configuration`, `#free-port`, `#number-limits`. Retarget the other xrefs.
- [ ] **Step 6:** `nav.adoc`, in this order: Getting started, Configuration, Usage (child: "With Vidocq: report and dev console"), "Concepts and internals" (children concepts and internals), Reference, TCK, What's new, Migration.
- [ ] **Step 7:** `getting-started.adoc`: first `== With Vidocq` (the extension dependency as written in the runtime's pages, a resource, link to `vidocq::getting-started.adoc`), then `== Standalone` over the existing sections, their anchors unchanged.
- [ ] **Step 8:** Rebuild the preview; run both CLIs. Expected: no missing key, no missing anchor; the Antora log has no `ERROR` and no unresolved xref for cassini or vidocq.
- [ ] **Step 9:** Commit in `$MONO` `docs(cassini): one Configuration page, with the Vidocq extension first`, and in `$DOCS` `build(docs): check the configuration keys and the published anchors`.

### Task 8: Hand over the preview

- [ ] **Step 1:** Run all tests; clean preview build; leave the server running in the background and note its PID.
- [ ] **Step 2:** Look at the home, `/cassini/dev/configuration.html`, a runtime page and one erasmus page at 1280 and 390 px, with screenshots from a headless browser or the visual companion, not the maintainer's Chrome.
- [ ] **Step 3:** Report to the maintainer: the address, what changed, what was not verified, the deviation above.
