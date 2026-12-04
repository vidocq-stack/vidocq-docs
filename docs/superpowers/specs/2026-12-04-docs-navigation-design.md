# Documentation navigation and configuration pages

Design of 2026-12-04 for https://doc.vidocq.dev, discussed with the maintainer on mockups. Items marked
**(proposed)** are the writer's calls, not yet confirmed by the maintainer.

## Why

- A reader who wants the useful properties of a component has to know that they are under *Reference*.
- A component has settings of its own and settings of its Vidocq runtime extension. They are in different places:
  the extensions share one page, `vidocq-runtime/docs/en/modules/ROOT/pages/modules/vidocq-runtime-extensions.adoc`
  (about 2200 lines), while Cassini's *Reference* lists its standalone settings and two mount keys only. The four
  `vidocq.rest.*` keys are not there.
- The left side stacks two menus: the list of components (`ui-bundle/src/partials/components-quick-nav.hbs`) and
  the pages of the current component (`nav.hbs`).
- The page does not use the width of the screen (`.body main` is capped at 78rem).
- A reader coming from vidocq.dev can land on an old version: `ui-bundle/src/js/site.js` stores the version of the
  last page read in `localStorage` (`vidocq-docs-version`) and rewrites the links of the versionless pages to it.
- Some settings are explained in one dense block, or in one line that does not say what they are for.

## Success

A reader who wants to configure REST opens Cassini, clicks **Configuration**, and finds every setting, those of a
Vidocq application first, without knowing beforehand where they are. A reader arriving from vidocq.dev reads the
latest release. The maintainer is satisfied with a preview of the real site before anything is published.

## Non-goals

- No change of documentation tool: Antora stays, with the shared UI bundle of this repository.
- Not in this round: search by section with task words and a version filter, a home page organised by intention,
  a single shared source for the first-service walkthrough, a full review of every page at phone width. They come
  from a separate review and follow later.

## Anti-goals

- A link published elsewhere that stops reaching its content. The IntelliJ plugin already released builds these
  addresses (`DocPages.java` in `VidocqCodeUniverse_VCU/ide_plugins`), for `<version>` = a release or `dev`:
  - `/vidocq/<version>/reference.html#microprofile-config-keys`
  - `/vidocq/<version>/modules/vidocq-runtime-extensions.html#` followed by `keys-of-every-mount`,
    `static-files`, `https`, `schema-migration-keys`, `naming`, `noether-persistence`, `servlet` or
    `foy-websocket`
- Explanations everywhere. Most settings stay one clear line.

## Design

### Navigation

- One tree on the left: domain, component, pages. The separate list of components goes away.
- Domains **(proposed)**: Vidocq Runtime, Transport, Jakarta EE Core, Jakarta EE Web Profile, MicroProfile, as in
  the repository layout; preview components keep a visible *preview* mark.
- Pages of a component, in this order: Overview, Getting started, **Integration** (added after the first preview: Vidocq by
  the CLI or Maven, then the other stacks), **Configuration**, Usage, Concepts and internals,
  Reference (API, modules), TCK, Performance, What's new, Migration. A component without one of them omits it. A
  component without any setting has no Configuration page **(proposed)**.
- *Concepts and internals* is a group of the tree over the two existing pages: no page is merged or renamed. Pages
  outside this list (the runtime's Security, Dev services, Dev console, testing, shipping, migration guides, module
  pages) keep their place and nesting, after Usage **(proposed)**.
- `erasmus` and `tassis`, built from their own repositories, appear in the tree with their pages unchanged; the
  *Jakarta EE Platform* group of today's menu stays **(proposed)**.
- The tree opens on the current component; the others are folded. On a narrow screen the whole tree is folded.
- On the right, an "On this page" list, hidden on narrow screens **(proposed)**.

### Width

The layout uses the width of the window: no 78rem cap. Running text keeps a readable measure; tables and code use
the whole column **(proposed)**.

### Configuration page

One page per component, `configuration.adoc`, with up to three sections:

1. **With Vidocq**: the extension's artifact, its `vidocq.properties` keys (key, default, description), the
   declarative mount keys that concern the component, and one working example.
2. **Standalone**: the settings of the component used without Vidocq.
3. **System properties**: those that apply in both cases.

