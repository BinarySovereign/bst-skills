---
name: bst-unit-test
description: Write, extend, or review unit tests and verify them with the project's test runner. Use when the user asks for tests for a new component or module, regression tests after a bug fix, to run unit tests, or to inspect coverage. Do not use for end-to-end or integration-only testing.
license: MIT
author: Felix Tang（BinarySovereign）
---

# Unit Test

## Source of truth

Read the repository's test documentation (for example `test/README.md` or `docs/testing.md`) and inspect the actual test configuration (`vitest.config.*`, `jest.config.*`, the test scripts in `package.json`) and setup files before starting. Repository conventions take precedence; this skill provides defaults when the repository does not specify them. Do not define rules that conflict with the repository.

Identify the test runner, the test environment (jsdom, happy-dom, node), the UI framework, and the include patterns in the test config so new tests are picked up automatically.

## Workflow

1. Read the target source, shared types, existing tests, and tests for neighboring modules. Do not infer behavior from file names.
2. List the public APIs, state changes, edge cases, and error paths that need coverage, and check what existing tests already cover.
3. Use the test location and naming conventions the repository already follows. When no convention exists, place tests beside the source under `__tests__/` and name them `<module>.test.ts` or `<component>.test.tsx` according to the config include patterns. If the repository prefixes test files (for example `_test_`), keep that prefix.
4. Modify only tests related to the task. When an existing file does not match the current structure, clean up only the cases added or changed by this task rather than migrating unrelated tests.
5. Run the targeted tests when finished. Run coverage only when the user asks for it.

## Environment-specific guidance

### Server, CLI, and tooling code

- Isolate filesystem, network, process, and clock boundaries; use temporary directories and clean them up afterwards.
- Prefer dependency injection or module-boundary mocks over global patching.
- Keep process exit codes and stdout/stderr assertions focused on observable behavior.

### Electron main and preload processes

- Mock Electron APIs at the module boundary with the runner's module mock (for example `vi.mock('electron')`); never touch the real `app`, `BrowserWindow`, `ipcMain`, or `ipcRenderer`.
- Use `vi.hoisted()` when a mocked value must be referenced inside a `vi.mock` factory.
- Keep filesystem, network, and process boundaries mocked; do not mock the handler or service under test.
- Tests run under the configured environment, not inside a real Electron runtime. Anything that needs Electron's Node bindings must be a stub.

### Browser and UI components

- Mount components with the project's testing library (for example `@vue/test-utils` for Vue or Testing Library for React); use `await nextTick()` or `flushPromises()` for asynchronous updates.
- When the project uses TSX or JSX, rely on the configured JSX transform; do not hand-write a JSX factory in tests.
- Register missing browser API stubs in the shared setup file. Do not duplicate mocks in individual test files.
- Prefer public component APIs and observable DOM output over internal component state.

### Shared code

- Cover utils and hooks as plain modules; use table-driven cases for input/output combinations.
- Fix the clock with the runner's fake timers (for example `vi.useFakeTimers()` and `vi.setSystemTime()`) before asserting on time-dependent behavior, and restore timers afterwards.
- A shared module used in more than one environment must be tested against the behavior all environments rely on, without environment-specific assumptions unless the module itself is environment-specific.

## Grouping

Use the component or module name for the top-level `describe`, and group children by capability. Common groups for components:

- `props`: how different props affect rendering and behavior.
- `events`: when events fire and their callback payloads.
- `slots`: default, named, and scoped slots.
- `instanceFunctions`: instance methods exposed through refs.
- `scenarios`: multi-API collaboration, full interaction flows, different modes, and edge cases.

Follow these constraints:

- Do not create empty groups.
- Do not place `it` or `test` directly under the root `describe`.
- Group `scenarios` by concrete capability and use descriptive names. Avoid `others`, `misc`, and `internal logic`.
- Non-component modules such as utils, hooks, and handlers do not need the five component groups; use descriptive capability groups instead.
- When adding a regression test for an issue, put `// Issue: <full issue URL>` immediately above the relevant `it`. Use the real URL; do not guess an issue number.

## Naming

- `describe`: the component, module, hook, or handler name, for example `describe('NoteEditor')` or `describe('useVisible')`.
- `it`: describe both the action and the result, for example `it('keeps the original width while loading')` or `it('returns the cached window position when the file exists')`.
- Avoid uninformative names such as `it('test1')` or `it('should work')`.
- Follow the repository's lint and naming rules, for example camelCase functions, snake_case variables and constants, leading `_` for private members, and classes where encapsulation helps.

## Writing tests

- Use the project's test runner, environment, and UI testing library; rely on configured global APIs or explicit imports, and use explicit `import type` when types are needed.
- Extract shared fixtures, mounting, and cleanup into helper files such as `__tests__/mount.tsx` or `__tests__/helpers.ts`. Helper files contain no test cases and no grouping structure.
- Mock only boundaries: external APIs, filesystem, network, time, randomness, and browser APIs. Do not mock the logic under test.
- Clean up between cases with `vi.restoreAllMocks()` / `vi.clearAllMocks()` or the runner's equivalent when a test mutates shared mocks.
- Prefer public APIs and observable behavior. Do not repeat identical assertions just to cover implementation details.
- Keep performance checks in dedicated benchmark cases so they do not slow down the normal unit suite.

## File boundaries

- Keep unit tests beside the source they cover, following the repository's existing layout. Do not pile them into a shared infrastructure directory reserved for setup files and type declarations.
- When one module contains multiple submodules, give each submodule its own test file instead of covering too many responsibilities in one file.
- A test for code in one environment or package must not live in another environment's directory.
- Migrate or restructure existing tests only when the task explicitly asks for it.

## Verification

Run the unit test script declared in the root `package.json` from the repository root. Read the `scripts` section first instead of assuming script names; typical invocations are `pnpm vitest run <pattern>`, `npx vitest run <pattern>`, or the project's own unit test script.

- Accept a file name or keyword filter for targeted runs when the script supports it.
- When no test files exist yet, the runner may exit with "No test files found"; this is expected during initial setup.
- Respect any coverage thresholds configured in the test config; do not bypass them with ignore comments.
- Report the exact commands run, whether they passed, and anything left unverified.
