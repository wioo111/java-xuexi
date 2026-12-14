import { useState } from 'react';
import { ArrowUp, BookOpen } from 'lucide-react';
import { ChoiceRail } from '../components/Interaction';
import { ErrorNotice } from '../components/ui';
import { api } from '../api';
import { lessonAttempts, openLesson, type Course, type Lesson } from '../types';

type Reply = { mode: string; text: string; lessons: string[] };
export function Tutor({
  course,
  lesson,
  selected,
}: {
  course: Course;
  lesson: Lesson;
  selected?: number;
}) {
  const attempts = lessonAttempts(course, lesson);
  const attempt = attempts.find((a) => a.id === selected) ?? attempts[0];
  const [attach, setAttach] = useState(!!selected);
  const [next, setNext] = useState(false);
  const [question, setQuestion] = useState(
    selected ? '请根据这次作答，说明我忽略了什么条件。' : '',
  );
  const [reply, setReply] = useState<Reply>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const correct = attempts.filter((a) => a.score === 100).length;
  async function ask() {
    setBusy(true);
    setReply(undefined);
    setError('');
    try {
      setReply(
        await api<Reply>('/tutor', {
          lesson: lesson.code,
          question,
          attemptId: attach ? attempt?.id : undefined,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="lesson-conversation">
      <section className="conversation-main" data-task={next ? 'NEXT_STEP' : 'QUESTION'}>
        <ChoiceRail className="coach-tabs" label="导师任务">
          <button aria-pressed={!next} onClick={() => setNext(false)}>
            问本节
          </button>
          <button aria-pressed={next} onClick={() => setNext(true)}>
            下一步
          </button>
        </ChoiceRail>
        <div className="messages" aria-live="polite" aria-label="导师回复">
          {next ? (
            <div className="mentor-proposal">
              <h3>{attempts[0]?.score === 100 ? '看代码示例' : '再练一道'}</h3>
              <p>
                本节已判分 {attempts.length} 次，答对 {correct} 次。
              </p>
              <p>
                {attempts[0]?.score === 100
                  ? '结合 Java 示例，逐行解释类型约束。'
                  : '换一个类型，判断这条规则是否仍然成立。'}
              </p>
              <button
                className="primary"
                onClick={() =>
                  attempts[0]?.score === 100
                    ? openLesson(lesson.code, 'lab')
                    : openLesson(
                        lesson.code,
                        'practice',
                        lesson.exercises.find((q) => q.code !== attempts[0]?.exercise)?.code,
                      )
                }
              >
                {attempts[0]?.score === 100 ? '前往代码' : '前往练习'}
              </button>
            </div>
          ) : busy ? (
            <p role="status">正在检索课程资料…</p>
          ) : reply ? (
            <article className="conversation-turn">
              <div className="tutor-message">
                <strong className="answer-identity">
                  <BookOpen size={15} /> {reply.mode}
                </strong>
                <p className="preserve-text">{reply.text}</p>
                <div className="row wrap">
                  来源
                  {reply.lessons.map((id) => (
                    <button className="text-button" key={id} onClick={() => openLesson(id)}>
                      {id} · {course.lessons.find((l) => l.code === id)?.title}
                    </button>
                  ))}
                </div>
              </div>
            </article>
          ) : (
            <div className="mentor-welcome">
              <h3>关于{lesson.title}，你想问什么？</h3>
              <p>可以输入问题或 Java 代码。</p>
            </div>
          )}
        </div>
        {!next && (
          <div className="mentor-dock">
            <div className="mentor-actions" role="group" aria-label="本节指导方式">
              <button
                disabled={busy}
                onClick={() => setQuestion('请解释本节规则和示例中的类型约束。')}
              >
                发起提问
              </button>
              <button
                disabled={busy}
                onClick={() => setQuestion('请结合本节内容给一个反例，说明为什么不安全。')}
              >
                对照反例
              </button>
            </div>
            {attempt && (
              <label className="lesson-attach">
                <input
                  type="checkbox"
                  checked={attach}
                  onChange={(e) => setAttach(e.target.checked)}
                />
                附上本节作答 · {attempt.exercise}（{attempt.score} 分）
              </label>
            )}
            <ErrorNotice error={error} />
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                void ask();
              }}
            >
              <label className="sr-only" htmlFor="tutor-question">
                输入你的问题
              </label>
              <textarea
                id="tutor-question"
                rows={2}
                maxLength={800}
                disabled={busy}
                required
                placeholder="这一节，你想问什么？"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
              <div className="row spread">
                <button
                  className="primary"
                  aria-label="发送问题"
                  disabled={busy || !question.trim()}
                >
                  <ArrowUp size={20} />
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
