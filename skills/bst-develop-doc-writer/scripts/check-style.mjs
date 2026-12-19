/**
 * 功能说明：文档规范检查脚本入口，收集文件、执行规则并输出文本或 JSON 报告。
 * 阅读顺序：先读 StyleCheckCli.run，再读参数解析与规则装配方法。
 * 用法：node check-style.mjs <文件或目录...> [--json]
 */

import { FileCollector } from './lib/file-collector.mjs';
import { RuleEngine } from './lib/rule-engine.mjs';
import { Reporter } from './lib/reporter.mjs';
import {
  HeadingSkipRule,
  IsolatedHeadingRule,
  DuplicateHeadingRule,
  HeadingPunctuationRule,
  DeepHeadingRule,
} from './lib/rules/structure-rules.mjs';
import {
  CjkLatinSpacingRule,
  CjkFullwidthPunctSpaceRule,
  FullwidthAlnumRule,
  LongSentenceRule,
  ExclamationRule,
  EllipsisFormatRule,
  EllipsisWithDengRule,
} from './lib/rules/text-rules.mjs';
import {
  ChineseHalfwidthPunctRule,
  ChineseHalfwidthParenRule,
  ChineseStraightQuoteRule,
} from './lib/rules/punctuation-rules.mjs';
import { ThousandSeparatorRule, NegativeMultipleRule, YearRangeHyphenRule } from './lib/rules/number-rules.mjs';
import { FilenameCharsetRule, FilenameCaseRule, FilenameSeparatorRule } from './lib/rules/filename-rules.mjs';

class StyleCheckCli {
  constructor(argv) {
    this._argv = argv;
    this._help = false;
  }

  run() {
    const options = this._parseArgs();
    if (this._help || options.targets.length === 0) {
      console.log('用法：node check-style.mjs <文件或目录...> [--json]');
      process.exitCode = this._help ? 0 : 2;
      return;
    }

    const files = new FileCollector().collect(options.targets);
    const engine = new RuleEngine(this._createRules());
    const issues = engine.runFiles(files);
    const reporter = new Reporter(files, issues);

    console.log(options.json ? reporter.renderJson() : reporter.renderText());
    process.exitCode = reporter.hasErrors() ? 1 : 0;
  }

  _parseArgs() {
    const targets = [];
    let json = false;
    for (const arg of this._argv) {
      if (arg === '--json') {
        json = true;
      } else if (arg === '--help' || arg === '-h') {
        this._help = true;
      } else {
        targets.push(arg);
      }
    }
    return { targets, json };
  }

  _createRules() {
    return [
      new HeadingSkipRule(),
      new IsolatedHeadingRule(),
      new DuplicateHeadingRule(),
      new HeadingPunctuationRule(),
      new DeepHeadingRule(),
      new CjkLatinSpacingRule(),
      new CjkFullwidthPunctSpaceRule(),
      new FullwidthAlnumRule(),
      new LongSentenceRule(),
      new ExclamationRule(),
      new EllipsisFormatRule(),
      new EllipsisWithDengRule(),
      new ChineseHalfwidthPunctRule(),
      new ChineseHalfwidthParenRule(),
      new ChineseStraightQuoteRule(),
      new ThousandSeparatorRule(),
      new NegativeMultipleRule(),
      new YearRangeHyphenRule(),
      new FilenameCharsetRule(),
      new FilenameCaseRule(),
      new FilenameSeparatorRule(),
    ];
  }
}

new StyleCheckCli(process.argv.slice(2)).run();
