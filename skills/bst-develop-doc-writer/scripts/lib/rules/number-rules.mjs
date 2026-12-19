/**
 * 功能说明：检查千分号、降低或减少倍数的错误表述，以及年份范围的连接号。
 * 阅读顺序：ThousandSeparatorRule、NegativeMultipleRule、YearRangeHyphenRule。
 */

import { BaseRule } from '../base-rule.mjs';
import { mask_char } from '../markdown-scanner.mjs';

export class ThousandSeparatorRule extends BaseRule {
  constructor() {
    super('number/thousand-separator', 'warn');
  }

  check(context) {
    const issues = [];
    const pattern = /(?<![\w.,/-])(\d{5,})(?![\w.,/-])/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i].replaceAll(mask_char, '');
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `五位及以上数值建议使用千分号：「${match[1]}」`));
      }
    }
    return issues;
  }
}

export class NegativeMultipleRule extends BaseRule {
  constructor() {
    super('number/negative-multiple', 'error');
  }

  check(context) {
    const issues = [];
    const pattern = /(?:降低|减少|下降|缩小)\s*(?:\d+(?:\.\d+)?|[零一二三四五六七八九十百千万]+)\s*倍/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i].replaceAll(mask_char, '');
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `不能用“${match[0]}”的表述，请改用百分比`));
      }
    }
    return issues;
  }
}

export class YearRangeHyphenRule extends BaseRule {
  constructor() {
    super('number/year-range-hyphen', 'warn');
  }

  check(context) {
    const issues = [];
    const pattern = /\d{4}\s*-\s*\d{4}\s*年/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i].replaceAll(mask_char, '');
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `数值范围建议使用～或—连接：「${match[0]}」`));
      }
    }
    return issues;
  }
}
