---
name: bst-dependency-selection
description: Evaluate and select dependency versions for a JavaScript or TypeScript project using real version metadata and weekly npm download counts as evidence. Output recommendations only and never modify files. Use when the user asks which version to install, whether to upgrade, what an upgrade affects, whether a version is too old, or to compare or review dependency versions in package.json or workspace config, including vague requests like check this package or can this version be used.
license: MIT
author: Felix Tang（BinarySovereign）
---

# Dependency Selection

## Goal

Provide evidence-backed dependency version recommendations for the current JavaScript or TypeScript project. Every version number in a recommendation must be traceable to the actual output of a command; if this is not possible, mark it as unverified instead of giving an answer that looks certain. Use weekly npm download counts as a package-level gate to avoid introducing packages that almost no one uses into the lockfile.

## Repository survey

Before querying versions, inspect the repository to learn how dependencies are managed:

- Root `package.json`: the project manifest, runtime declarations (`engines`, `.nvmrc`, `.node-version`), the package manager (`packageManager` field or lockfile), and shared dev tooling.
- Package manager: use the one the project already uses. Read the lockfile and `packageManager` field to tell `pnpm` from `npm`, `yarn`, or `bun`, and run the matching view, outdated, and why commands.
- Workspace layout: workspace packages and any shared version catalogs, overrides, or dependency groups. If the project uses catalogs, versions live there and packages reference them; update the catalog first, then the package reference.
- Separate manifests: test or tooling packages may live in their own `package.json` files; check them before recommending an upgrade.
- Runtime and build: whether the project is a Node CLI or server, a browser bundle, an Electron app, a library, or a mix, so runtime constraints can be judged correctly.

## Workflow

### 1. Collect candidate versions

First find out what is available, then decide what to choose.

| Purpose | Command |
| --- | --- |
| Version tag distribution | `pnpm view <pkg> dist-tags --json` |
| Full version list | `pnpm view <pkg> versions --json` |
| Hard constraints of a candidate | `pnpm view <pkg>@<ver> engines peerDependencies peerDependenciesMeta --json` |
| Deprecation and publish time | `pnpm view <pkg>@<ver> deprecated time.modified --json` |
| Download counts (batch) | `node <skill-dir>/scripts/downloads.js <pkg> [<pkg>...]` |
| Download count (single package) | `curl -s https://api.npmjs.org/downloads/point/last-week/<pkg>` |
| Current lag | `pnpm outdated -r` |
| Actual resolution result | `pnpm why <pkg> -r` |
| Repository version conventions | Read the dependency and catalog sections of the manifest and workspace config |

The commands above use `pnpm`; when the project uses another package manager, substitute `npm view`, `yarn info`, `bun pm view`, and the matching outdated and why commands.

Besides `latest`, `dist-tags` often contains historical major-line tags (such as `V4`) and `previous`, which can identify the last stable version of a major line. Looking only at `latest` is risky: it may have been published hours ago or have known regressions, while `previous` is the previous stable line. When making a recommendation, state which line you prefer and why.

### 2. Apply the package-level gate before filtering versions

The package-level gate decides whether a package is worth discussing; version-level constraints decide whether a version can be installed into the repository. The package-level gate must come first.

#### 2.1 Download threshold

Use the latest week (`last-week`) download count as the basis:

| Weekly downloads | Verdict | Handling |
| --- | --- | --- |
| < 10,000 | Exclude | Do not enter version comparison. If the user's goal can only be achieved by this package, switch to finding alternatives: give 2–3 candidates of higher magnitude and explain the trade-offs |
| 10,000 ~ 100,000 | Gray zone | May be adopted, but the real value must be written in the evidence and you must explain why there is no more mainstream alternative |
| ≥ 100,000 | Allow | Proceed normally to version-level filtering |

10,000 is a default, not dogma. When the candidate is the only usable tool in an ecosystem, or the repository already depends on a set of niche packages, you may lower the threshold with `--min <n>` and state the reason; raising the threshold when choosing packages for the core build chain or runtime is also reasonable, depending on the impact of failure.

This gate governs whether to introduce a package, not whether to upgrade one. Packages already in `package.json` are not subject to hard exclusion: you are already using them; refusing to upgrade because of low download counts only makes you bear both the cost of an old version and that of a niche package. In this case, write the low download count as a long-term maintenance risk and suggest evaluating alternatives, but still give version recommendations as usual.

Skip the download threshold in the following cases and record them under unverified items:
- In-repo packages referenced via the `workspace:` protocol
- Private registry or enterprise-internal packages
- Names that do not exist on npm at all; for a package about to be newly introduced, this is the strongest exclusion signal, usually a typo or a counterfeit package

#### 2.2 Version-level constraints

Check each item; any one may eliminate a candidate:

