/**
 * 功能说明：检查中文语境下的半角标点、半角括号与直引号。
 * 阅读顺序：ChineseHalfwidthPunctRule、ChineseHalfwidthParenRule、ChineseStraightQuoteRule。
 */

import { BaseRule } from '../base-rule.mjs';
import { mask_char } from '../markdown-scanner.mjs';

export class ChineseHalfwidthPunctRule extends BaseRule {
  constructor() {
    super('punctuation/halfwidth-punct', 'error');
  }

  check(context) {
    const issues = [];
    const pattern = /[\u4e00-\u9fff][,.;:!?]/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i];
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `中文语境应使用全角标点：「${match[0]}」`));
      }
    }
    return issues;
  }
}

export class ChineseHalfwidthParenRule extends BaseRule {
  constructor() {
    super('punctuation/halfwidth-paren', 'warn');
  }

  check(context) {
    const issues = [];
    const pattern = /\([^)\n]*[\u4e00-\u9fff][^)\n]*\)/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i];
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `中文语境建议使用全角圆括号：「${match[0].replaceAll(mask_char, '')}」`));
      }
    }
    return issues;
  }
}

export class ChineseStraightQuoteRule extends BaseRule {
  constructor() {
    super('punctuation/straight-quote', 'warn');
  }

  check(context) {
    const issues = [];
    const pattern = /"[^"\n]*[\u4e00-\u9fff][^"\n]*"/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i];
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `中文引号应使用全角双引号：「${match[0].replaceAll(mask_char, '')}」`));
      }
    }
    return issues;
  }
}
