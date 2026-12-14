class Demo {
    static <T extends Number> T identity(T value) { return value; }
    public static void main(String[] args) {
        Integer value = identity(42);
        System.out.println(value);
    }
}
