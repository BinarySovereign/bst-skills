/**
 * 功能说明：检查标题层级、孤立标题、父子标题重名、标题末尾标点与过深标题。
 * 阅读顺序：HeadingSkipRule、IsolatedHeadingRule、DuplicateHeadingRule、HeadingPunctuationRule、DeepHeadingRule。
 */

import { BaseRule } from '../base-rule.mjs';

export class HeadingSkipRule extends BaseRule {
  constructor() {
    super('structure/heading-skip', 'error');
  }

  check(context) {
    const issues = [];
    let previous_level = 0;
    for (const heading of context.headings) {
      if (heading.level - previous_level > 1) {
        const from_label = previous_level === 0 ? '文首' : `h${previous_level}`;
        issues.push(
          this._issue(
            context,
            heading.line,
            `标题层级跳级：${from_label} 直接跳到 h${heading.level}「${heading.text}」`,
          ),
        );
      }
      previous_level = heading.level;
    }
    return issues;
  }
}

export class IsolatedHeadingRule extends BaseRule {
  constructor() {
    super('structure/isolated-heading', 'warn');
  }

  check(context) {
    const headings = context.headings;
    const children_map = new Map();
    const stack = [];

    for (let i = 0; i < headings.length; i++) {
      const heading = headings[i];
      while (stack.length > 0 && headings[stack[stack.length - 1]].level >= heading.level) {
        stack.pop();
      }
      const parent_index = stack.length > 0 ? stack[stack.length - 1] : -1;
      if (!children_map.has(parent_index)) {
        children_map.set(parent_index, []);
      }
      children_map.get(parent_index).push(i);
      stack.push(i);
    }

    const issues = [];
    for (const [parent_index, child_indexes] of children_map) {
      if (parent_index === -1 || child_indexes.length !== 1) {
        continue;
      }
      const parent_heading = headings[parent_index];
      const child_heading = headings[child_indexes[0]];
      issues.push(
        this._issue(
          context,
          child_heading.line,
          `孤立标题：h${parent_heading.level}「${parent_heading.text}」下只有唯一子标题「${child_heading.text}」`,
        ),
      );
    }
    return issues;
  }
}

export class DuplicateHeadingRule extends BaseRule {
  constructor() {
    super('structure/duplicate-heading', 'warn');
  }

  check(context) {
    const issues = [];
    const stack = [];
    for (const heading of context.headings) {
      while (stack.length > 0 && stack[stack.length - 1].level >= heading.level) {
        stack.pop();
      }
      const parent_heading = stack[stack.length - 1];
      if (parent_heading && parent_heading.text === heading.text) {
        issues.push(this._issue(context, heading.line, `下级标题与上级标题重名：「${heading.text}」`));
      }
      stack.push(heading);
    }
    return issues;
  }
}

export class HeadingPunctuationRule extends BaseRule {
  constructor() {
    super('structure/heading-punctuation', 'error');
  }

  check(context) {
    const issues = [];
    for (const heading of context.headings) {
      if (/[。，、；：,.;:]$/.test(heading.text)) {
        issues.push(this._issue(context, heading.line, `标题末尾不应出现点号：「${heading.text}」`));
      }
    }
    return issues;
  }
}

export class DeepHeadingRule extends BaseRule {
  constructor() {
    super('structure/deep-heading', 'warn');
  }

  check(context) {
    const issues = [];
    for (const heading of context.headings) {
      if (heading.level >= 4) {
        issues.push(this._issue(context, heading.line, `使用了 h${heading.level} 标题，建议改用列表或拆分章节`));
      }
    }
    return issues;
  }
}
