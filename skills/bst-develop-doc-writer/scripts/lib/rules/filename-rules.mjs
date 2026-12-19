/**
 * 功能说明：检查文档文件名是否使用半角字符、是否存在大写字母与下划线。
 * 阅读顺序：FilenameCharsetRule、FilenameCaseRule、FilenameSeparatorRule。
 */

import { BaseRule } from '../base-rule.mjs';

const allowed_upper_stems = new Set(['README', 'LICENSE', 'SKILL']);

export class FilenameCharsetRule extends BaseRule {
  constructor() {
    super('filename/charset', 'error');
  }

  check(context) {
    const invalid_match = context.fileName.match(/[^A-Za-z0-9._-]/);
    if (!invalid_match) {
      return [];
    }
    return [this._issue(context, 0, `文件名只能使用半角字母、数字、点与连字符：「${invalid_match[0]}」`)];
  }
}

export class FilenameCaseRule extends BaseRule {
  constructor() {
    super('filename/case', 'warn');
  }

  check(context) {
    const stem = this._getStem(context.fileName);
    if (allowed_upper_stems.has(stem)) {
      return [];
    }
    if (!/[A-Z]/.test(stem)) {
      return [];
    }
    return [this._issue(context, 0, `文件名建议只使用小写字母：「${context.fileName}」`)];
  }

  _getStem(file_name) {
    return file_name.replace(/\.[^.]+$/, '');
  }
}

export class FilenameSeparatorRule extends BaseRule {
  constructor() {
    super('filename/separator', 'warn');
  }

  check(context) {
    const stem = context.fileName.replace(/\.[^.]+$/, '');
    if (!stem.includes('_')) {
      return [];
    }
    return [this._issue(context, 0, `多个单词建议使用连字符分隔，不使用下划线：「${context.fileName}」`)];
  }
}
