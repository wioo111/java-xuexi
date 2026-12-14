import java.util.ArrayList;
import java.util.List;

class Demo {
    public static void main(String[] args) {
        List<?> items = new ArrayList<>(List.of("first"));
        Object read = items.get(0);
        System.out.println(read);
        items.clear();
        System.out.println(items.size());
    }
}
