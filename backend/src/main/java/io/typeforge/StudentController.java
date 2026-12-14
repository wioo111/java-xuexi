package io.typeforge;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
final class StudentController {
    record Credentials(String username, String password) {}
    record Student(long id, String username) {}
    private static final String DEMO_USER = "111";
    private static final String DEMO_PASSWORD = "111";
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();

    StudentController(JdbcTemplate db) { this.db = db; }

    static Student current(HttpSession session) {
        if (session.getAttribute("student") instanceof Student s) return s;
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录");
    }

    @PostMapping(value = "/auth/session", consumes = "application/json")
    Student login(@RequestBody Credentials input, HttpServletRequest request) {
        if (!DEMO_USER.equals(input.username()) || !DEMO_PASSWORD.equals(input.password())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "用户名或密码错误");
        }
        Student student = demoStudent();
        request.getSession().invalidate();
        request.getSession(true).setAttribute("student", student);
        return student;
    }

    // 首次登录才创建本地演示账号，保留后续课堂的阅读和作答记录。
    private Student demoStudent() {
        String query = "SELECT id,password_hash FROM tf_student WHERE username=?";
        var rows = db.queryForList(query, DEMO_USER);
        if (rows.isEmpty()) {
            try {
                db.update("INSERT INTO tf_student(username,password_hash) VALUES (?,?)",
                    DEMO_USER, passwords.encode(DEMO_PASSWORD));
            } catch (DuplicateKeyException ignored) {
                // Another tab may have created the same account.
            }
            rows = db.queryForList(query, DEMO_USER);
        }
        var row = rows.get(0);
        if (!passwords.matches(DEMO_PASSWORD, (String) row.get("password_hash"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "演示账号已被占用");
        }
        return new Student(((Number) row.get("id")).longValue(), DEMO_USER);
    }

    @PostMapping(value = "/auth/logout", consumes = "application/json")
    void logout(HttpSession session) { session.invalidate(); }
}

@RestControllerAdvice
class CourseErrors {
    @ExceptionHandler(ResponseStatusException.class)
    ResponseEntity<Map<String,String>> error(ResponseStatusException ex) {
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of("message", String.valueOf(ex.getReason())));
    }
}
