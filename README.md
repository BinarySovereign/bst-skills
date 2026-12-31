<div align="center">

# BST Skills

**A shared skill library for the team**

[![Skills](https://img.shields.io/badge/skills-16-4FC08D)](#skills)
[![Agent Skills](https://img.shields.io/badge/agent%20skills-SKILL.md-3178C6)](./skills)
[![License](https://img.shields.io/badge/license-MIT-4CAF50)](#license)

**English** · [简体中文](./README-ZH.md)

</div>

## Install

Run the following command in the project root to install all skills:

```bash
npx skills add BinarySovereign/bst-skills
```

To install a specific skill, append `--skill` with a skill name from the table below:

```bash
npx skills add BinarySovereign/bst-skills --skill bst-unit-test
```

## Skills

| Skill | Purpose | When to use |
| --- | --- | --- |
| [bst-develop-doc-writer](./skills/bst-develop-doc-writer/SKILL.md) | Write and check Chinese technical docs and README files under the repository style guide | Writing architecture docs or README files, or checking document conventions |
| [bst-commit-message](./skills/bst-commit-message/SKILL.md) | Generate bilingual commit messages with a Chinese block, an English block, and a signature line | Asking for a commit message or change summary, or checking commit format |
| [bst-dependency-selection](./skills/bst-dependency-selection/SKILL.md) | Evaluate dependency versions using real version metadata and weekly npm downloads as evidence | Choosing or upgrading dependencies, comparing versions, or assessing upgrade impact |
| [bst-unit-test](./skills/bst-unit-test/SKILL.md) | Write, extend, and verify unit tests following the project test configuration | Adding tests for a module, adding regression tests after a fix, or running unit tests |
| [bst-snapshot-test](./skills/bst-snapshot-test/SKILL.md) | Create, update, and troubleshoot CSR, SSR, and data snapshot tests | Adding snapshot tests, configuring snapshot infrastructure, reviewing snapshot changes, or fixing failing snapshots |
| [ardot-showcase-autolayout](./skills/ardot-showcase-autolayout/SKILL.md) | Auto-arrange existing Ardot artboards into a deliverable showcase area with titles, grouping, and a share link | Organizing multiple artboards into a review board, flow demo, or state comparison in Ardot |
| [business-translation](./skills/business-translation/SKILL.md) | Translate Ardot design copy with a project glossary to keep product terms consistent | Translating design drafts, i18n, or localizing product terms |
| [code-review](./skills/code-review/SKILL.md) | Code review checklists, PR review patterns, feedback techniques, and review automation | Reviewing code or a PR, writing review feedback, or setting up review automation |
| [find-skills](./skills/find-skills/SKILL.md) | Discover and install agent skills from the open skills ecosystem | Looking for an existing skill or extending agent capabilities |
| [frontend-design](./skills/frontend-design/SKILL.md) | Guidance for distinctive visual design: aesthetic direction, typography, and non-templated choices | Building new UI or reshaping an existing interface |
| [grid-generator](./skills/grid-generator/SKILL.md) | Generate an ultra-thin 0.1px pixel grid layer for the selected Ardot frame | Drawing grids, adding guides, or checking pixel alignment in Ardot |
| [guo-taste-design-2](./skills/guo-taste-design-2/SKILL.md) | Two-step web/UI design flow: pick a style from a 72-site design library, then polish it with anti-slop rules | Designing landing pages, brand sites, portfolios, or UI demos, or imitating a reference style |
| [layout-adaptation](./skills/layout-adaptation/SKILL.md) | Adapt Ardot design layouts and text so content changes do not overflow, truncate, or collapse | Fixing responsive layout, text overflow, or i18n adaptation in design drafts |
| [mcp-builder](./skills/mcp-builder/SKILL.md) | Guide for building high-quality MCP servers in Python or TypeScript | Building or improving an MCP server that connects LLMs to external APIs |
| [skill-creator](./skills/skill-creator/SKILL.md) | Create, edit, optimize, and evaluate skills with tests and benchmarks | Creating a new skill, improving an existing skill, or tuning its trigger description |
| [webapp-testing](./skills/webapp-testing/SKILL.md) | Test local web apps with Playwright: verify frontend behavior, capture screenshots, and read browser logs | Verifying or debugging a local web app, or capturing browser screenshots |

## License

This project is released under the MIT license. Every skill directory marks `license: MIT` at the top of its `SKILL.md`.
