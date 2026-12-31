'use strict';

/**
 * 中文文本节点提取 + 知识库匹配 + 替换后核对
 *
 * 用法：
 *   const { extractAndMatch, findRemainingChinese, parseKnowledgeBase } = require('./extract-and-match');
 *
 *   // 1. 解析知识库
 *   const kbMap = parseKnowledgeBase(knowledgeBaseContent);
 *
 *   // 2. 提取中文 TEXT 节点并匹配翻译
 *   const result = extractAndMatch(nodes, kbMap);
 *   // result.matched   — 已匹配的节点 [{ nodeId, characters, matchType, translation }]
 *   // result.unmatched — 未匹配的节点 [{ nodeId, characters }]
 *   // result.summary   — { totalCount, matchedCount, unmatchedCount }
 *
 *   // 3. 替换后核对（检查残留中文）
 *   const remaining = findRemainingChinese(nodesAfterEdit);
 *   // remaining: [{ nodeId, characters }]
 */

// ============================================================
// 中文字符检测
// ============================================================

/**
 * 检测字符串中是否包含中文字符
 * 范围：CJK 统一汉字 \u4e00-\u9fff + 扩展A区 \u3400-\u4dbf + 兼容汉字 \uf900-\ufaff
 *
 * @param {string} str
 * @returns {boolean}
 */
function containsChinese(str) {
  if (!str || typeof str !== 'string') return false;
  // eslint-disable-next-line no-control-regex
  return /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/.test(str);
}

// ============================================================
// 知识库解析
// ============================================================

/**
 * 解析知识库 JSON 文件内容为 Map<中文, 英文>
 *
 * JSON 格式：
 *   { "中文": "English", "中文2": "English2", ... }
 *
 * @param {string} content — 知识库 JSON 文件全文
 * @returns {Map<string, string>} — 中文 → 英文 映射
 */
function parseKnowledgeBase(content) {
  const kbMap = new Map();
  if (!content) return kbMap;

  const obj = JSON.parse(content.trim());
  for (const key in obj) {
    if (obj.hasOwnProperty(key) && obj[key]) {
      kbMap.set(key, obj[key]);
    }
  }

  return kbMap;
}

// ============================================================
// 递归提取中文 TEXT 节点
// ============================================================

/**
 * 检查节点自身或任一祖先是否 visible: false
 * （batch_read 返回的节点树中，visible 属性在节点自身上）
 *
 * 注意：batch_read 返回的节点树是嵌套的，祖先的 visible 属性
 * 需要在递归过程中向下传递。本函数仅检查节点自身的 visible。
 * 祖先链检查在 extractChineseTextNodes 递归中通过 ancestorsVisible 参数实现。
 *
 * @param {Object} node
 * @returns {boolean} — 节点是否可见
 */
function isNodeVisible(node) {
  // visible 为 undefined 或 null 时视为可见（默认 true）
  if (node.visible === false) return false;
  return true;
}

/**
 * 递归遍历节点树，提取所有包含中文的 TEXT 节点
 *
 * 过滤规则：
 *   - 节点 visible: false → 跳过该节点及其所有子节点
 *   - 节点 type !== "TEXT" → 递归子节点
 *   - 节点 type === "TEXT" 但 characters 无中文 → 跳过
 *
 * @param {Object|Object[]} nodes — 单个节点或节点数组（batch_read 返回的 nodes）
 * @param {boolean} [ancestorsVisible=true] — 祖先是否可见（内部递归用）
 * @returns {Array<{nodeId: string, characters: string}>}
 */
function extractChineseTextNodes(nodes, ancestorsVisible) {
  if (ancestorsVisible === undefined) ancestorsVisible = true;
  const result = [];

  // 统一处理数组和单节点
  const nodeArr = Array.isArray(nodes) ? nodes : [nodes];

  for (const node of nodeArr) {
    if (!node) continue;

    // 祖先不可见 → 整棵子树跳过
    if (!ancestorsVisible) continue;

    // 当前节点不可见 → 跳过自身和子树
    if (!isNodeVisible(node)) continue;

    // TEXT 节点：检查是否含中文
    if (node.type === 'TEXT') {
      const chars = node.characters || '';
      if (containsChinese(chars)) {
        result.push({
          nodeId: node.id,
          characters: chars
        });
      }
      // TEXT 节点通常无子节点，不继续递归
      continue;
    }

    // 非 TEXT 节点：递归子节点
    if (node.children && Array.isArray(node.children) && node.children.length > 0) {
      const childResults = extractChineseTextNodes(node.children, true);
      result.push.apply(result, childResults);
    }
  }

  return result;
}

