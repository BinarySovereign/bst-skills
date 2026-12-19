/**
 * 功能说明：汇总检查问题，输出文本或 JSON 格式报告，并提供错误判断。
 * 阅读顺序：先读 renderText 与 renderJson，再读统计与排序方法。
 */

export class Reporter {
  constructor(files, issues) {
    this._files = files;
    this._issues = [...issues].sort((left, right) => {
      if (left.file !== right.file) {
        return left.file.localeCompare(right.file);
      }
      return left.line - right.line;
    });
  }

  hasErrors() {
    return this._issues.some((issue) => issue.severity === 'error');
  }

  renderText() {
    const lines = [];
    let current_file = null;

    for (const issue of this._issues) {
      if (issue.file !== current_file) {
        lines.push(issue.file);
        current_file = issue.file;
      }
      const level_label = issue.severity === 'error' ? '错误' : '提示';
      lines.push(`  第 ${issue.line} 行 ${level_label} [${issue.ruleId}] ${issue.message}`);
    }

    if (lines.length > 0) {
      lines.push('');
    }
    lines.push(this._summaryText());
    return lines.join('\n');
  }

  renderJson() {
    return JSON.stringify(
      {
        summary: this._summary(),
        issues: this._issues,
      },
      null,
      2,
    );
  }

  _summary() {
    const errors = this._issues.filter((issue) => issue.severity === 'error').length;
    const warnings = this._issues.length - errors;
    return {
      files: this._files.length,
      errors,
      warnings,
    };
  }

  _summaryText() {
    const summary = this._summary();
    if (this._issues.length === 0) {
      return `检查完成：共 ${summary.files} 个文件，未发现问题。`;
    }
    return `检查完成：共 ${summary.files} 个文件，${summary.errors} 个错误，${summary.warnings} 个提示。`;
  }
}
