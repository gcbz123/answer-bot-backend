'use strict';

const fs = require('fs');
const path = require('path');
const config = require('./config');
const logger = require('./logger');
const { cleanText, extractIndexKeys } = require('./textUtils');

// ── 内存数据 ──
let inMemoryQuestionBank = [];
let inMemoryExtractedQuestions = [];
const questionIndex = new Map();

// ── 写锁：防止并发写入导致数据丢失 ──
let writeLock = Promise.resolve();

function withWriteLock(fn) {
  const next = writeLock.then(fn, fn);
  writeLock = next.catch(() => {}); // 防止链式 rejection
  return next;
}

// ── 题型检测 ──
function detectQuestionType(answerPart) {
  if (!answerPart) return config.QUESTION_TYPES.SINGLE;

  if (/^(对|错|正确|错误)\.?/.test(answerPart)) {
    return config.QUESTION_TYPES.JUDGMENT;
  }
  if (/^[A-D].*;[A-D].*;/i.test(answerPart) || /^[A-D]+$/.test(answerPart)) {
    return config.QUESTION_TYPES.MULTIPLE;
  }
  if (!/^[A-D]\.\s*/.test(answerPart)) {
    return config.QUESTION_TYPES.SHORT;
  }
  return config.QUESTION_TYPES.SINGLE;
}

function createQuestion(question, answer, question_type) {
  return { question, answer, question_type };
}

// ── 倒排索引 ──
function buildQuestionIndex(bank) {
  questionIndex.clear();
  for (const item of bank) {
    const keys = extractIndexKeys(item.question || '');
    for (const key of keys) {
      if (!questionIndex.has(key)) {
        questionIndex.set(key, []);
      }
      questionIndex.get(key).push(item);
    }
  }
}

function getIndexedCandidates(cleanedQuestion) {
  const unique = new Set();
  const exact = questionIndex.get(cleanedQuestion) || [];
  for (const item of exact) unique.add(item);

  const words = cleanedQuestion.match(/[\u4e00-\u9fa5]{2,}/g) || [];
  for (const word of words) {
    const list = questionIndex.get(word) || [];
    for (const item of list) unique.add(item);
  }
  return Array.from(unique);
}

// ── 去重检查 ──
function isQuestionExists(bank, newQuestion) {
  const cleanedNew = cleanText(newQuestion);
  return bank.some(q => cleanText(q.question) === cleanedNew);
}

// ── 磁盘读写 ──
async function loadQuestionBankFromDisk() {
  try {
    const data = await fs.promises.readFile(config.questionBankFile, 'utf-8');
    try {
      const parsed = JSON.parse(data);
      inMemoryQuestionBank = Array.isArray(parsed) ? parsed : [];
    } catch (parseErr) {
      logger.error('题库文件JSON解析失败:', parseErr.message);
      inMemoryQuestionBank = [];
    }
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      logger.error('加载题库失败:', err.message);
    }
    inMemoryQuestionBank = [];
  }
  buildQuestionIndex(inMemoryQuestionBank);
  return inMemoryQuestionBank;
}

function getQuestionBank() {
  return inMemoryQuestionBank;
}

/**
 * 保存题库（带写锁）。
 * 返回的 Promise 在写入完成后 resolve。
 */
function saveQuestionBank(bank) {
  return withWriteLock(async () => {
    await fs.promises.writeFile(
      config.questionBankFile,
      JSON.stringify(bank, null, 2),
      'utf-8'
    );
    inMemoryQuestionBank = bank;
    buildQuestionIndex(inMemoryQuestionBank);
  });
}

// ── 提取的题干 ──
async function saveExtractedQuestions(questions) {
  const cleanedQuestions = questions.map((q, i) => ({
    id: i + 1,
    question: cleanText(q.question),
    option_a: cleanText(q.option_a || ''),
    option_b: cleanText(q.option_b || ''),
    option_c: cleanText(q.option_c || ''),
    option_d: cleanText(q.option_d || ''),
  }));

  await fs.promises.writeFile(
    config.extractedQuestionsFile,
    JSON.stringify(cleanedQuestions, null, 2),
    'utf-8'
  );
  inMemoryExtractedQuestions = cleanedQuestions;
  return cleanedQuestions.length;
}

async function loadExtractedQuestionsFromDisk() {
  try {
    const data = await fs.promises.readFile(config.extractedQuestionsFile, 'utf-8');
    try {
      const parsed = JSON.parse(data);
      inMemoryExtractedQuestions = Array.isArray(parsed) ? parsed : [];
    } catch (parseErr) {
      logger.error('提取题干文件JSON解析失败:', parseErr.message);
      inMemoryExtractedQuestions = [];
    }
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      logger.error('加载提取题干失败:', err.message);
    }
    inMemoryExtractedQuestions = [];
  }
  return inMemoryExtractedQuestions;
}

function getExtractedQuestions() {
  return inMemoryExtractedQuestions;
}

// ── 从 txt 导入 ──
async function importFromTxt(txtPath) {
  let content = '';
  try {
    content = await fs.promises.readFile(txtPath, 'utf-8');
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      logger.error(`文件不存在: ${txtPath}`);
      return [];
    }
    logger.error(`读取题库文件失败: ${txtPath}`, err.message);
    return [];
  }

  const lines = content.split('\n').filter(line => line.trim());
  const questions = [];

  for (const line of lines) {
    const idx = line.indexOf('正确答案：');
    if (idx <= 0) continue;

    let questionPart = line.substring(0, idx).trim();
    const questionMatch = questionPart.match(/^\d+\.\s*(.+)/);
    const question = questionMatch ? questionMatch[1] : questionPart;
    const answerPart = line.substring(idx + 5).trim();
    const questionType = detectQuestionType(answerPart);

    questions.push({ question, answer: answerPart, question_type: questionType });
  }
  return questions;
}

module.exports = {
  loadQuestionBankFromDisk,
  getQuestionBank,
  saveQuestionBank,
  saveExtractedQuestions,
  loadExtractedQuestionsFromDisk,
  getExtractedQuestions,
  isQuestionExists,
  detectQuestionType,
  createQuestion,
  getIndexedCandidates,
  importFromTxt,
};
