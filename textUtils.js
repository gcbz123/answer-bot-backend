'use strict';

/**
 * 全角 → 半角，合并空白，去除首尾引号。
 */
function cleanText(text) {
  if (!text) return text;

  const result = [];
  for (const char of text) {
    const code = char.charCodeAt(0);
    if (code === 0x3000) {
      result.push(' ');
    } else if (code >= 0xFF01 && code <= 0xFF5E) {
      result.push(String.fromCharCode(code - 0xFEE0));
    } else {
      result.push(char);
    }
  }

  let cleaned = result.join('').trim();
  cleaned = cleaned.replace(/\s+/g, ' ');
  cleaned = cleaned.replace(/^[""\\'\"']+|[""\\'\"']+$/g, '');
  return cleaned;
}

/**
 * 提取用于倒排索引的 key 集合：全文 + 连续中文词片段。
 */
function extractIndexKeys(text) {
  const cleaned = cleanText(text || '');
  if (!cleaned) return [];
  const keySet = new Set([cleaned]);
  const words = cleaned.match(/[\u4e00-\u9fa5]{2,}/g) || [];
  for (const word of words) keySet.add(word);
  return Array.from(keySet);
}

module.exports = { cleanText, extractIndexKeys };
