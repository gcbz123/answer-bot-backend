import type { Question, QuestionOption, QuestionType } from '@quiz-helper/types';

export function createQuestion(params: {
  stem: string;
  type: QuestionType;
  options?: QuestionOption[];
  answer: string | string[];
  id?: string;
  score?: number;
  difficulty?: number;
  tags?: string[];
  source?: string;
}): Question {
  return {
    id: params.id ?? generateQuestionId(),
    type: params.type,
    stem: params.stem,
    options: params.options,
    answer: params.answer,
    score: params.score,
    difficulty: params.difficulty,
    tags: params.tags,
    source: params.source,
  };
}

export function createOption(letter: string, content: string): QuestionOption {
  return { letter, content };
}

export function parseAnswerLetters(answer: string): string[] {
  const letters: string[] = [];
  const regex = /[A-F]/gi;
  let match;
  while ((match = regex.exec(answer)) !== null) {
    letters.push(match[0].toUpperCase());
  }
  return letters;
}

export function formatAnswer(answer: string | string[], format: 'letter' | 'text' = 'letter'): string {
  if (Array.isArray(answer)) {
    return answer.join(format === 'letter' ? ',' : '；');
  }
  return answer;
}

function generateQuestionId(): string {
  return `q_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

export { type Question, type QuestionOption, type QuestionType };
