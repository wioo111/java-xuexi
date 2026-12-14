import { useState, useEffect } from 'react';
import {
  Menu,
  X,
  House,
  GraduationCap,
  ListTodo,
  BarChart3,
  LogOut,
  PanelLeftOpen,
  PanelLeftClose,
  Sparkles,
  Search,
} from 'lucide-react';
import { BrandMark, catchLight } from './components/Interaction';
import { Dialog, ErrorNotice } from './components/ui';
import { Auth } from './pages/Auth';
import { Home, SearchResults } from './pages/Home';
import { Learning } from './pages/Learning';
import { Progress } from './pages/Progress';
import { Practice } from './pages/Practice';
import type { Course, Scene } from './types';
import { api } from './api';

const links = [
  ['home', '学习首页', House],
  ['courses', '我的课堂', GraduationCap],
  ['practice', '练习', ListTodo],
  ['progress', '进度', BarChart3],
] as const;
export default function App() {
  const [course, setCourse] = useState<Course>();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [hash, setHash] = useState(location.hash);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState(false);
  async function load() {
    try {
      setError('');
      setCourse(await api<Course>('/course'));
    } catch (e) {
      const message = (e as Error).message;
      if (message !== '请先登录') setError(message);
    } finally {
      setReady(true);
    }
  }
  function focusGoal() {
    location.hash = 'home';
    setMobileOpen(false);
    requestAnimationFrame(() => document.getElementById('learning-intent')?.focus());
  }
  useEffect(() => {
    void load();
    function route() {
      setHash(location.hash);
      setMobileOpen(false);
      setSearch(false);
      window.scrollTo(0, 0);
      document.querySelector('.main-shell')?.scrollTo(0, 0);
    }
    function expire() {
      setCourse(undefined);
    }
    window.addEventListener('hashchange', route);
    window.addEventListener('expired', expire);
    return () => {
      window.removeEventListener('hashchange', route);
      window.removeEventListener('expired', expire);
    };
  }, []);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') setMobileOpen(false);
      if ((e.ctrlKey || e.metaKey) && ['j', 'k'].includes(e.key) && course) {
        e.preventDefault();
        if (e.key === 'k') setSearch(true);
        else focusGoal();
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [course]);
  if (!ready) return <main className="boot">正在读取课程…</main>;
  if (!course) return <Auth notice={error} onSession={() => void load()} />;
  const [address, params] = hash.slice(1).split('?');
  const [page, code] = address.split('/');
  const route = page === 'learn' || links.some((l) => l[0] === page) ? page : 'home';
  const chapter = course.lessons.find((l) => l.code === code) ?? course.lessons[0];
  const query = new URLSearchParams(params);
  const value = query.get('scene');
  const scene: Scene =
    value === 'lab' || value === 'practice' || value === 'review' ? value : 'read';
  const selected = links.find((l) => l[0] === route)?.[1];
  const session = course.student;
  const update = (values: Partial<Course>) =>
    setCourse((old) => (old && old.student.id === session.id ? { ...old, ...values } : old));
  async function logout() {
    try {
      await api('/auth/logout', {});
      setCourse(undefined);
      setError('');
      location.hash = 'home';
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <div
      onPointerMove={catchLight}
      className={'app-layout route-' + route + (collapsed ? ' nav-collapsed' : '')}
    >
      <a
        className="skip-link"
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        跳到主要内容
      </a>
      <aside
        id="workspace-navigation"
        className={'sidebar ' + (mobileOpen ? 'open' : '')}
        aria-label="主导航"
      >
        <div className="brand">
          <BrandMark />
          <span className="brand-name">TypeForge</span>
          <button
            className="mobile-only icon-button"
            aria-label="关闭菜单"
            onClick={() => setMobileOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="sidebar-quick-actions">
          <a className="new-learning" href="#home" aria-label="新建学习" onClick={focusGoal}>
            <Sparkles size={18} />
            <span>新建学习</span>
            <kbd>Ctrl J</kbd>
          </a>
        </div>
        <nav aria-label="学习导航">
          {links.map(([id, label, Icon]) => (
            <a
              key={id}
              href={'#' + id}
              title={label}
              aria-label={label}
              aria-current={route === id ? 'page' : undefined}
              className={route === id ? 'active' : ''}
              onClick={() => setMobileOpen(false)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span className="nav-label">{label}</span>
            </a>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="account">
            <span className="avatar">{session.username[0].toUpperCase()}</span>
            <div>
              <strong>{session.username}</strong>
              <small>学习者</small>
            </div>
            <button className="icon-button" aria-label="退出登录" onClick={logout}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {mobileOpen && (
        <button
          className="sidebar-overlay"
          aria-label="关闭菜单遮罩"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <div className="main-shell" inert={mobileOpen}>
        <header className="topbar">
          <div className="row">
            <button
              className="mobile-only icon-button"
              aria-label="打开菜单"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={21} />
            </button>
            <button
              className="desktop-only icon-button"
              aria-label={collapsed ? '展开导航' : '收起导航'}
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
            {selected && <strong>{selected}</strong>}
          </div>
          {route === 'learn' && <div id="lesson-toolbar" />}
          <button
            title="搜索 · Ctrl K"
            className="topbar-search icon-button"
            aria-label="搜索课程"
            onClick={() => setSearch(true)}
          >
            <Search size={18} />
          </button>
          <div className="sync-state" role="status">
            <span className="status-dot" />
            已同步
          </div>
        </header>
        <main id="main-content" className="page" tabIndex={-1}>
          <ErrorNotice error={error} />
          {route === 'learn' ? (
            <Learning
              key={chapter.code}
              course={course}
              lesson={chapter}
              scene={scene}
              exercise={query.get('exercise')}
              update={update}
            />
          ) : route === 'progress' ? (
            <Progress course={course} />
          ) : route === 'practice' ? (
            <Practice course={course} update={update} />
          ) : (
            <Home key={route} course={course} catalog={route === 'courses'} />
          )}
        </main>
        {route !== 'learn' && (
          <nav className="mobile-navigation" aria-label="手机主导航">
            {links.map(([id, label, Icon]) => (
              <a key={id} href={'#' + id} aria-current={route === id ? 'page' : undefined}>
                <Icon size={19} />
                {label}
              </a>
            ))}
          </nav>
        )}
      </div>
      {search && (
        <Dialog title="搜索课程" onClose={() => setSearch(false)}>
          <SearchResults close={() => setSearch(false)} />
        </Dialog>
      )}
    </div>
  );
}
