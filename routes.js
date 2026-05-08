'use strict';

const express = require('express');
const iconv = require('iconv-lite');
const config = require('./config');
const logger = require('./logger');
const { rateLimitMiddleware } = require('./middleware');
const { extractQuestions } = require('./htmlParser');
const {
  getQuestionBank,
  saveQuestionBank,
  saveExtractedQuestions,
  getExtractedQuestions,
  loadQuestionBankFromDisk,
  isQuestionExists,
  detectQuestionType,
  createQuestion,
} = require('./questionBank');
const {
  getFuseThreshold,
  setFuseThreshold,
  findAnswerWithOption,
  parseAnswerLetters,
  invalidateFuse,
  answerCache,
} = require('./questionMatcher');

const router = express.Router();

// ── 健康检查（生产环境隐藏内存详情） ──
router.get('/health', (_req, res) => {
  const info = {
    status: 'ok',
    uptime: process.uptime(),
    questionCount: getQuestionBank().length,
    cacheSize: answerCache.size,
    timestamp: new Date().toISOString(),
  };
  if (!config.isProduction) {
    info.memory = process.memoryUsage();
  }
  res.json(info);
});

// 限流应用到下方所有路由
router.use(rateLimitMiddleware);

// ── 解析 HTML 并匹配答案 ──
router.post('/parse-and-get-answer', async (req, res) => {
  try {
    let htmlContent = req.body?.htmlContent || req.body;

    // Buffer → string
    if (Buffer.isBuffer(htmlContent)) {
      htmlContent = htmlContent.toString('utf-8');
    }

    // 尝试解析 JSON 包装
    if (typeof htmlContent === 'string' && htmlContent.trim().startsWith('{')) {
      try {
        const obj = JSON.parse(htmlContent);
        htmlContent = obj.htmlContent || obj;
      } catch (_) {
        // 不是 JSON，保持原样
      }
    }

    // 类型校验
    if (!htmlContent || typeof htmlContent !== 'string') {
      return res.status(400).json({ error: '缺少或无效的 htmlContent 参数' });
    }

    // 长度校验（防 DoS）
    if (htmlContent.length > config.htmlMaxLength) {
      return res.status(413).json({
        error: `HTML 内容超过最大限制 (${Math.round(config.htmlMaxLength / 1024)}KB)`,
      });
    }

    // 确保题库已加载
    const questionBank = getQuestionBank();
    if (questionBank.length === 0) {
      await loadQuestionBankFromDisk();
    }
    const bank = getQuestionBank();

    // 提取题目
    const questionTexts = extractQuestions(htmlContent);
    if (!questionTexts) {
      return res.status(400).json({ error: '无法从HTML中提取题目' });
    }

    // 保存提取的题干
    const savedCount = await saveExtractedQuestions(questionTexts);
    logger.debug('提取:', questionTexts.length, '保存:', savedCount);

    // 匹配答案（questionTexts 一定是数组，extractQuestions 返回 array | null）
    const result = {};
    for (let i = 0; i < questionTexts.length; i++) {
      const q = questionTexts[i];
      const options = {
        a: q.option_a || '',
        b: q.option_b || '',
        c: q.option_c || '',
        d: q.option_d || '',
      };

      const matched = findAnswerWithOption(q.question, bank);
      let answer = '';

      if (matched) {
        const answers = parseAnswerLetters(matched.answer, options);
        answer = answers.map(a => a.letter).join(',');
      } else {
        logger.debug('未匹配题号:', i + 1, '题干:', q.question.substring(0, 80));
      }

      result[i + 1] = answer;
    }

    return res.json(result);
  } catch (err) {
    logger.error('解析并匹配答案失败:', err.message);
    res.status(500).json({ error: '服务器处理失败' });
  }
});

// ── 获取题库 ──
router.get('/question-bank', (_req, res) => {
  res.json({ questions: getQuestionBank() });
});

// ── 匹配配置 ──
router.get('/matching-config', (_req, res) => {
  res.json({ threshold: getFuseThreshold() });
});

router.post('/matching-config', (req, res) => {
  const result = setFuseThreshold(req.body?.threshold);
  if (result === null) {
    return res.status(400).json({ error: 'threshold 必须是 0 到 1 的数字' });
  }
  logger.info(`匹配相似度已更新为: ${result.toFixed(2)}`);
  res.json({ success: true, threshold: result });
});

