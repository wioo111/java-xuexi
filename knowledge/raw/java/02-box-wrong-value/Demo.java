class Demo {
    static class Box<T> {
        Box(T value) {}
    }
    Box<String> box = new Box<String>(17);
}
