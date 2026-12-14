package io.typeforge;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.nio.charset.StandardCharsets;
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
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();

    StudentController(JdbcTemplate db) { this.db = db; }

    static Student current(HttpSession session) {
        if (session.getAttribute("student") instanceof Student s) return s;
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "请先登录");
    }

    @PostMapping(value = "/auth/register", consumes = "application/json")
    void register(@RequestBody Credentials input) {
        String name = input.username(), pwd = input.password();
        if (name == null || !name.matches("[a-z0-9][a-z0-9_.-]{2,63}") || pwd == null ||
            pwd.isBlank() || pwd.length() < 12 || pwd.getBytes(StandardCharsets.UTF_8).length > 72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "请核对用户名和密码长度");
        try {
            db.update("INSERT INTO tf_student(username,password_hash) VALUES (?,?)", name, passwords.encode(pwd));
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "这个用户名已被注册");
        }
    }

    @PostMapping(value = "/auth/session", consumes = "application/json")
    Student login(@RequestBody Credentials input, HttpServletRequest request) {
        if (input.password() != null && input.password().getBytes(StandardCharsets.UTF_8).length <= 72) {
            var found = db.query("SELECT id,username,password_hash FROM tf_student WHERE username=?",
                (rs, i) -> passwords.matches(input.password(), rs.getString(3))
                    ? new Student(rs.getLong(1), rs.getString(2)) : null, input.username());
            if (!found.isEmpty() && found.get(0) != null) {
                request.getSession().invalidate();
                request.getSession(true).setAttribute("student", found.get(0));
                return found.get(0);
            }
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "用户名或密码错误");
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
