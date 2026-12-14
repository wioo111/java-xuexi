package io.typeforge;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import static io.typeforge.StudentController.current;

@RestController
@RequestMapping("/api/v1")
final class LearningController {
    record Read(String lesson, int revision) {}
    record Submission(String exercise, int revision, String answer) {}
    record Attempt(long id, String exercise, int revision, String answer, int score, String time) {}
    record Question(String lesson, String question, Long attemptId) {}
    private final Knowledge knowledge;
    private final JdbcTemplate db;
    private final Tutor tutor;

    LearningController(Knowledge knowledge, JdbcTemplate db, Tutor tutor) {
        this.knowledge = knowledge;
        this.db = db;
        this.tutor = tutor;
    }

    private static String required(String value, int limit) {
        if (value == null || value.isBlank() || value.length() > limit)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请输入有效内容");
        return value.strip();
    }

    private static void checkRevision(int revision) {
        if (revision != Knowledge.REVISION)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "课程已更新，请刷新页面");
    }

    private List<String> readings(long id) {
        return db.queryForList("SELECT lesson FROM tf_reading WHERE student_id=? AND revision=?",
            String.class, id, Knowledge.REVISION);
    }

    private List<Attempt> attempts(long id) {
        return db.query("""
            SELECT id,exercise,revision,answer,score,submitted_at FROM tf_attempt
            WHERE student_id=? ORDER BY id DESC
            """, (r, i) -> new Attempt(r.getLong(1), r.getString(2), r.getInt(3), r.getString(4),
                r.getInt(5), r.getTimestamp(6).toLocalDateTime().toString()), id);
    }

    @GetMapping("/course")
    Map<String,Object> course(HttpSession session, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        var student = current(session);
        return Map.of("student", student, "revision", Knowledge.REVISION, "lessons", knowledge.lessons,
            "sources", knowledge.sources, "read", readings(student.id()), "attempts", attempts(student.id()));
    }

    @GetMapping("/search")
    List<Knowledge.Hit> search(@RequestParam String q, HttpSession session) {
        current(session);
        return knowledge.search(required(q, 500));
    }

    @PostMapping(value = "/reading", consumes = "application/json")
    List<String> read(@RequestBody Read input, HttpSession session) {
        long id = current(session).id();
        checkRevision(input.revision());
        var lesson = knowledge.lesson(input.lesson());
        try {
            db.update("INSERT INTO tf_reading(student_id,lesson,revision) VALUES (?,?,?)",
                id, lesson.code(), input.revision());
        } catch (DuplicateKeyException alreadyRead) {
            // A second visit keeps the first reading timestamp.
        }
        return readings(id);
    }

    @PostMapping(value = "/attempts", consumes = "application/json")
    Map<String,Object> submit(@RequestBody Submission input, HttpSession session) {
        long id = current(session).id();
        checkRevision(input.revision());
        var q = knowledge.exercise(input.exercise());
        String answer = required(input.answer(), 64);
        if (!q.completion() && q.options().stream().noneMatch(o -> o.id().equals(answer)))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请选择题目提供的选项");
        int score = q.correctOptionIds().contains(answer) ? 100 : 0;
        db.update("INSERT INTO tf_attempt(student_id,exercise,revision,answer,score) VALUES (?,?,?,?,?)",
            id, q.code(), input.revision(), answer, score);
        return Map.of("score", score, "correct", q.correctOptionIds().get(0),
            "feedback", q.explanation(), "attempts", attempts(id));
    }

    @PostMapping(value = "/tutor", consumes = "application/json")
    Tutor.Reply ask(@RequestBody Question input, HttpSession session) {
        long id = current(session).id();
        var lesson = knowledge.lesson(input.lesson());
        String context = "";
        if (input.attemptId() != null) {
            var a = attempts(id).stream().filter(x -> x.id() == input.attemptId()
                && x.revision() == Knowledge.REVISION
                && knowledge.exercise(x.exercise()).conceptCode().equals(lesson.code())).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "本节没有这次作答"));
            var q = knowledge.exercise(a.exercise());
            String answer = q.options().stream().filter(o -> o.id().equals(a.answer()))
                .map(Knowledge.Option::text).findFirst().orElse(a.answer());
            context = q.prompt() + "\n学生作答 " + answer + "，得分 " + a.score() + "。\n标准解析（已核实）：" + q.explanation();
        }
        return tutor.ask(lesson, required(input.question(), 800), context);
    }
}
