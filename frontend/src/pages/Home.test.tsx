import { describe, expect, it } from 'vitest';
import { matchGoals } from './Home';
import { lessonAttempts, type Course, type Lesson } from '../types';

describe('课堂', () => {
  const items = [
    { code: 'G12', title: 'PECS', exercises: [{ code: 'P12' }] },
    { code: 'G14', title: '擦除与桥接' },
  ] as Lesson[];
  it('按输入次序识别多个学习目标', () => {
    expect(matchGoals(items, 'PECS 中 extends 和 super 怎么选？再看类型擦除。')).toEqual(items);
  });
  it('统计本节的所有作答，保留订正前的分数', () => {
    const course = {
      revision: 1,
      attempts: [
        { exercise: 'P12', revision: 1, score: 100 },
        { exercise: 'P12', revision: 1, score: 0 },
        { exercise: 'P12', revision: 2, score: 100 },
        { exercise: 'P01', revision: 1, score: 0 },
      ],
    } as Course;
    expect(lessonAttempts(course, items[0]).map((a) => a.score)).toEqual([100, 0]);
  });
});
