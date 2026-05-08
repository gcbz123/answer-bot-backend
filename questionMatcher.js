'use strict';

const Fuse = require('fuse.js');
const config = require('./config');
const LRUCache = require('./cache');
const { cleanText } = require('./textUtils');
const { getQuestionBank, getIndexedCandidates } = require('./questionBank');

// ── 阈值管理 ──
let currentFuseThreshold = (function loadInitial() {
  const parsed = Number.parseFloat(config.fuseThresholdEnv || '');
  if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
  return config.fuseThresholdDefault;
})();

function getFuseThreshold() {
  return currentFuseThreshold;
}

function setFuseThreshold(value) {
  const parsed = Number.parseFloat(value);
  if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
    currentFuseThreshold = parsed;
    // 阈值变了，需要重建 Fuse 实例
    fuseInstance = null;
    fuseDataVersion = -1;
    return parsed;
  }
  return null;
}

// ── 答案缓存 ──
const answerCache = new LRUCache(config.cacheMaxSize);

function clearAnswerCache() {
  answerCache.clear();
}

// ── Fuse 实例缓存（修复原 BUG：用版本号而非引用比较） ──
let fuseInstance = null;
let fuseDataVersion = -1;
let dataVersion = 0; // 每次题库变更时递增

/**
 * 通知匹配引擎题库已变更，需要重建 Fuse 索引。
 * 由 questionBank.saveQuestionBank 调用。
 */
function invalidateFuse() {
  dataVersion++;
  answerCache.clear();
}

function ensureFuseInstance() {
  if (fuseInstance && fuseDataVersion === dataVersion) {
    return fuseInstance;
  }

  const bank = getQuestionBank();
  const searchData = bank.map(item => ({
    ...item,
    normalized_question: cleanText(item.question || ''),
  }));

  fuseInstance = new Fuse(searchData, {
    keys: ['normalized_question'],
    includeScore: true,
    threshold: currentFuseThreshold,
    ignoreLocation: true,
    minMatchCharLength: 2,
  });
  fuseDataVersion = dataVersion;
  return fuseInstance;
}

// ── 核心匹配 ──
function findAnswerWithOption(questionText, questionBank) {
  if (!questionText) return null;

  const cleaned = cleanText(questionText);
  if (!cleaned || !Array.isArray(questionBank) || questionBank.length === 0) {
    return null;
  }

  const cached = answerCache.get(cleaned);
  if (cached) return cached;

  // 先用倒排索引缩小候选集
  const candidates = getIndexedCandidates(cleaned);
  let fuse;

  if (candidates.length > 0 && candidates.length < questionBank.length) {
    // 候选集较小时，临时构建小 Fuse（不缓存）
    const searchData = candidates.map(item => ({
      ...item,
      normalized_question: cleanText(item.question || ''),
    }));
    fuse = new Fuse(searchData, {
      keys: ['normalized_question'],
      includeScore: true,
      threshold: currentFuseThreshold,
      ignoreLocation: true,
      minMatchCharLength: 2,
    });
  } else {
    // 全量搜索，使用缓存实例
    fuse = ensureFuseInstance();
  }

  const matches = fuse.search(cleaned);
  if (matches.length > 0 && matches[0].item) {
    const matched = matches[0].item;
    if (matched.answer) {
      answerCache.set(cleaned, matched);
    }
    return matched;
  }

  return null;
}

// ── 答案字母解析 ──
function parseAnswerLetters(answerStr, options) {
  const results = [];
  const optionMap = {
    a: cleanText(options.a || ''),
    b: cleanText(options.b || ''),
    c: cleanText(options.c || ''),
    d: cleanText(options.d || ''),
  };

  if (!answerStr) return results;

  function findOptionByText(answerText) {
    const cleanedAnswerText = cleanText(answerText || '');
    if (!cleanedAnswerText) return null;

    for (const letter of ['a', 'b', 'c', 'd']) {
      const optionText = optionMap[letter];
      if (!optionText) continue;
      if (
        optionText === cleanedAnswerText ||
        optionText.includes(cleanedAnswerText) ||
        cleanedAnswerText.includes(optionText)
      ) {
        return letter;
      }
    }
    return null;
  }

  function pushOption(letter) {
    const content = options[letter];
    if (content) {
      results.push({
        letter: letter.toUpperCase(),
        option: 'option_' + letter,
        content,
      });
    }
  }

  // 多选：A.内容;B.内容;C.内容
  if (answerStr.includes(';')) {
    const parts = answerStr.split(';');
    for (const part of parts) {
      const match = part.match(/^([A-D])/i);
      if (match) {
        const letter = match[1].toLowerCase();
        const textMatch = part.match(/^[A-D][.\s]+(.+)/i);
        const mappedLetter = textMatch ? (findOptionByText(textMatch[1]) || letter) : letter;
        pushOption(mappedLetter);
      }
    }
  }
  // 多选：纯字母 "ABC"
  else if (/^[A-D]+$/.test(answerStr)) {
    for (const char of answerStr.toUpperCase()) {
      if ('ABCD'.includes(char)) {
        pushOption(char.toLowerCase());
      }
    }
  }
  // 单选：A.内容 或 A
  else {
    const match = answerStr.match(/^([A-D])/i);
    if (match) {
      const letter = match[1].toLowerCase();
      const textMatch = answerStr.match(/^[A-D][.\s]+(.+)/i);
      const mappedLetter = textMatch ? (findOptionByText(textMatch[1]) || letter) : letter;
      pushOption(mappedLetter);
    }
    // 判断题
    else if (answerStr === '对' || answerStr === '正确') {
      if (options.a === '对') pushOption('a');
    } else if (answerStr === '错' || answerStr === '错误') {
      if (options.b === '错') pushOption('b');
    }
  }

  return results;
}

module.exports = {
  getFuseThreshold,
  setFuseThreshold,
  findAnswerWithOption,
  parseAnswerLetters,
  invalidateFuse,
  clearAnswerCache,
  answerCache,
};
