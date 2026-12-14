import { lessonAttempts, openLesson, type Course, type Lesson } from '../types';
export function Progress({ course, lesson }: { course: Course; lesson?: Lesson }) {
  const rows = lesson ? lessonAttempts(course, lesson) : course.attempts;
  const total = course.lessons.filter((l) => lessonAttempts(course, l).length).length;
  return (
    <>
      {!lesson && (
        <>
          <h1>学习进度</h1>
          <div className="summary-strip">
            <div>
              <span>已读章节</span>
              <strong>
                {course.read.length} / {course.lessons.length}
              </strong>
            </div>
            <div>
              <span>已练章节</span>
              <strong>
                {total} / {course.lessons.length}
              </strong>
            </div>
            <div>
              <span>作答次数</span>
              <strong>{rows.length}</strong>
            </div>
            <div>
              <span>答对次数</span>
              <strong>{rows.filter((a) => a.score === 100).length}</strong>
            </div>
          </div>
        </>
      )}
      <section className="panel">
        <h2>{lesson ? '本节作答记录' : '学习记录'}</h2>
        {rows.length ? (
          <div className="table-scroll concept-evidence-scroll" tabIndex={0}>
            <table className="concept-evidence-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>章节</th>
                  <th>题目</th>
                  <th>作答</th>
                  <th>分数</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const target = course.lessons.find(
                    (l) =>
                      l.exercises.some((e) => e.code === a.exercise) &&
                      a.revision === course.revision,
                  );
                  return (
                    <tr key={a.id}>
                      <td>{a.time.replace('T', ' ').slice(0, 19)}</td>
                      <td>
                        {target ? (
                          <button
                            className="text-button"
                            onClick={() => openLesson(target.code, 'practice', a.exercise)}
                          >
                            {target.title}
                          </button>
                        ) : (
                          '历史版本 ' + a.revision
                        )}
                      </td>
                      <td>{a.exercise}</td>
                      <td>{a.answer}</td>
                      <td>{a.score}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">还没有作答记录。</p>
        )}
      </section>
    </>
  );
}
