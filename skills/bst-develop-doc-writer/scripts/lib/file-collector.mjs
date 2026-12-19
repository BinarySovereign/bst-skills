/**
 * 功能说明：收集待检查的 Markdown 文件，支持文件、目录与多路径输入。
 * 算法说明：目录递归遍历，跳过隐藏目录与常见产物目录；结果去重后按路径排序。
 * 阅读顺序：先读 collect，再读目录遍历与过滤方法。
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const IGNORED_DIRS = new Set(['node_modules', '.git', '.trae', 'dist', 'build', 'coverage', '_temp']);

export class FileCollector {
  constructor(extensions = ['.md']) {
    this._extensions = extensions;
  }

  collect(targets) {
    const found = new Set();
    for (const target of targets) {
      const absolute_path = path.resolve(target);
      if (!existsSync(absolute_path)) {
        continue;
      }
      const stat = statSync(absolute_path);
      if (stat.isDirectory()) {
        this._walk(absolute_path, found);
      } else if (stat.isFile() && this._isTargetFile(absolute_path)) {
        found.add(this._toDisplayPath(absolute_path));
      }
    }
    return [...found].sort();
  }

  _walk(dir_path, found) {
    for (const entry of readdirSync(dir_path, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name) || entry.name.startsWith('.')) {
          continue;
        }
        this._walk(path.join(dir_path, entry.name), found);
        continue;
      }
      if (entry.isFile()) {
        const file_path = path.join(dir_path, entry.name);
        if (this._isTargetFile(file_path)) {
          found.add(this._toDisplayPath(file_path));
        }
      }
    }
  }

  _isTargetFile(file_path) {
    const lower_name = file_path.toLowerCase();
    return this._extensions.some((extension) => lower_name.endsWith(extension));
  }

  _toDisplayPath(file_path) {
    return path.relative(process.cwd(), file_path) || path.basename(file_path);
  }
}