The documentation of an extension lives with the component it assembles: not its keys only, but its whole section
of today's shared page (startup report, dev console panel, anomaly codes, guides). Keys and their explanations go to
*Configuration*, the rest to *Usage* or to pages under it **(proposed split)**. An extension that assembles no single
component stays in the runtime's documentation **(proposed)**. *Getting started* follows the same order, With Vidocq first,
then Standalone **(proposed)**. *Reference* keeps API, artifacts and modules and links to Configuration.

The pages of the runtime whose addresses are listed under Anti-goals keep existing, with every listed anchor. A
section that moved keeps its heading and anchor there, with a link to its new place: an anchor cannot be redirected
by the server.

Tables are written by hand in this round. Generating them from the `META-INF/vidocq/config-user-keys.properties`
files of the modules is a possible follow-up, not part of this work **(proposed)**.

### Explanations

A table keeps one sentence that is understandable alone. A setting that is not obvious also gets a collapsible
block under the table, answering:

1. Why does it exist?
2. What does one observe when it applies (message, status code)?
3. When should it be changed, with the exact line or command?
4. What does it not cover?

A block is due when the setting concerns security or a limit, offers modes whose choice is not obvious
(`vidocq.rest.mode=auto`), changes behaviour according to other settings, or can cause an error hard to trace back
to it. The block is folded, and opens when the reader arrives by its link. Every statement in it is checked against
the code of the version documented.

Agreed example, `io.vidocq.cassini.maxNumberLength` (in `dev`): why (converting a very long number can keep a core
busy for seconds), what is seen (404 for a path, query or matrix parameter; 400 for a form, header or cookie
parameter and for an entity), when to change it (`-Dio.vidocq.cassini.maxNumberLength=…`), what it does not bound.

### Versions

- Published: the latest release (default), the previous one and `dev`: today 0.5.0, 0.4.0 and `dev`. 0.3.0 leaves.
  The retention of `scripts/cut-docs-release.js` becomes the last two releases plus `dev` **(proposed)**.
- An old 0.3.0 address redirects to the same page of the latest release, or to its component's home. Anchors of
  0.3.0 pages are not guaranteed: the rule under Anti-goals covers the published versions and `dev`
  **(proposed)**.
- The new structure and content apply to every component on the three published lines, 0.4.0 included. Each line
  documents its own code: keys, defaults and explanations are checked against that version, never copied across.
- A versionless page always links to the latest release. No stored preference overrides it; changing version on a
  versioned page still goes to the same page in that version **(proposed mechanism)**.

## Order of work

Everything is built and previewed locally; the site is published once, when every line is ready.

1. The new UI (tree, width, "On this page", versions, version memory fix) with Cassini on `dev` as the pilot
   component, its Configuration page and the agreed explanation, served locally. Iterate until the maintainer is
   satisfied: the other components follow this model.
2. Every other component on `dev`, then the 0.5.0 and 0.4.0 lines, in the same local preview.
3. Publication: one pull request per branch touched (`Vidocq/vidocq`: `main`, `docs/0.5.0`, `docs/0.4.0`; this
   repository: `main`, and its `docs/<version>` branches if their tutorials change), merged close together once the
   maintainer approves the whole preview.

## Constraints

- Nothing is pushed or merged to a branch that publishes doc.vidocq.dev without the maintainer's approval.
- Component content lives in `Vidocq/vidocq` (`main` for `dev`, `docs/0.5.0` for the release); UI, home, tutorials
  and playbooks live here. A change of content goes through a pull request on each line.
- No branch named `docs/*` for work: those names publish or rebuild the site.
- English only (ADR 0004). The UI is shared: no per-component styling.
- This repository's `CLAUDE.md` and `AGENTS.md` fix a canonical section order, Vauban as the structure reference and a
  retention of three releases. The work updates both files where this design changes those rules, with an ADR if the
  repository's practice calls for one.
- The preview must not use ports 3030, 5005 or 8080.

## Left to the builder

Templates, CSS and scripts of the UI bundle; how the single tree is produced from the component navigations; how the
folded blocks are written in AsciiDoc; how anchors and internal links are checked on the generated site.