// ============================================================
// 知识库匹配（两级匹配策略）
// ============================================================

/**
 * 两级匹配策略
 *
 * 1. 精确匹配：中文文本 === 知识库词条
 * 2. 组合匹配：中文文本可拆分为多个连续的知识库词条，完全覆盖
 * 3. 无匹配：返回 null
 *
 * 注意：不采用「包含匹配」，因为用单个词条的翻译替换整个长文本会丢失语义。
 * 例如「触达客户线索」包含「客户」，但不应替换为 "Customer"。
 * 如果文本不能通过精确匹配或组合匹配被知识库完全覆盖，则交给 AI 自行翻译。
 *
 * @param {string} text — 待匹配的中文文本
 * @param {Map<string, string>} kbMap — 知识库映射
 * @returns {{matchType: string, translation: string} | null}
 *   matchType: "exact" | "combine" | "none"
 */
function matchTranslation(text, kbMap) {
  if (!text || !kbMap || kbMap.size === 0) {
    return { matchType: 'none', translation: null };
  }

  // 去除首尾空白
  const trimmed = text.trim();

  // --- 策略 1：精确匹配 ---
  if (kbMap.has(trimmed)) {
    return { matchType: 'exact', translation: kbMap.get(trimmed) };
  }

  // --- 策略 2：组合匹配 ---
  // 中文文本可拆分为多个连续的知识库词条，必须完全覆盖整个文本
  // 使用贪心匹配：从左到右，每次尝试最长的知识库词条
  const combined = tryCombineMatch(trimmed, kbMap);
  if (combined) {
    return { matchType: 'combine', translation: combined };
  }

  // --- 策略 3：无匹配 ---
  return { matchType: 'none', translation: null };
}

/**
 * 组合匹配：尝试将中文文本拆分为多个连续的知识库词条
 *
 * 贪心策略：从位置 0 开始，尝试最长可能的知识库词条匹配，
 * 匹配成功后移动到下一个位置继续，直到整个文本被匹配完。
 *
 * @param {string} text — 待匹配的中文文本
 * @param {Map<string, string>} kbMap — 知识库映射
 * @returns {string | null} — 组合翻译结果，或 null
 */
