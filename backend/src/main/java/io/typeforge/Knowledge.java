package io.typeforge;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.io.IOException;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@Service
final class Knowledge {
    static final int REVISION = 1;
    record Concept(String id, String code, String title, String summary, List<String> prerequisites) {}
    record Ref(String code, String title, String url) {}
    record Citation(String sourceCode, String section) {}
    record Card(String conceptCode, String title, String body, List<Citation> sources) {}
    record LessonSet(List<Card> lessons, List<Exercise> exercises, List<Ref> additionalSources) {}
    record Example(String id, String title, List<String> conceptIds, String code,
                   String sourceUrl, boolean compiles, String stdout, String warning) {}
    record SampleSet(List<Example> examples) {}
    record Option(String id, String text) {}
    record Exercise(String code, String conceptCode, String kind, int difficulty, String prompt, List<Option> options,
                    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) List<String> correctOptionIds,
                    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String explanation) {
        boolean completion() { return "COMPLETION".equals(kind); }
    }
    record Lesson(String code, String title, String summary, List<String> prerequisites, Card card,
                  List<Example> examples, List<Exercise> exercises) {}
    record Hit(String code, String title, String excerpt, double score) {}
    private record Document(Card card, Map<String, Integer> terms, int length) {}

    final List<Lesson> lessons = new ArrayList<>();
    final List<Ref> sources;
    private final Map<String, Exercise> exercises = new LinkedHashMap<>();

    Knowledge(ObjectMapper mapper) throws IOException {
        var data = read(mapper, "runtime-lessons", LessonSet.class);
        var examples = read(mapper, "peer-course-20261118", SampleSet.class).examples();
        sources = Stream.concat(Arrays.stream(read(mapper, "sources", Ref[].class)), data.additionalSources().stream()).toList();
        var all = new ArrayList<>(Arrays.asList(read(mapper, "classroom-practice-v2", Exercise[].class)));
        all.addAll(data.exercises());
        all.add(read(mapper, "completion", Exercise.class));
        for (Exercise q : all) {
            if (exercises.put(q.code(), q) != null || q.correctOptionIds().size() != 1)
                throw new IllegalArgumentException("题目编号或答案不正确 " + q.code());
        }
        for (Concept c : read(mapper, "concepts", Concept[].class)) {
            Card card = data.lessons().stream().filter(a -> a.conceptCode().equals(c.code())).findFirst().orElseThrow();
            lessons.add(new Lesson(c.code(), c.title(), c.summary(), c.prerequisites(), card,
                examples.stream().filter(a -> a.conceptIds().contains(c.id())).toList(),
                all.stream().filter(a -> a.conceptCode().equals(c.code())).toList()));
        }
    }

    private static <T> T read(ObjectMapper json, String name, Class<T> type) throws IOException {
        try (var in = new ClassPathResource("knowledge/" + name + ".json").getInputStream()) {
            return json.readValue(in, type);
        }
    }

    Lesson lesson(String code) {
        return lessons.stream().filter(l -> l.code().equals(code)).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "章节不存在"));
    }

    Exercise exercise(String code) {
        Exercise q = exercises.get(code);
        if (q == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "题目不存在");
        return q;
    }

    // Original LocalKnowledgeSearch BM25 weights and Han/identifier word boundaries.
    private static final Pattern TOKEN = Pattern.compile("[\\p{IsHan}]+|[\\p{L}_$&&[^\\p{IsHan}]][\\p{L}\\p{N}_$&&[^\\p{IsHan}]]*|\\?");
    private static final double K1 = 1.2;
    private static final double B = 0.75;
    List<Hit> search(String text) {
        var queryTerms = frequencies(text).keySet();
        if (queryTerms.isEmpty()) return List.of();
        var docs = new ArrayList<Document>();
        Map<String, Integer> documentFrequency = new HashMap<>();
        double totalLength = 0;
        for (var lesson : lessons) {
            var card = lesson.card();
            var counts = frequencies(card.title() + " " + card.title() + " " + card.body());
            int length = counts.values().stream().mapToInt(Integer::intValue).sum();
            docs.add(new Document(card, counts, length));
            counts.keySet().forEach(term -> documentFrequency.merge(term, 1, Integer::sum));
            totalLength += length;
        }
        double averageLength = Math.max(1.0, totalLength / docs.size());
        var hits = new ArrayList<Hit>();
        for (var doc : docs) {
            double score = 0;
            for (String term : queryTerms) {
                int frequency = doc.terms().getOrDefault(term, 0);
                if (frequency == 0) continue;
                int df = documentFrequency.getOrDefault(term, 0);
                double idf = Math.log(1.0 + (docs.size() - df + 0.5) / (df + 0.5));
                score += idf * frequency * (K1 + 1) / (frequency + K1 * (1 - B + B * doc.length() / averageLength));
            }
            if (score > 0) {
                var c = doc.card();
                hits.add(new Hit(c.conceptCode(), c.title(), c.body(), score));
            }
        }
        hits.sort(Comparator.comparingDouble(Hit::score).reversed().thenComparing(Hit::code));
        return hits.stream().limit(5).toList();
    }

    private static Map<String, Integer> frequencies(String text) {
        var result = new LinkedHashMap<String, Integer>();
        var matcher = TOKEN.matcher(text.toLowerCase(Locale.ROOT));
        while (matcher.find()) {
            String value = matcher.group();
            int[] points = value.codePoints().toArray();
            if (Character.UnicodeScript.of(points[0]) == Character.UnicodeScript.HAN) {
                if (points.length == 1) result.merge(value, 1, Integer::sum);
                else for (int i = 0; i + 1 < points.length; i++) result.merge(new String(points, i, 2), 1, Integer::sum);
            } else result.merge(value, 1, Integer::sum);
        }
        return result;
    }
}
