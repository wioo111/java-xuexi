import java.util.ArrayList;
import java.util.List;

class Demo {
    public static void main(String[] args) {
        List<String> strings = new ArrayList<>();
        List raw = strings;
        raw.add(42);
        try {
            String first = strings.get(0);
            System.out.println(first);
        } catch (ClassCastException error) {
            System.out.println("ClassCastException");
        }
    }
}
