#!/usr/bin/env node
/**
 * 功能：查询 npm 包的周/月下载量，按周下载量门槛给出「排除 / 灰区 / 放行」判定，并支持表格或 JSON 输出。
 * 算法：并发查询每个包的 last-week 与 last-month 下载量；用月下载量折算周均值判断趋势；以 --min 为硬门槛，低于门槛排除，低于门槛 10 倍为灰区，否则放行；结果按判定与下载量排序。
 * 阅读顺序：构造函数 → Run → _ParseArgs → _FetchCount → _TrendOf / _VerdictOf → _RenderTable → _Main。
 */
class DownloadsCli {
  constructor() {
    this._endpoint = 'https://api.npmjs.org/downloads/point';
    this._default_min = 10_000;
    this._weeks_per_month = 30.44 / 7;
    this._timeout_ms = 15_000;
  }

  Run() {
    return this._Main().catch((error) => {
      this._Fail(`查询失败：${error.message}。将「下载量」记入「未验证项」，不要用印象数字替代。`);
    });
  }

  _PrintHelp() {
    process.stdout.write(
      [
        '查询 npm 包下载量并按门槛判定',
        '',
        '用法：node downloads.js [--min <n>] [--json] <pkg> [<pkg> ...]',
        '',
        '  --min <n>   周下载量硬门槛，默认 10000。低于它 → 排除；',
        '              低于它的 10 倍 → 灰区；否则 → 放行。',
        '  --json      以 JSON 输出。',
        '',
        '示例：',
        '  node downloads.js vue vitest @vue/server-renderer',
        '  node downloads.js --min 50000 --json eslint',
        '',
      ].join('\n'),
    );
  }

  _Fail(message) {
    process.stderr.write(`downloads.js: ${message}\n`);
    process.exit(1);
  }

  _ParseArgs(argv) {
    const package_list = [];
    let min = this._default_min;
    let as_json = false;

    for (let index = 0; index < argv.length; index += 1) {
      const arg = argv[index];

      if (arg === '-h' || arg === '--help') {
        this._PrintHelp();
        process.exit(0);
      }

      if (arg === '--json') {
        as_json = true;
        continue;
      }

      if (arg === '--min' || arg.startsWith('--min=')) {
        const raw = arg === '--min' ? argv[++index] : arg.slice('--min='.length);
        const parsed_value = Number(raw);
        if (raw === undefined || raw === '' || !Number.isFinite(parsed_value) || parsed_value < 0) {
          this._Fail(`--min 需要一个非负数字，收到：${raw === undefined ? '(缺失)' : raw}`);
        }
        min = parsed_value;
        continue;
      }

      if (arg.startsWith('-')) {
        this._Fail(`未知参数：${arg}（用 --help 查看用法）`);
      }

      package_list.push(arg);
    }

    if (package_list.length === 0) {
      this._Fail('至少需要一个包名。用法：node downloads.js [--min <n>] <pkg> [<pkg> ...]');
    }

    return { package_list, min, as_json };
  }

  async _FetchCount(window_name, name) {
    const url = `${this._endpoint}/last-${window_name}/${name}`;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(this._timeout_ms) });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const body = await response.json();
        return typeof body?.downloads === 'number' ? body.downloads : null;
      } catch (error) {
        if (attempt === 1) throw new Error(`${window_name} 窗口查询失败：${error.message}`);
      }
    }

    return null;
  }

  _TrendOf(week, month) {
    if (week === null || month === null) return '—';
    const monthly_average_per_week = month / this._weeks_per_month;
    if (monthly_average_per_week === 0) return '—';
    const ratio = week / monthly_average_per_week;
    if (ratio < 0.6) return '下滑';
    if (ratio > 1.4) return '上升';
    return '平稳';
  }

  _VerdictOf(week, min) {
    if (week === null) return '未找到';
    if (week < min) return '排除';
    if (week < min * 10) return '灰区';
    return '放行';
  }

  _FormatNumber(value) {
    return value === null ? '—' : value.toLocaleString('en-US');
  }

  _PadEndVisible(text, width) {
    const visible_length = [...text].length;
    return text + ' '.repeat(Math.max(0, width - visible_length));
  }

  _RenderTable(rows, min) {
    const headers = ['包名', '周下载量', '月下载量', '趋势', '判定'];
    const cells = rows.map((row) => [
      row.name,
      this._FormatNumber(row.week),
      this._FormatNumber(row.month),
      row.trend,
      row.verdict,
    ]);

    const widths = headers.map((header, column) =>
      Math.max(...[header, ...cells.map((row) => row[column])].map((text) => [...text].length)),
    );

    const lines = [];
    lines.push(
      `门槛：周下载量 < ${min.toLocaleString('en-US')} 判「排除」，< ${(min * 10).toLocaleString('en-US')} 判「灰区」`,
    );
    lines.push('');
    lines.push(headers.map((header, column) => this._PadEndVisible(header, widths[column])).join('  '));
    lines.push(widths.map((width) => '-'.repeat(width)).join('  '));
    for (const row of cells) {
      lines.push(row.map((text, column) => this._PadEndVisible(text, widths[column])).join('  '));
    }

    return lines.join('\n');
  }

  async _Main() {
    const { package_list, min, as_json } = this._ParseArgs(process.argv.slice(2));
    const unique_list = [...new Set(package_list)];

    const results = await Promise.all(
      unique_list.map(async (name) => {
        const [week, month] = await Promise.all([this._FetchCount('week', name), this._FetchCount('month', name)]);
        return {
          name,
          week,
          month,
          trend: this._TrendOf(week, month),
          verdict: this._VerdictOf(week, min),
        };
      }),
    );

    const order = { 未找到: 0, 排除: 1, 灰区: 2, 放行: 3 };
    results.sort((a, b) => {
      const by_verdict = (order[a.verdict] ?? 9) - (order[b.verdict] ?? 9);
      if (by_verdict !== 0) return by_verdict;
      return (a.week ?? -1) - (b.week ?? -1);
    });

    if (as_json) {
      process.stdout.write(`${JSON.stringify({ min, packages: results }, null, 2)}\n`);
      return;
    }

    process.stdout.write(`${this._RenderTable(results, min)}\n`);

    const excluded = results.filter((row) => row.verdict === '排除' || row.verdict === '未找到');
    if (excluded.length > 0) {
      process.stdout.write(
        `\n注意：${excluded.map((row) => row.name).join('、')} 未过包级门槛，不应进入版本对比。\n` +
          '若用户目标确实只能由它实现，改为给出 2–3 个量级更高的替代候选。\n',
      );
    }
  }
}

new DownloadsCli().Run();
