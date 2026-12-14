import java.util.List;

class Demo {
    Integer read(List<? super Integer> numbers) {
        return numbers.get(0);
    }
}
