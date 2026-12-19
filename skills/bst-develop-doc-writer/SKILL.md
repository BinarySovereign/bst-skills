---
name: bst-develop-doc-writer
description: Write and review Chinese technical documentation, README files, and architecture docs under the repository style guide. Use when the user asks for 技术架构文档, README, 中文技术文档, or 文档规范检查. Do not use for code-only tasks.
license: MIT
author: Felix Tang（BinarySovereign）
---

# BST 开发文档写作

按仓库 `docs/` 的规范编写技术架构文档、README 与通用中文技术文档，并用脚本检查机械类问题。

## 工作流

1. 识别文档类型：技术架构文档、README、通用中文文档或规范检查。
2. 读取对应资料：从 `references/doc-types.md` 取章节模板，按需查阅 `references/` 下的具体规范。
3. 采集事实：阅读仓库结构、入口文件、依赖声明、配置与运行结果，记录可引用的依据，禁止编造。
4. 列出大纲：先写一级到三级标题，检查层级是否连续、是否存在孤立标题。
5. 逐节写作：遵守字间距、标点、数值、段落与英文处理规则，每段只保留一个主题。
6. 运行脚本：执行下方命令，修复全部错误后复核剩余提示。
7. 语义自检：对照下方清单逐项检查，确认结构、语气与事实无误。
8. 交付文档：说明生成的文件、引用依据与仍需人工补充的内容。

## 检查脚本

```bash
node skills/bst-develop-doc-writer/scripts/check-style.mjs <文件或目录>
node skills/bst-develop-doc-writer/scripts/check-style.mjs <文件或目录> --json
```

脚本自动检查以下内容：标题层级、文件名、字间距、标点与数值写法。脚本不检查语义类规则。

## 规范索引

- 文档体系与文件名：`references/structure.md`
- 标题层级与原则：`references/title.md`
- 字间距、句子与写作风格：`references/text.md`
- 段落与引用：`references/paragraph.md`
- 标点符号：`references/marks.md`
- 数值写法：`references/number.md`
- 类型模板与清单：`references/doc-types.md`
- 参考链接：`references/reference.md`

## 语义自检清单

- 结构与读者：章节是否覆盖读者完成任务所需的信息，技术架构文档是否说明边界、流程与权衡。
- 事实准确：命令、路径、版本号与输出是否来自实际仓库或运行结果。
- 段落主题：每段是否只有一个主题，中心句是否位于段首，长度是否不超过七行。
- 句子表达：是否多用简单句与并列句，是否使用主动语态与肯定句。
- 词语选择：是否避免文言、生造词与过量形容词，代词指代是否明确。
- 英文处理：缩写首次出现是否给出中文标注，专有名词大小写是否正确。
- 引用规范：第三方内容与外部图片是否注明出处。
