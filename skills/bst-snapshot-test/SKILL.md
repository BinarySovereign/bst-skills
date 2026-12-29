---
name: bst-snapshot-test
description: Create, update, review, and troubleshoot snapshot tests for components, SSR output, HTML, VNodes, and serialized data. Use when the user asks to add snapshot tests, configure CSR or SSR snapshot infrastructure, review snapshot changes, update snapshot files, or fix failing or unstable snapshots. Do not use for Playwright visual screenshots or pure assertion-based unit tests without snapshots.
license: MIT
author: Felix Tang（BinarySovereign）
---

# Snapshot Test

## Source of truth

Read the repository's test documentation, the actual test configuration, setup files, and package scripts before writing or changing snapshots. Repository conventions take precedence; this skill provides defaults when the repository does not specify them. Do not introduce a second snapshot configuration or conflict with existing projects.

Identify these pieces first:

- Test runner and snapshot options, such as `snapshotFormat`, `resolveSnapshotPath`, custom serializers, and include patterns.
- Test environments, especially jsdom or happy-dom for CSR and node for SSR.
- Existing snapshot helpers, normalizers, fixture builders, and naming conventions.
- The root script for updating snapshots and the CI script that only compares snapshots.

## Workflow

1. Classify the snapshot target: rendered CSR DOM, SSR markup or string output, VNode tree, or plain serialized data. Snapshot the smallest stable output that proves the rendering contract.
2. Choose the test location and file name from repository conventions. When a repository separates environment projects, use the matching suffix or directory, for example `*.csr.test.tsx` and `*.ssr.test.tsx`.
3. Make the input deterministic: provide fixed props and state, freeze time and randomness when needed, mock network and platform boundaries, and wait for async rendering to settle.
4. Render through the framework or repository helper instead of hand-building snapshots. Serialize to a string or plain object before calling `toMatchSnapshot()`; never snapshot DOM nodes, class instances, timers, or objects containing volatile references.
5. Normalize only genuinely irrelevant differences such as line endings, trailing whitespace, and framework-generated wrapper comments. Use or extend the shared normalizer; do not hide meaningful attribute, class, text, or structure changes.
6. Keep snapshots focused. Split large views into smaller component or state snapshots, and prefer explicit assertions for critical behavior, values, and event results. A snapshot should detect structural regressions, not replace behavior assertions.
7. Run the targeted test first, then run the repository's full test script. Inspect the snapshot diff before accepting it, and report the commands, result, and every snapshot file changed.

## Environment guidance

### CSR components

- Mount with the project's testing library, such as `@vue/test-utils` or Testing Library.
- Flush updates with `await nextTick()` or `await flushPromises()`; do not use fixed timeouts.
- Snapshot the normalized HTML string or an explicit `data-testid` fragment rather than the whole application shell.
- Avoid capturing animation state, focus timing, generated ids, or locale-dependent formatting unless the test fixes them.

### SSR and non-DOM rendering

- Run SSR tests in a node environment without `window` and `document`. If shared setup touches browser globals, guard or split the setup for node.
- Render with the framework server API, such as `@vue/server-renderer` or `react-dom/server`, and snapshot the resulting markup or canonical string.
- When a custom renderer has no DOM, serialize the VNode or view structure through its public conversion method. Keep the serializer independent from browser layout.

### Data and state output

- Snapshot normalized plain data with stable key order and no undefined values leaking from runtime state.
- Keep large fixture data in shared helper files instead of duplicating it inside every test.
- Redact secrets, absolute machine paths, timestamps, and random identifiers before snapshotting.

### Electron and mixed environments

- Mock Electron APIs at the module boundary; never start the real Electron runtime for a snapshot test.
- Keep CSR snapshots in the browser test project and SSR snapshots in the node project; do not rely on a file-level environment override when the runner projects already separate them.

## Snapshot files and updates

- Keep external `.snap` files in the runner's default `__snapshots__/` directory beside the test unless the repository configures another path.
- Commit snapshot files together with the test change; do not hand-edit generated `.snap` files.
- Use the repository's explicit update command, for example `vitest run -u` or `jest -u`, only after reviewing the diff and confirming the new structure is intentional.
- CI and normal test commands must compare snapshots without silently accepting changes. New or outdated snapshots belong in the review conversation with a short reason for each structural change.
- Avoid inline snapshots when the repository keeps snapshots in external files. When inline snapshots are the local convention, keep them small and readable.
- Remove obsolete snapshots only when their tests are removed or renamed; do not leave stale snapshot files behind.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Snapshot missing | Confirm the test matches the project include pattern, then run the update command after review |
| SSR test fails on `window` or `document` | Confirm the node project is selected and shared setup guards browser APIs |
| Snapshot changes on every run | Freeze time, randomness, ids, animation state, and async ordering; normalize only volatile output |
| HTML diff contains framework noise | Apply the shared normalizer and snapshot a smaller fragment |
| Snapshot passes while behavior is wrong | Add explicit assertions for the behavior, values, and events the snapshot cannot prove |

## Verification

- Run the targeted snapshot test and confirm the output matches the intended structure.
- Run the repository's full test command and confirm no unrelated snapshot changes.
- Report whether snapshots were created, updated, unchanged, or removed, and list the affected `.snap` files.
