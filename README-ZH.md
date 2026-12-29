<div align="center">

# BST Skills

**团队共享的技能库**

[![Skills](https://img.shields.io/badge/skills-5-4FC08D)](#技能一览)
[![Agent Skills](https://img.shields.io/badge/agent%20skills-SKILL.md-3178C6)](./skills)
[![License](https://img.shields.io/badge/license-MIT-4CAF50)](#许可证)

[English](./README.md) · **简体中文**

</div>

## 安装

在项目根目录执行以下命令安装全部技能：

```bash
npx skills add BinarySovereign/bst-skills
```

只安装指定技能时，追加 `--skill` 与技能名，技能名见下方技能一览：

```bash
npx skills add BinarySovereign/bst-skills --skill bst-unit-test
```

## 技能一览

| 技能 | 用途 | 触发场景 |
| --- | --- | --- |
| [bst-develop-doc-writer](./skills/bst-develop-doc-writer/SKILL.md) | 按规范编写与检查中文技术文档、README | 编写技术文档、README，或检查文档规范 |
| [bst-commit-message](./skills/bst-commit-message/SKILL.md) | 生成中文块、英文块与签名行的双语提交信息 | 请求提交信息、变更摘要，或检查提交格式 |
| [bst-dependency-selection](./skills/bst-dependency-selection/SKILL.md) | 以真实版本元数据与周下载量为证据评估依赖版本 | 选择或升级依赖、比较版本、评估升级影响 |
| [bst-unit-test](./skills/bst-unit-test/SKILL.md) | 按项目测试配置编写、扩展与验证单元测试 | 为新模块补测试、修复后补回归测试、运行单元测试 |
| [bst-snapshot-test](./skills/bst-snapshot-test/SKILL.md) | 创建、更新与排查 CSR、SSR 与数据快照测试 | 新增快照测试、配置快照基建、评审快照变更或修复失败快照 |

## 许可证

本项目基于 MIT 许可证发布。
