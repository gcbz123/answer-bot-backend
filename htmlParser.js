'use strict';

const cheerio = require('cheerio');
const iconv = require('iconv-lite');
const logger = require('./logger');

// 检查是否为有效 UTF-8（无乱码）
function isValidUTF8(str) {
  // 乱码特征：连续出现无效的 UTF-8 序列或特殊控制字符
  // 有效 UTF-8 中文范围是 \u4E00-\u9FA5
  const invalidPatterns = [
    /\u0000[\u0001-\u0008\u000B\u000C\u000E-\u001F]/, // 空格附近的控制字符
    /[\u0080-\u009F]/, // C1 控制字符
    /[\uFFFE\uFFFF]/, // 非字符
  ];
  for (const pattern of invalidPatterns) {
    if (pattern.test(str)) return false;
  }
  // 检查是否包含大量乱码特征的字符
  const suspiciousChars = str.match(
    /[^\u4E00-\u9FA5\u3000-\u303F\uFF00-\uFFEFa-zA-Z0-9\s\r\n\t,。.，、！？!?;；:：""''（）【】《》\-\+_=()\[\]{}./\\|@#%^&*~`<>]/g
  );
  if (suspiciousChars && suspiciousChars.length > str.length * 0.1) {
    return false;
  }
  return true;
}

/**
 * 从 HTML 中提取题目和选项。
 * 针对使用 Ant Design 组件的 Vue 答题系统。
 */
function extractQuestions(htmlContent) {
  // 编码处理：优先尝试 UTF-8，如果失败再尝试 GBK
  if (Buffer.isBuffer(htmlContent)) {
    // 先尝试 UTF-8 解码
    try {
      const utf8Str = htmlContent.toString('utf-8');
      // 检查是否有效的 UTF-8（无乱码特征）
      if (isValidUTF8(utf8Str)) {
        htmlContent = utf8Str;
      } else {
        // UTF-8 失败，尝试 GBK
        htmlContent = iconv.decode(htmlContent, 'gbk');
      }
    } catch (_) {
      // UTF-8 失败，尝试 GBK
      try {
        htmlContent = iconv.decode(htmlContent, 'gbk');
      } catch (_2) {
        htmlContent = htmlContent.toString('utf-8');
      }
    }
  } else if (typeof htmlContent === 'string') {
    // 检测是否为乱码（GBK 被当作 UTF-8 或反之）
    const hasHighBytes = /[\x81-\xFE]/.test(htmlContent);
    if (hasHighBytes) {
      // 先按 UTF-8 处理，检测是否有效
      if (!isValidUTF8(htmlContent)) {
        // UTF-8 无效，尝试 GBK
        try {
          const buf = Buffer.from(htmlContent, 'latin1');
          htmlContent = iconv.decode(buf, 'gbk');
          logger.debug('GBK 编码转换成功');
        } catch (e) {
          logger.debug('GBK 编码转换失败:', e.message);
        }
      }
    }
  }

  const $ = cheerio.load(htmlContent, { decodeEntities: 'utf8' });
  const questions = [];

  $('.ti').each((_i, el) => {
    const $ti = $(el);

    // 提取题干
    let question = '';
    const pEls = $ti.find('.nr .p-inline > p, .nr .p-inline');
    if (pEls.length > 0) {
      question = $(pEls[0]).text().trim();

      // 清理重复内容
      const colonIdx = question.lastIndexOf('。');
      if (colonIdx > 0) {
        const firstPart = question.substring(0, colonIdx + 1);
        const rest = question.substring(colonIdx + 1);
        if (rest.includes(firstPart.substring(0, 20))) {
          question = firstPart;
        }
      }
    }

    // 回退提取方式
    if (!question) {
      const nrText = $ti.find('.nr').text();
      const startIdx = nrText.indexOf('、');
      if (startIdx > 0 && startIdx < 50) {
        question = nrText.substring(startIdx + 1).trim();
        question = question.split(/[A-Z]\s{0,3}$/)[0];
        question = question.split(/\s{2,}/)[0];
      }
    }

    // 提取选项
    let option_a = '', option_b = '', option_c = '', option_d = '';
    const radioLabels = $ti.find('.ant-radio-wrapper, .ant-checkbox-wrapper');
    radioLabels.each((_j, label) => {
      const text = $(label).text().trim();
      const match = text.match(/^([A-D])[.\s]+(.+)/);
      if (match) {
        const letter = match[1].toUpperCase();
        const content = match[2].trim();
        if (letter === 'A') option_a = option_a || content;
        else if (letter === 'B') option_b = option_b || content;
        else if (letter === 'C') option_c = option_c || content;
        else if (letter === 'D') option_d = option_d || content;
      }
    });

    if (question) {
      questions.push({ question, option_a, option_b, option_c, option_d });
    }
  });

  return questions.length > 0 ? questions : null;
}

module.exports = { extractQuestions };
