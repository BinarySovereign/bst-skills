/**
 * 功能说明：加载规则集合并对每个 Markdown 文件执行扫描与检查。
 * 阅读顺序：先读 runFiles，再读单文件处理方法。
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { MarkdownScanner } from './markdown-scanner.mjs';

export class RuleEngine {
  constructor(rules) {
    this._rules = rules;
  }

  runFiles(files) {
    const issues = [];
    for (const file_path of files) {
      issues.push(...this._runFile(file_path));
    }
    return issues;
  }

  _runFile(file_path) {
    const content = readFileSync(file_path, 'utf8');
    const context = new MarkdownScanner(content).scan();
    context.filePath = file_path;
    context.fileName = path.basename(file_path);

    const issues = [];
    for (const rule of this._rules) {
      issues.push(...rule.check(context));
    }
    return issues;
  }
}
