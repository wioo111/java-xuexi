import java.util.ArrayList;
import java.util.List;

class Demo {
    static <T> void append(List<? extends T> source, List<? super T> destination) {
        for (T item : source) {
            destination.add(item);
        }
    }
    public static void main(String[] args) {
        List<Number> output = new ArrayList<>();
        append(List.of(1, 2), output);
        System.out.println(output);
    }
}
