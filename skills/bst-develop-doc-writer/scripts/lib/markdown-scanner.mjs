/**
 * 功能说明：把 Markdown 文本转换为可检查的行视图，屏蔽代码块、行内代码、链接地址、HTML 标签与 frontmatter。
 * 算法说明：逐行维护围栏代码块状态；普通行把非正文片段替换为等长掩码字符，检查规则先去除掩码再判断。
 * 阅读顺序：先读 scan，再读私有屏蔽方法与标题解析方法。
 */

export const mask_char = '\u0000';

export class MarkdownScanner {
  constructor(content) {
    this._lines = content.split(/\r?\n/);
  }

  scan() {
    const masked_lines = [];
    const in_code_flags = [];
    const headings = [];
    let in_fence = false;
    let fence_char = '';
    let fence_length = 0;
    let in_frontmatter = false;

    for (let i = 0; i < this._lines.length; i++) {
      const raw_line = this._lines[i];

      if (i === 0 && /^---\s*$/.test(raw_line)) {
        in_frontmatter = true;
        masked_lines.push('');
        in_code_flags.push(true);
        continue;
      }

      if (in_frontmatter) {
        masked_lines.push('');
        in_code_flags.push(true);
        if (/^---\s*$/.test(raw_line)) {
          in_frontmatter = false;
        }
        continue;
      }

      const fence_match = raw_line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
      if (fence_match) {
        const marker = fence_match[1];
        if (!in_fence) {
          in_fence = true;
          fence_char = marker[0];
          fence_length = marker.length;
          masked_lines.push('');
          in_code_flags.push(true);
          continue;
        }
        const is_closing_fence =
          marker[0] === fence_char && marker.length >= fence_length && fence_match[2].trim() === '';
        if (is_closing_fence) {
          in_fence = false;
          fence_char = '';
          fence_length = 0;
          masked_lines.push('');
          in_code_flags.push(true);
          continue;
        }
      }

      if (in_fence) {
        masked_lines.push('');
        in_code_flags.push(true);
        continue;
      }

      const masked_line = this._maskLine(raw_line);
      masked_lines.push(masked_line);
      in_code_flags.push(false);

      const heading = this._parseHeading(masked_line, i);
      if (heading) {
        headings.push(heading);
      }
    }

    return {
      filePath: '',
      fileName: '',
      lines: this._lines,
      maskedLines: masked_lines,
      inCode: in_code_flags,
      headings,
    };
  }

  _maskLine(line) {
    if (/^\s*\[[^\]]+\]:\s*\S+/.test(line)) {
      return '';
    }

    let masked = this._maskInlineCode(line);
    masked = this._maskImages(masked);
    masked = this._maskLinks(masked);
    masked = this._maskUrls(masked);
    masked = this._maskHtmlTags(masked);
    return masked;
  }

  _maskInlineCode(line) {
    return line.replace(/(`+)([^`]*?)\1/g, (match) => this._blank(match.length));
  }

  _maskImages(line) {
    return line.replace(/!\[[^\]]*\]\([^)]*\)/g, (match) => this._blank(match.length));
  }

  _maskLinks(line) {
    return line.replace(/\[([^\]]*)\]\(([^)]*)\)/g, (match, link_text) => {
      return link_text + this._blank(match.length - link_text.length);
    });
  }

  _maskUrls(line) {
    return line.replace(/https?:\/\/[^\s)]+/g, (match) => this._blank(match.length));
  }

  _maskHtmlTags(line) {
    return line.replace(/<[^>\n]+>/g, (match) => this._blank(match.length));
  }

  _blank(length) {
    return mask_char.repeat(length);
  }

  _parseHeading(line, line_index) {
    const match = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (!match) {
      return null;
    }
    const text = match[2].replaceAll(mask_char, '').trim();
    return {
      level: match[1].length,
      text,
      line: line_index,
    };
  }
}
