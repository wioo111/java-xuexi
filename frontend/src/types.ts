export type Session = { id: number; username: string };
export type Exercise = {
  code: string;
  conceptCode: string;
  kind: 'SINGLE' | 'COMPLETION';
  difficulty: number;
  prompt: string;
  options: { id: string; text: string }[];
};
export type Lesson = {
  code: string;
  title: string;
  summary: string;
  prerequisites: string[];
  card: { title: string; body: string; sources: { sourceCode: string; section: string }[] };
  examples: {
    id: string;
    title: string;
    code: string;
    sourceUrl: string;
    compiles: boolean;
    stdout: string;
    warning?: string;
  }[];
  exercises: Exercise[];
};
export type Attempt = {
  id: number;
  exercise: string;
  revision: number;
  answer: string;
  score: number;
  time: string;
};
export type Course = {
  student: Session;
  lessons: Lesson[];
  read: string[];
  attempts: Attempt[];
  revision: number;
  sources: { code: string; title: string; url: string }[];
};
export type Hit = { code: string; title: string; excerpt: string; score: number };
export type Scene = 'read' | 'practice' | 'lab' | 'review';
export function openLesson(code: string, scene: Scene = 'read', question = '') {
  location.hash = 'learn/' + code + '?scene=' + scene + (question ? '&exercise=' + question : '');
}
export function lessonAttempts(course: Course, lesson: Lesson) {
  return course.attempts.filter(
    (a) => a.revision === course.revision && lesson.exercises.some((q) => q.code === a.exercise),
  );
}