function tryCombineMatch(text, kbMap) {
  if (!text) return null;

  const translations = [];
  let pos = 0;
  const len = text.length;

  while (pos < len) {
    // 从最长到最短尝试匹配知识库词条
    let matched = false;

    // 按 key 长度降序排列，优先匹配长词条
    const sortedKeys = [];
    for (const key of kbMap.keys()) {
      if (key.length > 0 && pos + key.length <= len) {
        sortedKeys.push(key);
      }
    }
    sortedKeys.sort(function (a, b) { return b.length - a.length; });

    for (const key of sortedKeys) {
      const segment = text.slice(pos, pos + key.length);
      if (segment === key) {
        translations.push(kbMap.get(key));
        pos += key.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      // 无法匹配当前位置 → 组合匹配失败
      return null;
    }
  }

  return translations.length > 0 ? translations.join('') : null;
}

// ============================================================
// 统一入口：提取 + 匹配
// ============================================================

/**
 * 提取中文 TEXT 节点并匹配知识库翻译
 *
 * @param {Object|Object[]} nodes — batch_read 返回的节点树
 * @param {Map<string, string>} kbMap — 知识库映射
 * @returns {{
 *   matched: Array<{nodeId: string, characters: string, matchType: string, translation: string}>,
 *   unmatched: Array<{nodeId: string, characters: string}>,
 *   summary: {totalCount: number, matchedCount: number, unmatchedCount: number}
 * }}
 */
function extractAndMatch(nodes, kbMap) {
  const textNodes = extractChineseTextNodes(nodes);
  const matched = [];
  const unmatched = [];

  for (const item of textNodes) {
    const result = matchTranslation(item.characters, kbMap);
    if (result.translation) {
      matched.push({
        nodeId: item.nodeId,
        characters: item.characters,
        matchType: result.matchType,
        translation: result.translation
      });
    } else {
      unmatched.push({
        nodeId: item.nodeId,
        characters: item.characters
      });
    }
  }

  return {
    matched: matched,
    unmatched: unmatched,
    summary: {
      totalCount: textNodes.length,
      matchedCount: matched.length,
      unmatchedCount: unmatched.length
    }
  };
}

// ============================================================
// 替换后核对：检查残留中文
// ============================================================

/**
 * 在替换后的节点树中查找仍包含中文的 TEXT 节点
 *
 * 用法：batch_edit 替换完成后，再次调用 batch_read 获取最新节点树，
 * 传入本函数检查是否有遗漏的中文文本。
 *
 * @param {Object|Object[]} nodes — 替换后的节点树（batch_read 返回）
 * @returns {Array<{nodeId: string, characters: string}>} — 仍含中文的 TEXT 节点列表
 */
function findRemainingChinese(nodes) {
  return extractChineseTextNodes(nodes);
}

// ============================================================
// batch_edit 操作字符串生成
// ============================================================

/**
 * 生成 batch_edit 的 Update 操作字符串
 *
 * 将翻译结果列表转换为 batch_edit operations 格式的字符串，
 * 每 batchSize 个操作分一批，返回字符串数组（每个元素是一批 operations）。
 *
 * 用法：
 *   const allTranslations = [...result.matched, ...aiTranslated];
 *   const batches = generateBatchEditOps(allTranslations, 25);
 *   // batches[0] → 'U("103:6735", {content: "AI Agent Management"})\nU(...)...'
 *   // 直接作为 batch_edit 的 operations 参数传入
 *
 * @param {Array<{nodeId: string, translation: string}>} translations — 翻译结果列表
 * @param {number} [batchSize=25] — 每批最大操作数
 * @returns {string[]} — 每批 operations 字符串
 */
/**
 * 🚫 样式保护铁律：
 * - 生成的 U() 操作仅包含 content 字段，绝不包含任何样式属性
 * - 禁止在 U() 中添加 fontSize、fill、fontWeight、fontName、textAutoResize 等
 * - 文本溢出问题由布局适配 Skill 单独处理，不在翻译阶段解决
 */
function generateBatchEditOps(translations, batchSize) {
  if (!batchSize || batchSize < 1) batchSize = 25;
  if (!translations || translations.length === 0) return [];

  const batches = [];
  for (let i = 0; i < translations.length; i += batchSize) {
    const slice = translations.slice(i, i + batchSize);
    const lines = [];
    for (const item of slice) {
      // 转义翻译文本中的双引号和反斜杠
      const escaped = item.translation
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"');
      // 仅更新 content，不修改任何样式属性
      lines.push('U("' + item.nodeId + '", {content: "' + escaped + '"})');
    }
    batches.push(lines.join('\n'));
  }

  return batches;
}

// ============================================================
// 翻译总结统计
// ============================================================

/**
 * 生成翻译总结报告
 *
 * @param {Object} matchResult — extractAndMatch() 的返回值
 * @param {Array} aiTranslated — AI 自行翻译的节点列表 [{nodeId, translation}]
 * @param {Object} [options] — 额外信息
 * @param {string} [options.translationMode] — 翻译模式："original" | "copy"
 * @returns {{totalNodes: number, kbMatched: number, aiTranslated: number, matchRate: string, translationMode: string}}
 */
function generateSummary(matchResult, aiTranslated, options) {
  const opts = options || {};
  const totalNodes = (matchResult.summary ? matchResult.summary.totalCount : 0);
  const kbMatched = (matchResult.summary ? matchResult.summary.matchedCount : 0);
  const aiCount = (aiTranslated ? aiTranslated.length : 0);
  const totalTranslated = kbMatched + aiCount;
  const matchRate = totalNodes > 0
    ? Math.round((totalTranslated / totalNodes) * 100) + '%'
    : '0%';

  return {
    totalNodes: totalNodes,
    kbMatched: kbMatched,
    aiTranslated: aiCount,
    matchRate: matchRate,
    translationMode: opts.translationMode || 'original'
  };
}

// ============================================================
// 导出
// ============================================================

module.exports = {
  // 中文检测
  containsChinese,
  // 知识库解析
  parseKnowledgeBase,
  // 节点提取
  extractChineseTextNodes,
  isNodeVisible,
  // 匹配
  matchTranslation,
  tryCombineMatch,
  // 统一入口
  extractAndMatch,
  // 替换后核对
  findRemainingChinese,
  // batch_edit 操作生成
  generateBatchEditOps,
  // 翻译总结
  generateSummary
};

// ============================================================
// 命令行入口
// ============================================================

if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const args = process.argv.slice(2);

  // 公共：解析 --fileId / --nodeIds / --readDepth 参数
  function parseFetchArgs(startIdx) {
    var fileId = null;
    var nodeIds = null;
    var readDepth = 15;
    for (var i = startIdx; i < args.length; i++) {
      if (args[i] === '--fileId' && args[i + 1]) {
        fileId = args[i + 1]; i++;
      } else if (args[i] === '--nodeIds' && args[i + 1]) {
        nodeIds = args[i + 1].split(','); i++;
      } else if (args[i] === '--readDepth' && args[i + 1]) {
        readDepth = parseInt(args[i + 1], 10) || 15; i++;
      }
    }
    return { fileId: fileId, nodeIds: nodeIds, readDepth: readDepth };
  }

  // 公共：通过 ardot-client.js 获取节点数据
  async function fetchNodes(fileId, nodeIds, readDepth) {
    var ardotClient;
    try {
      ardotClient = require(path.join(__dirname, 'ardot-client.js'));
    } catch (e) {
      console.error('无法加载 ardot-client.js: ' + e.message);
      process.exit(1);
    }
    var probe = await ardotClient.probeService();
    if (!probe) {
      console.error('Ardot 服务不可达（50501 和 19501 均无响应）');
      process.exit(1);
    }
    return await ardotClient.fetchBatchRead(fileId, nodeIds, readDepth, true, probe);
  }

  // --- --extract 模式：获取节点 + 加载知识库（可选）+ 提取匹配 ---
  //
  // 用法1（提取+匹配）:
  //   node extract-and-match.js --extract --fileId <fileId> --nodeIds <id1,id2,...> \
  //     --kb <knowledgeBase.json> [--readDepth 15] [--output <result.json>]
  //
  // 用法2（仅提取中文节点，不匹配知识库）:
  //   node extract-and-match.js --extract --fileId <fileId> --nodeIds <id1,id2,...> \
  //     [--readDepth 15] [--output <result.json>]
  //
  // 输出: matched + unmatched 列表 + summary 统计
  //   无 --output 时输出到 stdout，有 --output 时写入文件
  if (args[0] === '--extract') {
    var fetchParams = parseFetchArgs(1);
    if (!fetchParams.fileId || !fetchParams.nodeIds) {
      console.error('用法: node extract-and-match.js --extract --fileId <fileId> --nodeIds <id1,id2,...> [--kb <knowledgeBase.json>] [--readDepth 15] [--output <result.json>]');
      process.exit(1);
    }

    // 解析 --kb 和 --output
    var kbPath = null;
    var outputPath = null;
    for (var i = 1; i < args.length; i++) {
      if (args[i] === '--kb' && args[i + 1]) { kbPath = args[i + 1]; i++; }
      else if (args[i] === '--output' && args[i + 1]) { outputPath = args[i + 1]; i++; }
    }

    (async function () {
      try {
        // 1. 加载知识库（可选）
        var kbMap = new Map();
        if (kbPath) {
          var kbContent = fs.readFileSync(kbPath, 'utf-8');
          kbMap = parseKnowledgeBase(kbContent);
        }

        // 2. 获取节点数据
        var nodes = await fetchNodes(fetchParams.fileId, fetchParams.nodeIds, fetchParams.readDepth);

        // 3. 提取 + 匹配
        var result = extractAndMatch(nodes, kbMap);

        // 4. 输出
        var output = JSON.stringify(result, null, 2);
        if (outputPath) {
          fs.writeFileSync(outputPath, output, 'utf-8');
          console.log('已输出到 ' + outputPath);
        } else {
          console.log(output);
        }
        console.error('总计: ' + result.summary.totalCount + ' | 已匹配: ' + result.summary.matchedCount + ' | 未匹配: ' + result.summary.unmatchedCount);
      } catch (e) {
        console.error('提取失败: ' + e.message);
        process.exit(1);
      }
    })();
  }

  // --- --check 模式：核对替换后节点是否还有残留中文 ---
  //
  // 用法1（脚本自动获取数据）:
  //   node extract-and-match.js --check --fileId <fileId> --nodeIds <id1,id2,...> [--readDepth 15]
  //
  // 用法2（读取本地 JSON 文件）:
  //   node extract-and-match.js --check <nodes.json>
  //
  // 输出: 残留中文节点列表，无残留则输出 "OK"
  if (args[0] === '--check') {
    var nodes = null;

    if (args[1] && !args[1].startsWith('--')) {
      // 用法2：读取本地 JSON 文件
      var nodesPath = args[1];
      try {
        var raw = fs.readFileSync(nodesPath, 'utf-8');
        var data = JSON.parse(raw);
        nodes = Array.isArray(data) ? data : (data.nodes || [data]);
      } catch (e) {
        console.error('读取节点文件失败: ' + e.message);
        process.exit(1);
      }
      runCheck(nodes);
    } else {
      // 用法1：脚本自动获取数据
      var p = parseFetchArgs(1);
      if (!p.fileId || !p.nodeIds) {
        console.error('用法1: node extract-and-match.js --check --fileId <fileId> --nodeIds <id1,id2,...> [--readDepth 15]');
        console.error('用法2: node extract-and-match.js --check <nodes.json>');
        process.exit(1);
      }
      (async function () {
        try {
          nodes = await fetchNodes(p.fileId, p.nodeIds, p.readDepth);
          runCheck(nodes);
        } catch (e) {
          console.error('获取节点数据失败: ' + e.message);
          process.exit(1);
        }
      })();
    }
  }

  function runCheck(nodes) {
    try {
      var remaining = findRemainingChinese(nodes);
      if (remaining.length === 0) {
        console.log('OK — 无残留中文文本');
      } else {
        console.log('发现 ' + remaining.length + ' 个残留中文节点:');
        for (var item of remaining) {
          console.log('  ' + item.nodeId + ': ' + item.characters);
        }
        process.exit(2);
      }
    } catch (e) {
      console.error('核对失败: ' + e.message);
      process.exit(1);
    }
  }

  // --- --apply 模式：合并 extract 结果 + AI 翻译文件，输出 batch_edit 操作 ---
  //
  // 用法:
  //   node extract-and-match.js --apply --extract <extract-result.json> --translate <ai-translate.json> [--batchSize 25]
  //
  // extract-result.json: --extract 的输出文件，包含 matched + unmatched
  // ai-translate.json:   AI 自行翻译的结果 [{nodeId, translation}, ...]
  // 输出: 每行一个 batch_edit operations 字符串，用分隔线隔开
  //
  if (args[0] === '--apply') {
    var extractPath = null;
    var translatePath = null;
    var batchSize = 25;
    for (var i = 1; i < args.length; i++) {
      if (args[i] === '--extract' && args[i + 1]) { extractPath = args[i + 1]; i++; }
      else if (args[i] === '--translate' && args[i + 1]) { translatePath = args[i + 1]; i++; }
      else if (args[i] === '--batchSize' && args[i + 1]) { batchSize = parseInt(args[i + 1], 10) || 25; i++; }
    }
    if (!extractPath || !translatePath) {
      console.error('用法: node extract-and-match.js --apply --extract <extract-result.json> --translate <ai-translate.json> [--batchSize 25]');
      process.exit(1);
    }

    try {
      var extractData = JSON.parse(fs.readFileSync(extractPath, 'utf-8'));
      var aiTranslated = JSON.parse(fs.readFileSync(translatePath, 'utf-8'));

      var allTranslations = [];
      if (extractData.matched) {
        for (var m = 0; m < extractData.matched.length; m++) {
          allTranslations.push({ nodeId: extractData.matched[m].nodeId, translation: extractData.matched[m].translation });
        }
      }
      if (aiTranslated) {
        for (var a = 0; a < aiTranslated.length; a++) {
          allTranslations.push({ nodeId: aiTranslated[a].nodeId, translation: aiTranslated[a].translation });
        }
      }

      var batches = generateBatchEditOps(allTranslations, batchSize);
      console.log('Total: ' + allTranslations.length + ' | Batches: ' + batches.length);
      for (var b = 0; b < batches.length; b++) {
        console.log('===BATCH_' + (b + 1) + '===');
        console.log(batches[b]);
      }
    } catch (e) {
      console.error('生成 batch_edit 操作失败: ' + e.message);
      process.exit(1);
    }
  }
}
