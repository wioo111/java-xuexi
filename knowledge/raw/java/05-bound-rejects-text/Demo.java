class Demo {
    static <T extends Number> T identity(T value) { return value; }
    String text = identity("42");
}
