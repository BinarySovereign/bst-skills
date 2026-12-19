/**
 * 功能说明：定义文档检查规则的基类，统一规则编号、级别与问题结构。
 * 阅读顺序：先读本文件，再读 rules 目录下各具体规则。
 */

export class BaseRule {
  constructor(rule_id, severity) {
    this._rule_id = rule_id;
    this._severity = severity;
  }

  get ruleId() {
    return this._rule_id;
  }

  get severity() {
    return this._severity;
  }

  check(context) {
    return [];
  }

  _issue(context, line_index, message, severity = this._severity) {
    return {
      file: context.filePath,
      line: line_index + 1,
      ruleId: this._rule_id,
      severity,
      message,
    };
  }
}
