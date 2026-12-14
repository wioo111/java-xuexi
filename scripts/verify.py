"""Verify the archived sources and fixed course programs. Never executes student input."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
subprocess.run([sys.executable, root/"scripts/sync_contract_index.py", "--check"], check=True)
lock = root/"database/migrations.lock.json"
if lock.exists():
    for name, digest in json.loads(lock.read_bytes()).items():
        if hashlib.sha256((lock.parent/name).read_bytes()).hexdigest()!=digest:
            raise ValueError(name)

knowledge = root/"knowledge"
def load(name):
    return json.loads((knowledge/(name+".json")).read_bytes())

concepts = load("concepts")
course = load("runtime-lessons")
assert [x["code"] for x in concepts] == [x["conceptCode"] for x in course["lessons"]]
sources = {s["code"] for s in load("sources")+course["additionalSources"]}
assert all(s["sourceCode"] in sources for card in course["lessons"] for s in card["sources"])
questions = load("classroom-practice-v2")+course["exercises"]+[load("completion")]
assert len({q["code"] for q in questions}) == 34
assert all(q["conceptCode"] in {c["code"] for c in concepts} for q in questions)
assert all(q["correctOptionIds"][0] in {o["id"] for o in q["options"]} for q in questions[:-1])
print(len(concepts),"lessons,",len(sources),"sources,",len(questions),"questions")
examples = load("peer-course-20261118")["examples"]
assert len(examples)==16
with tempfile.TemporaryDirectory(dir=root) as work:
    for ex in examples:
        code=(knowledge/"raw/java"/ex["id"]/"Demo.java").read_bytes()
        assert hashlib.sha256(code).hexdigest() == ex["sha256"], ex["id"]
        assert code.decode("utf8")==ex["code"]
        (Path(work)/"Demo.java").write_bytes(code)
        result=subprocess.run(["javac","--release","17","-encoding","UTF-8","-XDrawDiagnostics","Demo.java"],
                              cwd=work,capture_output=True,timeout=25)
        assert (result.returncode==0)==ex["compiles"], (ex["id"],result.stderr)
        if ex["compiles"]:
            output=subprocess.check_output(["java","-cp",".","Demo"],cwd=work,timeout=10)
            assert output.decode().splitlines()==ex["stdout"].splitlines(), (ex["id"],output)
        else:
            assert b"compiler.err." in result.stderr
        print(ex["id"],"OK")
    for keyword in ["extends","super"]:
        method=questions[-1]["prompt"].split("\n\n")[1].replace("____",keyword)
        (Path(work)/"Check.java").write_text("import java.util.*; class Check { "+method+
            " void verify(){put(new ArrayList<Integer>());put(new ArrayList<Number>());} }",encoding="utf8")
        r=subprocess.run(["javac","--release","17","-XDrawDiagnostics","Check.java"],cwd=work,capture_output=True)
        assert (r.returncode==0)==(keyword==questions[-1]["correctOptionIds"][0])
        print("C12",keyword,"compiles",r.returncode==0)

    # Compiler check for the three signatures discussed in the G12 tutor example.
    p12 = next(q for q in questions if q["code"] == "P12")
    variants = {o["id"]: o["text"] for o in p12["options"] if o["id"] in ("A", "B")}
    variants["model"] = "List<? extends Object> source, List<? super Object> target"
    for label, params in variants.items():
        program = ("import java.util.*; class Copy { static <T> void append(" + params +
                   ") { target.addAll(source); } void demo(List<Integer> a, List<Number> b) { append(a,b); } }")
        (Path(work)/"Copy.java").write_text(program, encoding="utf8")
        result = subprocess.run(["javac", "--release", "17", "-XDrawDiagnostics", "Copy.java"],
                                cwd=work, capture_output=True, timeout=15)
        assert (result.returncode == 0) == (label in p12["correctOptionIds"]), (label, result.stderr)
        if result.returncode:
            assert b"compiler.err." in result.stderr
        print("P12", label, "compiles", result.returncode == 0)
