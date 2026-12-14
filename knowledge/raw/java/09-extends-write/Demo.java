import java.util.ArrayList;
import java.util.List;

class Demo {
    void add(List<? extends Number> numbers) {
        numbers.add(1);
    }
}
