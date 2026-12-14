class Demo {
    interface Source<T> { T get(); }
    static class TextSource implements Source<String> {
        public String get() { return "type-safe"; }
    }
    public static void main(String[] args) {
        Source<String> source = new TextSource();
        System.out.println(source.get());
    }
}