1. Engine constraints: compare `engines.node` with the project's declared Node requirement in the root `package.json`, `.nvmrc`, `.node-version`, or CI configuration. Note that `">=20"` includes `20.0.0`, while many packages require `^20.19.0`; this looks compatible but is not. Such conflicts are prerequisites that must be changed first and must be called out separately, not mixed into the upgrade action.
2. peer dependencies: read the candidate's `peerDependencies` and `peerDependenciesMeta`, and compare them item by item with the repository's current versions. Do not infer compatibility from major version numbers: peer ranges often span multiple major versions (e.g. `^6 || ^7 || ^8`) and often reject certain ranges within the same major version.
3. Runtime constraints: check the candidate against every runtime the project targets, not only against the host Node version. For a browser bundle, check the target browser matrix; for Electron, check Electron's bundled Chromium and Node; for a server or CLI, check the production Node version. Any native module (for example `better-sqlite3`, `sharp`, or `canvas`) must match the target runtime ABI and platform and usually needs a rebuild or prebuild step; treat it as part of the runtime cluster rather than a standalone package.
4. Process boundaries: a package used in one execution environment must not depend on APIs missing there, such as main/preload versus renderer, server versus client, or Node versus browser. Check the candidate's entry points and export conditions (`exports`, `browser`, `main`, `module`) before recommending it for a specific environment.
5. Bundling and tree-shaking: identify the project's bundler (Vite, Rollup, webpack, esbuild, Babel, and so on). Prefer ESM and side-effect-free packages; flag CJS-only packages, packages that pull in large polyfills, or packages that cannot be tree-shaken.
6. Linked clusters: package groups that must move together. Identify them from peer declarations and official docs; common examples are a framework core with its runtime and plugin packages, a test runner with its UI and coverage packages, a linter with its plugins and parser, a build tool with its plugin major lines, and a runtime with its native modules and rebuild tooling. Changing only one member is a common mistake; check peer declarations to confirm the cluster boundary.
7. Grouping: if the project uses version catalogs or workspace dependency groups, a candidate should fit into an existing group. If it does not, first ask why it needs a separate group rather than casually adding a line.
8. Pre-release versions: by default, exclude `alpha`, `beta`, `rc`, and `next`. Do not include them in recommendations unless the user explicitly asks to experiment.

### 3. Verdict

Packages stopped by the package-level gate are judged as Exclude. Candidates that reach this step have only four verdicts, which must be labeled explicitly:

- Exclude: the package itself should not be used, e.g. downloads are too low, it does not exist on npm, or it is clearly unmaintained. Give the values on which the exclusion is based and point out alternative directions.
- Allow: satisfies all constraints and can be adopted directly. State whether it crosses a major version, and the breaking changes when it does.
- Conflict: can only hold if other packages are changed as well, e.g. the new version raises the `@types/node` lower bound to 22 while the project targets Node 20. List the complete knock-on chain and give a knock-on change list.
- Block: blocked by an upstream prerequisite, e.g. it requires a higher Node version than the project declares. Point out what the prerequisite action is, and state that the candidate is not selectable until the prerequisite is met.

Exclude is not Block: Block means the package is fine but a prerequisite is not met; Exclude means the package itself should not be in the dependencies. Confusing the two may lead users to think they only need to upgrade Node to use it.

## Decision rules

- Every evaluated package must have its weekly downloads queried, and the real value must be written into the evidence.
- Existing dependencies and newly introduced packages use different download strategies: the former are not hard-excluded for low downloads; the latter are subject to the hard threshold.
- Do not change only one member of a linked cluster.
- Pre-release versions do not enter the recommendation column unless the user explicitly requests them.
- If downloads cannot be obtained, record it under unverified items and state how to obtain it; do not replace it with an impression-based number.

## Output requirements

### Single package evaluation

```text
## Verdict
<pkg> <current constraint> → recommend <version> (Allow / Conflict / Block / Exclude)

## Evidence
- <command> → <the part of the actual output that supports the verdict>
- Downloads: <weekly download count> (if below the threshold, state the verdict and alternative direction)

## Knock-on effects
- Packages that need to be adjusted together, catalog entries, rebuild steps, or prerequisites; write "none" if there are none

## Commands to run if adopted
<for the user to execute only; this skill does not execute them>

## Unverified items
- Which judgments come from reasoning rather than command output
```

### Multi-package evaluation

Use a comparison table with "Current / latest / candidate / weekly downloads / verdict" to carry the conclusions, and expand the reasons package by package below the table. List weekly downloads as a separate column so that verdicts stopped by the package-level gate are obvious at a glance.

## Key constraints

- Output recommendations only; do not edit `package.json`, workspace or catalog config, lockfiles, or any other manifest.
- Command results are the only source of truth; memory, impressions, or experience from other projects cannot replace queries.
- Download values come only from the official npm downloads API or this skill's `scripts/downloads.js`. If unavailable, mark as unverified; do not estimate from impression.
- The default download threshold is 10,000 weekly downloads; it can be adjusted with `--min` and the reason must be explained.
- Before output, self-check each item: whether every version in the recommendation can be traced to command output; whether every package's weekly downloads were queried and real values written into the evidence; whether the thresholds for existing dependencies and newly introduced packages were mixed up; whether excluded packages were given alternative directions; whether peer compatibility was inferred only from major versions; whether runtime constraints, process or environment boundaries, and native-module ABI were checked; whether linked clusters were handled completely; whether any pre-release version slipped into recommendations; whether cross-major upgrades specify the affected configuration or APIs; whether Block was misreported as Conflict or Allow.

## Bundled script

`scripts/downloads.js` batch-queries npm package download counts and gives verdicts by threshold. It reads only public npm APIs and writes no files.

```bash
node <skill-dir>/scripts/downloads.js vue vitest @vue/server-renderer
node <skill-dir>/scripts/downloads.js --min 50000 --json <pkg>...
```

If the query fails, do not replace it with an impression-based number: record the download count under unverified items and state how to obtain it.
