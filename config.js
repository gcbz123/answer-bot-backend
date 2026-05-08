'use strict';

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

module.exports = {
  NODE_ENV,
  isProduction,

  // 服务器
  port: parseInt(process.env.PORT, 10) || 3000,

  // Body 解析限制
  bodyLimit: '5mb',

  // HTML 内容最大长度（字符数），防止 DoS
  htmlMaxLength: 1024 * 1024, // 1MB

  // 题库文件
  questionBankFile: 'question_bank.json',
  extractedQuestionsFile: 'extracted_questions.json',

  // Fuse 模糊匹配
  fuseThresholdDefault: 0.35,
  fuseThresholdEnv: process.env.FUSE_THRESHOLD,

  // 缓存
  cacheMaxSize: 2000,

  // 限流
  rateLimitWindow: 60000,   // 1 分钟
  rateLimitMax: 60,         // 每窗口最大请求数

  // CORS
  allowedOrigins: isProduction
    ? (process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : [])
    : ['*'],

  // 题型常量
  QUESTION_TYPES: {
    SINGLE: 'single',
    MULTIPLE: 'multiple',
    JUDGMENT: 'judgment',
    SHORT: 'short_answer',
  },
};
