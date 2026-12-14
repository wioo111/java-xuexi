import { useEffect, useState, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  List,
  MessageCircle,
  BookOpen,
  PanelRightClose,
  CodeXml,
  BarChart3,
  ListTodo,
  X,
  ArrowRight,
  ArrowUpRight,
} from 'lucide-react';
import { ChoiceRail } from '../components/Interaction';
import { Dialog, ErrorNotice } from '../components/ui';
import { CodeBlock } from '../components/Code';
import { LessonPractice, Question } from './Practice';
import { Progress } from './Progress';
import { Tutor } from './Tutor';
import { api } from '../api';
import { openLesson, type Course, type Lesson, type Scene } from '../types';

function Sources({ course, lesson }: { course: Course; lesson: Lesson }) {
  return (
    <div className="evidence-list">
      <article className="evidence-card">
        <div className="row spread">
          <h3>{lesson.card.title}</h3>
          <span className="badge">知识版本 {course.revision}</span>
        </div>
        <p className="preserve-text">{lesson.card.body}</p>
        {lesson.card.sources.map((c) => {
          const source = course.sources.find((s) => s.code === c.sourceCode)!;
          return (
            <div className="source-line" key={c.sourceCode}>
              <a target="_blank" rel="noreferrer" href={source.url}>
                {source.title}
                <ArrowUpRight size={14} />
              </a>
              <span>{c.section}</span>
            </div>
          );
        })}
      </article>
    </div>
  );
}

function Samples({ lesson }: { lesson: Lesson }) {
  return (
    <div className="course-examples">
      {lesson.examples.map((x) => (
        <article key={x.id} className="evidence-card">
          <h3>{x.title}</h3>
          <CodeBlock source={x.code} compact />
          <p className="preserve-text">
            {x.compiles ? '示例输出 ' + x.stdout : '编译未通过，检查示例中的类型约束。'}
          </p>
          <a className="course-source" href={x.sourceUrl} target="_blank" rel="noreferrer">
            资料来源 <ArrowUpRight size={14} />
          </a>
        </article>
      ))}
    </div>
  );
}

