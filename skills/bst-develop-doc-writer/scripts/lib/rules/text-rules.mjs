/**
 * 功能说明：检查中英文间距、全角字符、长句、感叹号与省略号等文本类规则。
 * 阅读顺序：CjkLatinSpacingRule、CjkFullwidthPunctSpaceRule、FullwidthAlnumRule、LongSentenceRule、ExclamationRule、EllipsisFormatRule、EllipsisWithDengRule。
 */

import { BaseRule } from '../base-rule.mjs';
import { mask_char } from '../markdown-scanner.mjs';

const cjk_pattern = /[\u4e00-\u9fff]/;

export class CjkLatinSpacingRule extends BaseRule {
  constructor() {
    super('text/cjk-latin-spacing', 'warn');
  }

  check(context) {
    const issues = [];
    const pattern = /[\u4e00-\u9fff][A-Za-z]|[A-Za-z][\u4e00-\u9fff]/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i];
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `中英文之间缺少半角空格：「${match[0]}」`));
      }
    }
    return issues;
  }
}

export class CjkFullwidthPunctSpaceRule extends BaseRule {
  constructor() {
    super('text/fullwidth-punct-space', 'error');
  }

  check(context) {
    const issues = [];
    const pattern = /[\u4e00-\u9fffA-Za-z0-9][ \t]+[。，、；：！？）】》”’]/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i];
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `全角标点前不应保留空格：「${match[0].replaceAll(mask_char, '')}」`));
      }
    }
    return issues;
  }
}

export class FullwidthAlnumRule extends BaseRule {
  constructor() {
    super('text/fullwidth-alnum', 'error');
  }

  check(context) {
    const issues = [];
    const pattern = /[Ａ-Ｚａ-ｚ０-９]/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i].replaceAll(mask_char, '');
      const match = line.match(pattern);
      if (match) {
        issues.push(this._issue(context, i, `使用了全角字母或数字「${match[0]}」，请改为半角字符`));
      }
    }
    return issues;
  }
}

export class LongSentenceRule extends BaseRule {
  constructor() {
    super('text/long-sentence', 'error');
  }

  check(context) {
    const issues = [];
    const heading_lines = new Set(context.headings.map((heading) => heading.line));

    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i] || heading_lines.has(i)) {
        continue;
      }
      const text = this._prepareLine(context.maskedLines[i]);
      if (!text) {
        continue;
      }

      const long_clause = this._findLongClause(text);
      if (long_clause) {
        issues.push(this._issue(context, i, `长句：分句超过 40 字（${long_clause.length} 字），请拆分`));
        continue;
      }

      const long_sentence = this._findLongSentence(text);
      if (long_sentence) {
        issues.push(this._issue(context, i, `长句：逗号长句超过 100 字（${long_sentence.length} 字），请拆分`, 'warn'));
      }
    }
    return issues;
  }

  _prepareLine(line) {
    let text = line.replaceAll(mask_char, '').trim();
    if (!text) {
      return '';
    }
    if (/^\|/.test(text)) {
      return '';
    }
    if (/^([-*_]\s*){3,}$/.test(text)) {
      return '';
    }
    text = text.replace(/^(?:>\s*)+/, '');
    text = text.replace(/^(?:[-*+]|\d+[.)])\s+/, '');
    return text.trim();
  }

  _findLongClause(text) {
    for (const clause of text.split(/[，,。；;！!？?：]/)) {
      if (!this._isChineseDominant(clause)) {
        continue;
      }
      const length = this._visibleLength(clause);
      if (length > 40) {
        return { length };
      }
    }
    return null;
  }

  _findLongSentence(text) {
    for (const sentence of text.split(/[。；;！!？?]/)) {
      if (!this._isChineseDominant(sentence)) {
        continue;
      }
      const length = this._visibleLength(sentence);
      if (length > 100) {
        return { length };
      }
    }
    return null;
  }

  _isChineseDominant(text) {
    const cjk_count = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const latin_count = (text.match(/[A-Za-z]/g) || []).length;
    return cjk_count > 0 && latin_count <= cjk_count;
  }

  _visibleLength(text) {
    return text.replace(/[\s*`]/g, '').length;
  }
}

export class ExclamationRule extends BaseRule {
  constructor() {
    super('text/exclamation', 'warn');
  }

  check(context) {
    const issues = [];
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i].replaceAll(mask_char, '');
      if (/[!！]{2,}/.test(line)) {
        issues.push(this._issue(context, i, '不得多个感叹号连用', 'error'));
        continue;
      }
      if (/[!！]/.test(line) && cjk_pattern.test(line)) {
        issues.push(this._issue(context, i, '中文文档宜使用平静语气，尽量避免感叹号'));
      }
    }
    return issues;
  }
}

export class EllipsisFormatRule extends BaseRule {
  constructor() {
    super('text/ellipsis-format', 'error');
  }

  check(context) {
    const issues = [];
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i].replaceAll(mask_char, '');
      if (!cjk_pattern.test(line)) {
        continue;
      }
      if (/。。。|\.\.\./.test(line)) {
        issues.push(this._issue(context, i, '中文省略号应使用 ⋯⋯，不要使用 。。。 或 ...'));
        continue;
      }
      if (/…/.test(line)) {
        issues.push(this._issue(context, i, '省略号建议使用 ⋯⋯', 'warn'));
      }
    }
    return issues;
  }
}

export class EllipsisWithDengRule extends BaseRule {
  constructor() {
    super('text/ellipsis-with-deng', 'warn');
  }

  check(context) {
    const issues = [];
    const pattern = /(?:⋯⋯|…+|\.{3,}|。{3,})\s*等/;
    for (let i = 0; i < context.maskedLines.length; i++) {
      if (context.inCode[i]) {
        continue;
      }
      const line = context.maskedLines[i].replaceAll(mask_char, '');
      if (pattern.test(line)) {
        issues.push(this._issue(context, i, '省略号不应与“等”连用'));
      }
    }
    return issues;
  }
}
