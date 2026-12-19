---
name: bst-commit-message
description: Generate bilingual commit messages with a Chinese block, an English block, and a signature line. Use when the user asks for a commit message, a change summary, or commit message review. Do not use for changelog files.
license: MIT
author: Felix Tang（BinarySovereign）
---

# Commit Message

## Source of truth

This skill is the single source of truth for commit messages in the current repository:

- Do not create `docs/commit-msg/` files and do not run a validation script.
- Generate plain text that can be passed to `git commit -F` or `git commit -m`.
- If the repository is not initialized as a Git repository yet, generate the text and ask the user to confirm before committing.

Commit messages serve maintainers and reviewers. Record what changed, why it changed, and what it affects. Do not paste a commit message into a changelog.

## Workflow

1. Use `git status` and `git diff`, or the user's description, to confirm the scope of the change.
2. Check whether one `type` covers the whole change. If describing it takes two types, suggest splitting the commit.
3. Pick a `type` and write the Chinese title: one sentence, verb-object phrasing, 30 characters or fewer, no trailing punctuation.
4. Write the Chinese body item by item, covering what changed, why, and the impact. Call out breaking changes in a separate item with migration notes.
5. Translate the Chinese block into the English block item by item. Keep the same `type`, item count, and order.
6. Add the `---` separator and the signature line, then output plain text.

## Structure

```text
<type>: <Chinese title>

- Chinese item one
- Chinese item two

---

<type>: <English title>

- first English item
- second English item

Copyright (c) <year> <author>. All rights reserved.
```

- The Chinese block comes first and the English block second, separated by a standalone `---` line with a blank line on each side.
- Inside each block, leave one blank line between the title and the body, and no blank lines between items.
- The signature line appears once at the very end. Use the current year and the author identity of the repository: read the `author` field from the root `package.json` first, and fall back to `git config user.name` and `git config user.email` when it is missing. Keep the `Name (Handle)` form when the source provides one, for example `Jane Doe (janedoe)`.

## Commit types

Only the following lowercase values are allowed. Separate `type` from the title with a half-width colon and one space: `: `.

| type | When to use |
| --- | --- |
| `feat` | New features, pages, components, or public capabilities |
| `fix` | Bug or behavior fixes |
| `docs` | Documentation, comments, README |
| `style` | Style and formatting changes without logic changes |
| `refactor` | Refactoring without new features or bug fixes |
| `perf` | Performance improvements |
| `test` | Test cases and test infrastructure |
| `build` | Build scripts, dependencies, artifact configuration |
| `ci` | CI configuration and pipelines |
| `chore` | Miscellaneous work outside source and tests |
| `revert` | Rolling back a previous commit |

A commit uses exactly one `type`, shared by both language blocks.

## Title and body

- Write the Chinese title in verb-object form, for example `feat: 新增笔记编辑器的自动保存`, and keep it under 30 characters.
- Translate the English title into natural, conversational English on one line rather than word by word.
- Avoid titles such as `更新代码`, `优化细节`, or `修复 bug`; they do not tell a reviewer what changed.
- Write at least one Chinese body item, preferably two to five, ordered by importance. Start each item with `- ` on its own line and do not end it with punctuation.
- Put one change in each item. Do not restate the title. Internal implementation details are allowed when you explain their impact on users or maintainers.
- Translate every Chinese body item into English, preserving count and order.
- Use backticks for package names and source paths, for example `vue-router`, `src/editor/auto-save.ts`, or `src/server/routes`.
- Put breaking changes in their own item, including the affected scope and the old and new usage.

## Example

The Chinese block below is the commit message content; the skill instructions themselves stay in English.

```text
feat: 新增笔记编辑器的自动保存

- 在编辑器增加自动保存触发与状态提示
- 持久化失败时保留草稿并返回统一错误
- 补充自动保存的单元测试

---

feat: add auto-save to the note editor

- trigger auto-save and show status in the editor
- keep the draft and return a unified error when persistence fails
- add unit tests for auto-save

Copyright (c) 2026 Jane Doe (janedoe). All rights reserved.
```

## Forbidden

- No emoji and no Markdown heading levels.
- No Chinese colon `：`; do not end titles with a period.
- Do not mix multiple `type` values in one commit.
- Do not mention `TODO`, `WIP`, future plans, or unrelated changes.
- Do not emit only a Chinese block, only an English block, or blocks with mismatched item counts.
- Do not invent test results. If verification was not run, say so explicitly.

## Pre-commit checklist

1. The `type` is in the allowed table, both blocks agree, and the separator is `: `.
2. The Chinese title explains the change in one sentence and has no trailing punctuation.
3. The English block mirrors the Chinese block item by item, with the same order and count.
4. Every breaking change has its own item and migration guidance.
5. The signature year and author are correct, with no placeholders left.
6. The output is plain text with no extra preamble or explanation.
