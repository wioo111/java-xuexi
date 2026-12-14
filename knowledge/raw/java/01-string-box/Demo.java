class Demo {
    static class Box<T> {
        private final T value;
        Box(T value) { this.value = value; }
        T get() { return value; }
    }
    public static void main(String[] args) {
        Box<String> box = new Box<>("Java");
        String text = box.get();
        System.out.println(text);
    }
}
