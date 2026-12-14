import java.util.List;

class Demo {
    public static void main(String[] args) {
        List<?>[] values = new List<?>[1];
        values[0] = List.of("first");
        System.out.println(values[0].size());
    }
}
