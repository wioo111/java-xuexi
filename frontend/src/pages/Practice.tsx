import { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { Field, ErrorNotice } from '../components/ui';
import { api } from '../api';
import { openLesson, type Attempt, type Course, type Exercise, type Lesson } from '../types';

type Props = { course: Course; update: (changes: Partial<Course>) => void };
type Feedback = { score: number; feedback: string; correct: string; attempts: Attempt[] };

export function Question({
  exercise: q,
  course,
  update,
  discuss,
  next,
}: { exercise: Exercise; discuss?: (id: number) => void; next?: () => void } & Props) {
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<Feedback>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    setError('');
    try {
      const res = await api<Feedback>('/attempts', {
        exercise: q.code,
        revision: course.revision,
        answer,
      });
      setResult(res);
      update({ attempts: res.attempts });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const complete = q.kind === 'COMPLETION';
  return (
    <article className="question-card">
      <div className="row spread">
        <span className="badge">{complete ? '代码补全' : '单选题'}</span>
        <small className="muted">难度 {q.difficulty}</small>
      </div>
      <h2 className="question-prompt">{q.prompt.split('\n')[0]}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {complete ? (
          <>
            <pre className="preserve-text">
              <code>{q.prompt.split('\n\n')[1]}</code>
            </pre>
            <Field label="代码补全答案">
              <input
                value={answer}
                placeholder="填写空缺的 Java 关键字"
                required
                maxLength={64}
                disabled={busy}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  setResult(undefined);
                }}
              />
            </Field>
          </>
        ) : (
          <fieldset className="answer-options" disabled={busy}>
            <legend className="sr-only">选择你的答案</legend>
            {q.options.map((o) => (
              <label key={o.id} className={'answer-option ' + (answer === o.id ? 'selected' : '')}>
                <input
                  type="radio"
                  name={'answer-' + q.code}
                  value={o.id}
                  checked={answer === o.id}
                  onChange={() => {
                    setAnswer(o.id);
                    setResult(undefined);
                  }}
                />
                <span className="option-label">{o.id}</span>
                <span>{o.text}</span>
              </label>
            ))}
          </fieldset>
        )}
        <ErrorNotice error={error} />
        <div className="row spread">
          <button className="primary" disabled={busy || !answer.trim()}>
            {busy ? '正在提交…' : '提交作答'}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
      {result && (
        <section
          className={'feedback ' + (result.score === 100 ? 'correct' : '')}
          aria-live="polite"
        >
          <div className="row spread">
            <h3>
              <CheckCircle2 size={20} /> 服务端反馈
            </h3>
            <span className="badge">已判分</span>
          </div>
          <p className="score">
            {result.score}
            <span> / 100</span>
          </p>
          <p className="preserve-text">
            正确答案 {result.correct}。{result.feedback}
          </p>
          <div className="receipt-followup">
            {discuss ? (
              <button onClick={() => discuss(result.attempts[0].id)}>
                {result.score ? '请导师解释' : '请导师分析错因'}
              </button>
            ) : (
              <button onClick={() => openLesson(q.conceptCode, 'practice', q.code)}>
                去课堂提问
              </button>
            )}
            {next && <button onClick={next}>换一道题验证</button>}
          </div>
        </section>
      )}
    </article>
  );
}

export function LessonPractice({
  course,
  update,
  lesson,
  requested,
  discuss,
}: { lesson: Lesson; requested: string | null; discuss: (id: number) => void } & Props) {
  const items = lesson.exercises;
  const i = Math.max(
    0,
    items.findIndex((q) => q.code === requested),
  );
  const choose = (code: string) => openLesson(lesson.code, 'practice', code);
  return (
    <div className="lesson-practice">
      <Field label="选择本节练习">
        <select value={items[i].code} onChange={(e) => choose(e.target.value)}>
          {items.map((q, j) => (
            <option key={q.code} value={q.code}>
              第 {j + 1} 题 · {q.prompt.split('\n')[0]}
            </option>
          ))}
        </select>
      </Field>
      <Question
        key={items[i].code}
        exercise={items[i]}
        course={course}
        update={update}
        discuss={discuss}
        next={() => choose(items[(i + 1) % items.length].code)}
      />
    </div>
  );
}

export function Practice({ course, update }: Props) {
  const [lesson, setLesson] = useState('');
  const [selected, setSelected] = useState('');
  const items = course.lessons
    .filter((l) => !lesson || l.code === lesson)
    .flatMap((l) => l.exercises);
  const q = items.find((x) => x.code === selected) ?? items[0];
  return (
    <>
      <h1 className="practice-heading">练习与反馈</h1>
      <div className="practice-layout">
        <aside className="practice-list">
          <label className="question-switch">
            <span>切换题目</span>
            <select value={q.code} onChange={(e) => setSelected(e.target.value)}>
              {items.map((x, i) => (
                <option key={x.code} value={x.code}>
                  {i + 1} / {items.length} · {x.prompt.slice(0, 58)}
                </option>
              ))}
            </select>
          </label>
          <Field label="按概念筛选">
            <select
              value={lesson}
              onChange={(e) => {
                setLesson(e.target.value);
                setSelected('');
              }}
            >
              <option value="">全部概念</option>
              {course.lessons.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.code} · {l.title}
                </option>
              ))}
            </select>
          </Field>
          {items.map((x, i) => (
            <button
              key={x.code}
              className={'exercise-nav ' + (q.code === x.code ? 'selected' : '')}
              aria-current={q.code === x.code || undefined}
              onClick={() => setSelected(x.code)}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>
              <div>{x.prompt.split('\n')[0]}</div>
            </button>
          ))}
        </aside>
        <section>
          <Question
            key={q.code}
            exercise={q}
            course={course}
            update={update}
            next={() => setSelected(items[(items.indexOf(q) + 1) % items.length].code)}
          />
        </section>
      </div>
    </>
  );
}