export function Learning({
  course,
  lesson,
  scene,
  exercise,
  update,
}: {
  course: Course;
  lesson: Lesson;
  scene: Scene;
  exercise: string | null;
  update: (changes: Partial<Course>) => void;
}) {
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [helperOpen, setHelper] = useState(true);
  const [helperTab, setHelperTab] = useState('tutor');
  const [phonePanel, setPhonePanel] = useState('lesson');
  const [directory, setDirectory] = useState(false);
  const [selected, setSelected] = useState<number>();
  const [error, setError] = useState('');
  const [effectiveWidth, setWidth] = useState(32);
  const stage = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState(window.innerWidth < 761);
  useEffect(() => {
    setBar(document.getElementById('lesson-toolbar'));
    function measure() {
      setPhone(window.innerWidth < 761);
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  useEffect(() => {
    setPhonePanel('lesson');
    setSelected(undefined);
  }, [scene, exercise]);
  function resize(clientX: number) {
    const rect = stage.current?.getBoundingClientRect();
    if (rect?.width)
      setWidth(Math.round(Math.min(48, Math.max(27, (100 * (rect.right - clientX)) / rect.width))));
  }
  function discuss(id: number) {
    setSelected(id);
    setHelper(true);
    setHelperTab('tutor');
    setPhonePanel('tutor');
  }
  function closeHelper() {
    setHelper(false);
    setPhonePanel('lesson');
  }
  async function markRead() {
    try {
      update({
        read: await api<string[]>('/reading', { lesson: lesson.code, revision: course.revision }),
      });
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const i = course.lessons.indexOf(lesson);
  const task = lesson.exercises.find((q) => q.kind === 'COMPLETION');
  const read = course.read.includes(lesson.code);
  const header = (
    <header className="classroom-header">
      <h1 tabIndex={-1}>
        {phone ? (
          <span className="phone-title">{lesson.title}</span>
        ) : (
          <span className="course-title">泛型与类型安全</span>
        )}
      </h1>
      {!phone && (
        <div className="classroom-tools">
          <button
            className="desk-directory"
            aria-label="课程目录"
            onClick={() => setDirectory(true)}
          >
            <List size={17} />
            <span>目录</span>
          </button>
          <button
            className="desk-tutor"
            aria-expanded={helperOpen}
            onClick={() => (helperOpen ? closeHelper() : setHelper(true))}
          >
            <MessageCircle size={17} />
            <span>{helperOpen ? '收起导师' : '课堂导师'}</span>
          </button>
        </div>
      )}
    </header>
  );
  return (
    <section
      className={'classroom' + (helperOpen ? ' has-helper' : '')}
      data-phone-panel={phonePanel}
      aria-label="互动课堂"
    >
      {bar ? createPortal(header, bar) : header}
      {directory && (
        <Dialog title="选择章节" onClose={() => setDirectory(false)}>
          <section className="classroom-directory">
            <div className="row spread">
              <h2>课程目录</h2>
              <button
                className="icon-button"
                aria-label="关闭课程目录"
                onClick={() => setDirectory(false)}
              >
                <X size={17} />
              </button>
            </div>
            <ol className="classroom-route">
              {course.lessons.map((l) => (
                <li key={l.code}>
                  <button
                    onClick={() => {
                      setDirectory(false);
                      setPhonePanel('lesson');
                      openLesson(l.code);
                    }}
                  >
                    <span>
                      {l.code} · {l.title}
                    </span>
                    {course.read.includes(l.code) && <strong>已读</strong>}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        </Dialog>
      )}
      <div
        className={'classroom-panes' + (helperOpen ? ' with-tutor' : '')}
        ref={stage}
        style={{ '--tutor-width': effectiveWidth + '%' } as CSSProperties}
      >
        <div className="classroom-stage">
          <header className="classroom-lesson">
            <div>
              <span className="classroom-kicker">{lesson.code}</span>
              <h2 tabIndex={-1}>{lesson.title}</h2>
            </div>
          </header>
          <ChoiceRail nav className="classroom-scenes" label="本节学习活动">
            {(
              [
                ['read', '学练', BookOpen],
                ['practice', '练习', ListTodo],
                ['lab', '代码', CodeXml],
                ['review', '复盘', BarChart3],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                aria-current={scene === id ? 'page' : undefined}
                onClick={() => openLesson(lesson.code, id)}
              >
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </ChoiceRail>
          <div className={'classroom-activity scene-' + scene} key={scene}>
            {scene === 'read' && (
              <>
                <Sources course={course} lesson={lesson} />
                {!!lesson.prerequisites.length && (
                  <div className="prerequisites">
                    <span>建议先读</span>
                    {lesson.prerequisites.map((code) => (
                      <button className="text-button" key={code} onClick={() => openLesson(code)}>
                        {course.lessons.find((l) => l.code === code)?.title}
                      </button>
                    ))}
                  </div>
                )}
                <ErrorNotice error={error} />
                <div className="classroom-read-actions">
                  <button disabled={read} onClick={markRead}>
                    {read ? '已记录阅读' : '记录已读'}
                  </button>
                  <button className="primary" onClick={() => openLesson(lesson.code, 'practice')}>
                    随堂练习 <ArrowRight size={15} />
                  </button>
                </div>
                <Samples lesson={lesson} />
              </>
            )}
            {scene === 'practice' && (
              <LessonPractice
                course={course}
                lesson={lesson}
                requested={exercise}
                update={update}
                discuss={discuss}
              />
            )}
            {scene === 'lab' && (
              <>
                {task && (
                  <Question course={course} update={update} exercise={task} discuss={discuss} />
                )}
                <Samples lesson={lesson} />
              </>
            )}
            {scene === 'review' && <Progress course={course} lesson={lesson} />}
          </div>
          <nav className="reading-pagination" aria-label="相邻章节">
            <button disabled={i === 0} onClick={() => openLesson(course.lessons[i - 1].code)}>
              上一节
            </button>
            <button
              disabled={i === course.lessons.length - 1}
              onClick={() => openLesson(course.lessons[i + 1].code)}
            >
              下一节
            </button>
          </nav>
        </div>
        {helperOpen && (
          <>
            <div
              role="separator"
              aria-label="调整导师窗格宽度"
              aria-orientation="vertical"
              aria-valuemin={27}
              aria-valuemax={48}
              aria-valuenow={effectiveWidth}
              aria-valuetext={effectiveWidth + '%'}
              tabIndex={0}
              className="classroom-resize"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) resize(e.clientX);
              }}
              onDoubleClick={() => setWidth(32)}
              onKeyDown={(e) => {
                if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
                  e.preventDefault();
                  setWidth(
                    e.key === 'Home'
                      ? 27
                      : e.key === 'End'
                        ? 48
                        : Math.min(
                            48,
                            Math.max(27, effectiveWidth + (e.key === 'ArrowLeft' ? 2 : -2)),
                          ),
                  );
                }
              }}
            />
            <aside
              data-tool={helperTab}
              className="classroom-helper"
              id="classroom-tutor"
              aria-label="课堂导师"
            >
              <div className="classroom-helper-head">
                <div>
                  <h2>{helperTab === 'tutor' ? '课堂导师' : '课程来源'}</h2>
                </div>
                <button className="icon-button" aria-label="关闭课堂导师" onClick={closeHelper}>
                  <PanelRightClose size={18} />
                </button>
              </div>
              <ChoiceRail className="classroom-tool-tabs" label="课堂工具">
                <button aria-pressed={helperTab === 'tutor'} onClick={() => setHelperTab('tutor')}>
                  <MessageCircle size={14} />
                  导师
                </button>
                <button
                  aria-pressed={helperTab === 'sources'}
                  onClick={() => setHelperTab('sources')}
                >
                  <BookOpen size={14} />
                  来源
                </button>
              </ChoiceRail>
              {helperTab === 'sources' && <Sources course={course} lesson={lesson} />}
              <div className="helper-conversation" hidden={helperTab !== 'tutor'}>
                <Tutor key={selected} course={course} lesson={lesson} selected={selected} />
              </div>
            </aside>
          </>
        )}
      </div>
      <nav className="classroom-phone-tabs" aria-label="手机课堂面板">
        {(
          [
            ['lesson', '课堂', BookOpen],
            ['directory', '目录', List],
            ['tutor', '导师', MessageCircle],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            aria-pressed={phonePanel === id}
            onClick={() => {
              if (id === 'directory') setDirectory(true);
              else setPhonePanel(id);
              if (id === 'tutor') {
                setHelper(true);
                setHelperTab('tutor');
              }
            }}
          >
            <Icon size={20} />
            {label}
          </button>
        ))}
      </nav>
    </section>
  );
}
