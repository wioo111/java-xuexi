package io.typeforge;

import java.net.CookieManager;
import java.net.URI;
import java.net.http.*;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT, properties={
    "spring.datasource.url=jdbc:h2:mem:group17;MODE=MySQL;DB_CLOSE_DELAY=-1",
    "spring.datasource.username=sa","spring.datasource.password=","tutor.url=","tutor.model="})
class CourseTest {
    @LocalServerPort int port;
    @Autowired ObjectMapper json;
    private final HttpClient http = HttpClient.newBuilder().cookieHandler(new CookieManager()).build();

    private JsonNode call(String path, Object body, int expected) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/v1/" + path));
        if (body != null) builder.header("Content-Type","application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        var res = http.send(builder.build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(expected,res.statusCode(),path + " " + res.body().substring(0,Math.min(160,res.body().length())));
        return res.body().isEmpty() ? null : json.readTree(res.body());
    }

    @Autowired JdbcTemplate db;

    @BeforeEach void resetDemo() {
        db.update("DELETE FROM tf_attempt");
        db.update("DELETE FROM tf_reading");
        db.update("DELETE FROM tf_student");
    }

    private void login() throws Exception {
        var result = call("auth/session", Map.of("username","111","password","111"),200);
        assertEquals("111", result.get("username").asString());
    }

    @Test void courseAndReading() throws Exception {
        call("course",null,401);
        login();
        var course=call("course",null,200);
        assertEquals(16,course.get("lessons").size());
        assertEquals(10,course.get("sources").size());
        int count=0;
        for(var lesson:course.get("lessons")) {
            assertFalse(lesson.get("examples").isEmpty());
            for(var q:lesson.get("exercises")){
                assertFalse(q.has("correctOptionIds"));
                assertFalse(q.has("explanation"));
                count++;
            }
        }
        assertEquals(34,count);
        for(int i=0;i<2;i++)
            assertEquals(1,call("reading", Map.of("lesson","G12","revision",1),200).size());
        call("reading",Map.of("lesson","G12","revision",0),409);
    }

    @Test void gradeAndRetain() throws Exception {
        login();
        call("attempts",Map.of("exercise","P12","revision",1,"answer","Z"),400);
        call("attempts",Map.of("exercise","P12","revision",2,"answer","A"),409);
        for(String[] row:new String[][]{{"P12","A","0"},{"P21","B","100"},{"C12","extends","0"},{"C12"," super ","100"}}){
            var r=call("attempts",Map.of("exercise",row[0],"revision",1,"answer",row[1]),200);
            assertEquals(Integer.parseInt(row[2]),r.get("score").asInt());
            assertFalse(r.get("feedback").asString().isBlank());
        }
        assertEquals(4,call("course",null,200).get("attempts").size());
    }

    @Test void isolateRecordsAndTutor() throws Exception {
        login();
        var a=call("attempts",Map.of("exercise","P12","revision",1,"answer","A"),200);
        var ask=Map.of("lesson","G12","question","错因","attemptId",a.at("/attempts/0/id").asLong());
        assertTrue(call("tutor",ask,200).get("text").asString().contains("List<Object>"));
        call("auth/logout",Map.of(),200);
        call("course",null,401);
        call("auth/session",Map.of("username","111","password","11"),401);
        call("auth/session",Map.of("username","11","password","111"),401);
        call("auth/register",Map.of("username","other","password","111"),404);
        login();
        assertEquals(1,call("course",null,200).get("attempts").size());
        db.update("INSERT INTO tf_student(username,password_hash) VALUES ('other','unused')");
        db.update("INSERT INTO tf_attempt(student_id,exercise,revision,answer,score) " +
            "SELECT id,'P12',1,'B',100 FROM tf_student WHERE username='other'");
        var other = db.queryForObject("SELECT MAX(id) FROM tf_attempt", Long.class);
        assertEquals(1,call("course",null,200).get("attempts").size());
        call("tutor",Map.of("lesson","G12","question","错因","attemptId",other),404);
    }

    @Test void searchAndExplainFallback() throws Exception {
        login();
        assertEquals("G12",call("search?q=PECS",null,200).at("/0/code").asString());
        assertTrue(call("search?q=astronomy",null,200).isEmpty());
        var reply=call("tutor",Map.of("lesson","G06","question","PECS"),200);
        assertTrue(reply.get("mode").asString().contains("模型未配置"));
        assertTrue(reply.get("text").asString().contains("Consumer Super"));
    }
}
