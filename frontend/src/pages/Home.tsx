import { Landscape } from '../components/Landscape';
import { Syntax } from '../components/Code';
import {
  Boxes,
  ShieldCheck,
  Braces,
  CodeXml,
  WandSparkles,
  EqualNot,
  ArrowUpToLine,
  Layers3,
  CircleHelp,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeftRight,
  Scan,
  Eraser,
  ListTree,
  TriangleAlert,
  Rows3,
  LayoutGrid,
} from 'lucide-react';
import { ChoiceRail } from '../components/Interaction';
import { ArrowRight, ArrowUp, BookOpen, Check, Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { Dialog, ErrorNotice } from '../components/ui';
import { lessonAttempts, openLesson, type Course, type Hit, type Lesson } from '../types';
const glyphs: Record<string, typeof Braces> = {
  G01: ShieldCheck,
  G02: Boxes,
  G03: Braces,
  G04: CodeXml,
  G05: WandSparkles,
  G06: EqualNot,
  G07: ArrowUpToLine,
  G08: Layers3,
  G09: CircleHelp,
  G10: ArrowUpRight,
  G11: ArrowDownRight,
  G12: ArrowLeftRight,
  G13: Scan,
  G14: Eraser,
  G15: ListTree,
  G16: TriangleAlert,
};

export function SearchResults({ close }: { close: () => void }) {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<Hit[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!query.trim()) {
      setHits(undefined);
      return;
    }
    let active = true;
    const id = setTimeout(
      () =>
        api<Hit[]>('/search?q=' + encodeURIComponent(query.trim()))
          .then((r) => {
            if (active) {
              setHits(r);
              setError('');
            }
          })
          .catch((e) => {
            if (active) setError(e.message);
          }),
      180,
    );
    return () => {
      clearTimeout(id);
      active = false;
    };
  }, [query]);
  return (
    <section className="classroom-directory">
      <div className="row spread">
        <h2>知识库检索</h2>
        <button className="icon-button" aria-label="关闭搜索" onClick={close}>
          <X size={17} />
        </button>
      </div>
      <input
        type="search"
        aria-label="检索知识片段"
        placeholder="搜索知识点…"
        autoFocus
        value={query}
        maxLength={500}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ErrorNotice error={error} />
      {hits?.length === 0 && <p>没有找到相关知识片段。</p>}
      <div className="evidence-list">
        {hits?.map((h) => (
          <article key={h.code} className="evidence-card">
            <button
              className="text-button"
              onClick={() => {
                close();
                openLesson(h.code);
              }}
            >
              {h.code} · {h.title}
              <ArrowRight size={14} />
            </button>
            <p>{h.excerpt}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function matchGoals(lessons: Lesson[], query: string) {
  const text = query.toLowerCase();
  return lessons
    .map((l) => {
      const names = [
        l.code,
        l.title,
        ...(l.code === 'G14'
          ? ['擦除', '桥接']
          : l.code === 'G10'
            ? ['extends']
            : l.code === 'G11'
              ? ['super']
              : []),
      ];
      return {
        lesson: l,
        at: Math.min(...names.map((n) => text.indexOf(n.toLowerCase())).filter((i) => i >= 0)),
      };
    })
    .filter((r) => isFinite(r.at))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.lesson);
}

export function Home({ course, catalog }: { course: Course; catalog: boolean }) {
  const items = course.lessons;
  const [intent, setIntent] = useState('');
  const [manual, setManual] = useState('');
  const [outline, setOutline] = useState<Lesson>();
  const [group, setGroup] = useState('全部章节');
  const [cards, setCards] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const matches = matchGoals(items, intent);
  const chosen = matches.find((l) => l.code === manual) ?? matches[0];
  const next = items.find((l) => !course.read.includes(l.code)) ?? items[0];
  const filtered = items.filter((l, i) => {
    const category = i < 6 ? '基础与建模' : i < 13 ? '通配符与边界' : '进阶与应用';
    const status = course.read.includes(l.code) ? '已读' : '待学习';
    return (
      ['全部章节', category, status].includes(group) &&
      [l.code, l.title, l.card.body, l.summary]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  });
  async function preview() {
    setError('');
    if (chosen) {
      setOutline(chosen);
      return;
    }
    try {
      const [hit] = await api<Hit[]>('/search?q=' + encodeURIComponent(intent.trim()));
      if (hit) setOutline(items.find((l) => l.code === hit.code));
      else setError('未找到相关章节，请输入泛型知识点或章节编号。');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div className={'learning-home ' + (catalog ? 'is-catalog' : '')}>
      {!catalog && (
        <div className="study-start">
          <section className="home-hero" aria-label="开始学习">
            <div className="study-title">
              <h1>今天想学什么？</h1>
            </div>
            <form
              className="goal-composer"
              data-compact={!intent}
              onSubmit={(e) => {
                e.preventDefault();
                void preview();
              }}
            >
              <label className="sr-only" htmlFor="learning-intent">
                描述你的学习目标
              </label>
              <textarea
                id="learning-intent"
                value={intent}
                rows={1}
                maxLength={500}
                placeholder="输入学习目标…"
                onChange={(e) => {
                  setIntent(e.target.value);
                  setManual('');
                  setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey))
                    e.currentTarget.form?.requestSubmit();
                }}
              />
              {chosen && (
                <div className="composer-context">
                  <button
                    type="button"
                    className="context-chip topic-switch"
                    onClick={() => setOutline(chosen)}
                  >
                    <BookOpen size={13} />
                    {chosen.code} · {chosen.title}
                  </button>
                  {matches
                    .filter((l) => l !== chosen)
                    .slice(0, 3)
                    .map((l) => (
                      <button
                        type="button"
                        className="context-chip"
                        key={l.code}
                        onClick={() => setManual(l.code)}
                      >
                        换到 {l.title}
                      </button>
                    ))}
                </div>
              )}
              <div className="composer-toolbar">
                <div />
                <div>
                  {intent.trim() && <small>查看大纲</small>}
                  <button
                    className="composer-send"
                    aria-label="查看学习大纲"
                    disabled={!intent.trim()}
                  >
                    <ArrowUp size={20} />
                  </button>
                </div>
              </div>
            </form>
            <ErrorNotice error={error} />
          </section>
          <section className="home-continuation" aria-label="继续学习">
            <div className="section-heading">
              <h2>学习路线</h2>
              <div className="route-tools">
                <button className="text-button" onClick={() => (location.hash = 'progress')}>
                  学习记录 <ArrowRight size={15} />
                </button>
              </div>
            </div>
            <div className="next-action">
              <Landscape />
              <div>
                <small>建议下一步</small>
                <h3>
                  {next.code} · {next.title}
                </h3>
              </div>
              <button className="primary" onClick={() => openLesson(next.code)}>
                进入课堂 <ArrowRight size={15} />
              </button>
            </div>
          </section>
        </div>
      )}
      <section className="course-catalog" aria-label="课程章节">
        <div className="section-heading">
          <div>
            {catalog ? <h1>我的课堂</h1> : <h2>课程章节</h2>}
            <p>
              已读 {course.read.length} / {items.length} 节{' '}
              <span>
                {' '}
                ·{' '}
                {
                  items.filter((l) => lessonAttempts(course, l).some((a) => a.score === 100)).length
                }{' '}
                节有答对记录
              </span>
            </p>
          </div>
          <div className="catalog-tools">
            <button
              className="toggle-index icon-button"
              aria-label={cards ? '切换到列表' : '切换到卡片'}
              onClick={() => setCards(!cards)}
            >
              {cards ? <Rows3 size={17} /> : <LayoutGrid size={17} />}
            </button>
            {!catalog && (
              <button className="text-button" onClick={() => (location.hash = 'courses')}>
                全部章节 <ArrowRight size={15} />
              </button>
            )}
            <label className="catalog-search">
              <Search size={16} />
              <input
                type="search"
                aria-label="搜索课程章节"
                placeholder="搜索知识点…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
        </div>
        <ChoiceRail className="catalog-filters" label="章节筛选">
          {['全部章节', '基础与建模', '通配符与边界', '进阶与应用', '待学习', '已读'].map(
            (label) => (
              <button key={label} aria-pressed={label === group} onClick={() => setGroup(label)}>
                {label}
              </button>
            ),
          )}
        </ChoiceRail>
        <div className={'course-grid ' + (cards ? 'tile-index' : 'row-index')}>
          {filtered.map((item) => {
            const index = items.indexOf(item);
            const Icon = glyphs[item.code] || BookOpen;
            const previewCode = item.examples[0].code
              .split('\n')
              .map((line) => line.trim())
              .find(
                (line) =>
                  line.includes('<') && !line.startsWith('//') && !line.startsWith('import'),
              );
            const read = course.read.includes(item.code);
            const latest = lessonAttempts(course, item)[0];
            return (
              <article key={item.code} className={'course-card cover-' + (index % 6)}>
                <button
                  className="course-open"
                  onClick={() => openLesson(item.code)}
                  aria-label={'进入课堂 ' + item.code + ' ' + item.title}
                >
                  <span className="chapter-emblem" aria-hidden="true">
                    <Icon size={21} strokeWidth={1.75} />
                  </span>
                  <span className="chapter-code">{item.code}</span>
                  <span className="chapter-copy">
                    <strong>{item.title}</strong>
                    <span>{item.card.title}</span>
                  </span>
                  <span className="chapter-snippet">
                    {previewCode && (
                      <code>
                        <Syntax source={previewCode} />
                      </code>
                    )}
                  </span>
                  <span className="chapter-count">{item.exercises.length} 道练习</span>
                  <span className="chapter-state" data-read={read}>
                    {latest ? (
                      latest.score === 100 ? (
                        <>
                          <Check size={14} />
                          已答对
                        </>
                      ) : (
                        '待订正'
                      )
                    ) : read ? (
                      '已读'
                    ) : (
                      '待学习'
                    )}
                  </span>
                  <ArrowRight className="chapter-enter" size={16} />
                </button>
              </article>
            );
          })}
        </div>
        {!filtered.length && <p>没有匹配的章节。</p>}
      </section>
      {outline && (
        <Dialog title="学习大纲" onClose={() => setOutline(undefined)}>
          <section className="lesson-outline">
            <div className="row spread">
              <span className="soft-tag">
                <BookOpen size={14} /> 学习大纲
              </span>
              <button
                className="icon-button"
                aria-label="关闭大纲"
                onClick={() => setOutline(undefined)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="outline-heading">
              <h2>{outline.title}</h2>
            </div>
            <p className="muted">{outline.summary}</p>
            <ol>
              {[...items.filter((l) => outline.prerequisites.includes(l.code)), outline].map(
                (l, i) => (
                  <li key={l.code}>
                    <span className="outline-number">0{i + 1}</span>
                    <span className="soft-tag">{l === outline ? '本节' : '先回顾'}</span>
                    <div className="outline-copy">
                      <strong>{l.card.title}</strong>
                      <p>{l.summary}</p>
                    </div>
                  </li>
                ),
              )}
            </ol>
            <div className="outline-footer">
              <button className="primary" onClick={() => openLesson(outline.code)}>
                进入课堂 <ArrowRight size={15} />
              </button>
            </div>
          </section>
        </Dialog>
      )}
    </div>
  );
}
