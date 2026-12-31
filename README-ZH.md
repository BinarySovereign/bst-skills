<div align="center">

# BST Skills

**团队共享的技能库**

[![Skills](https://img.shields.io/badge/skills-16-4FC08D)](#技能一览)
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
| [ardot-showcase-autolayout](./skills/ardot-showcase-autolayout/SKILL.md) | 把多个已有画板自动编排成可交付的衍生展示区，输出分享链接 | 在 Ardot 里整理评审看板、流程演示或多状态对照 |
| [business-translation](./skills/business-translation/SKILL.md) | 按专有名词知识库翻译 Ardot 设计稿，保持产品术语一致 | 设计稿翻译、国际化、本地化或中译英 |
| [code-review](./skills/code-review/SKILL.md) | 代码审查清单、PR 审查模式、反馈技巧与审查自动化 | 审查代码或 PR、写评审意见、搭建审查自动化 |
| [find-skills](./skills/find-skills/SKILL.md) | 在开放技能生态中发现并安装 Agent 技能 | 想找现成技能或扩展 Agent 能力 |
| [frontend-design](./skills/frontend-design/SKILL.md) | 指导做有辨识度的视觉设计：审美方向、字体与不套模板的选择 | 新建 UI 或重塑现有界面 |
| [grid-generator](./skills/grid-generator/SKILL.md) | 为选中的 Ardot Frame 生成 0.1px 极细像素网格图层 | 画网格、加参考线或检查像素对齐 |
| [guo-taste-design-2](./skills/guo-taste-design-2/SKILL.md) | 两段式网页/UI 设计：先从 72 个站点风格库选风格，再用 anti-slop 原则打磨 | 做落地页、品牌站、作品集、UI Demo，或仿写参考风格 |
| [layout-adaptation](./skills/layout-adaptation/SKILL.md) | 适配 Ardot 设计稿的自动布局与文本，避免溢出、截断、塌陷 | 修复响应式布局、文本溢出或国际化适配 |
| [mcp-builder](./skills/mcp-builder/SKILL.md) | 指导用 Python 或 TypeScript 构建高质量 MCP 服务器 | 开发或改进连接外部 API 的 MCP 服务器 |
| [skill-creator](./skills/skill-creator/SKILL.md) | 创建、修改、优化技能，并用评测与基准衡量效果 | 新建技能、优化现有技能或提升触发准确度 |
| [webapp-testing](./skills/webapp-testing/SKILL.md) | 用 Playwright 测试本地 Web 应用：验证功能、截图、查看浏览器日志 | 验证或调试本地 Web 应用、抓取浏览器截图 |

## 许可证

本项目基于 MIT 许可证发布。
