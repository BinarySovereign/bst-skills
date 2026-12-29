<div align="center">

# BST Skills

**A shared skill library for the team**

[![Skills](https://img.shields.io/badge/skills-5-4FC08D)](#skills)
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

## License

This project is released under the MIT license. Every skill directory marks `license: MIT` at the top of its `SKILL.md`.