// ── 新增单条题目 ──
router.post('/question-bank', async (req, res) => {
  try {
    const { question, answer, question_type } = req.body;
    if (!question || !answer) {
      return res.status(400).json({ error: '缺少参数' });
    }
    const bank = [...getQuestionBank()];
    bank.push(createQuestion(question, answer, question_type || 'single'));
    await saveQuestionBank(bank);
    invalidateFuse();
    res.json({ success: true });
  } catch (err) {
    logger.error('新增题目失败:', err.message);
    res.status(500).json({ error: '保存题库失败' });
  }
});

// ── 批量导入题库（从转换结果文本） ──
router.post('/question-bank/import', async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || typeof content !== 'string') {
      return res.status(400).json({ error: '缺少内容' });
    }

    logger.info('========== 题库导入开始 ==========');

    const lines = content.split('\n').filter(line => line.trim());
    const bank = [...getQuestionBank()];
    let addedCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;

    for (const line of lines) {
      const idx = line.indexOf('正确答案：');
      if (idx <= 0) {
        errorCount++;
        continue;
      }

      const questionPart = line.substring(0, idx).trim();
      const questionMatch = questionPart.match(/^\d+\.\s*(.+)/);
      const question = questionMatch ? questionMatch[1] : questionPart;
      const answerPart = line.substring(idx + 5).trim();

      if (isQuestionExists(bank, question)) {
        duplicateCount++;
        logger.debug(`[跳过重复] ${question.substring(0, 50)}...`);
        continue;
      }

      const questionType = detectQuestionType(answerPart);
      bank.push(createQuestion(question, answerPart, questionType));
      addedCount++;
    }

    await saveQuestionBank(bank);
    invalidateFuse();
    logger.info(`========== 导入完成: 新增 ${addedCount}, 重复 ${duplicateCount}, 错误 ${errorCount}, 共 ${bank.length} ==========`);

    res.json({
      success: true,
      added: addedCount,
      duplicate: duplicateCount,
      error: errorCount,
      total: bank.length,
    });
  } catch (err) {
    logger.error('批量导入题库失败:', err.message);
    res.status(500).json({ error: '导入题库失败' });
  }
});

// ── 直接导入题库文件 ──
router.post('/question-bank/import-file', async (req, res) => {
  try {
    let content = '';

    if (req.body.fileContent) {
      content = req.body.fileContent;
    } else if (req.body.fileContentBase64) {
      const buffer = Buffer.from(req.body.fileContentBase64, 'base64');
      const isGbk = /[\x81-\xFE]/.test(buffer.toString('binary'));
      content = isGbk ? iconv.decode(buffer, 'gbk') : buffer.toString('utf-8');
    } else {
      return res.status(400).json({ error: '缺少文件内容' });
    }

    logger.info('========== 直接导入题库文件 ==========');

    const lines = content.split('\n').filter(line => line.trim());
    const bank = [...getQuestionBank()];
    let addedCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;
    let validLines = 0;

    for (const line of lines) {
      const idx = line.indexOf('正确答案：');
      if (idx <= 0) {
        errorCount++;
        continue;
      }

      validLines++;

      const questionPart = line.substring(0, idx).trim();
      const questionMatch = questionPart.match(/^\d+\.\s*(.+)/);
      const question = questionMatch ? questionMatch[1] : questionPart;
      const answerPart = line.substring(idx + 5).trim();

      if (isQuestionExists(bank, question)) {
        duplicateCount++;
        continue;
      }

      const questionType = detectQuestionType(answerPart);
      bank.push(createQuestion(question, answerPart, questionType));
      addedCount++;
    }

    await saveQuestionBank(bank);
    invalidateFuse();
    logger.info(`========== 直接导入完成: 新增 ${addedCount}, 重复 ${duplicateCount}, 错误 ${errorCount}, 有效行 ${validLines}, 共 ${bank.length} ==========`);

    res.json({
      success: true,
      added: addedCount,
      duplicate: duplicateCount,
      error: errorCount,
      validLines,
      total: bank.length,
    });
  } catch (err) {
    logger.error('直接导入题库文件失败:', err.message);
    res.status(500).json({ error: '导入失败: ' + err.message });
  }
});

// ── 获取提取的题干 ──
router.get('/extracted-questions', (_req, res) => {
  res.json({ questions: getExtractedQuestions() });
});

module.exports = router;
