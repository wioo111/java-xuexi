import java.util.Arrays;

class Demo {
    interface Source<T> { T get(); }
    static class Text implements Source<String> {
        public String get() { return "Java"; }
    }
    public static void main(String[] args) {
        System.out.println(Arrays.stream(Text.class.getDeclaredMethods())
                .anyMatch(method -> method.getName().equals("get") && method.isBridge()));
        Source<String> source = new Text();
        System.out.println(source.get());
    }
}
