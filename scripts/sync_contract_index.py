"""Build the four-column API index from this branch's controller mappings."""
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / "backend/src/main/java/io/typeforge"
notes = {
    "auth/register": ("username, password", "注册学习账号"),
    "auth/session": ("username, password", "登录并建立会话"),
    "auth/logout": ("{}", "退出会话"),
    "course": ("无", "当前学员、版本、课文、来源、无答案的题目、阅读及作答记录"),
    "search": ("q", "按 BM25 得分返回至多五条知识片段"),
    "reading": ("lesson, revision", "记录本节已读，返回已读章节"),
    "attempts": ("exercise, revision, answer", "保存一次作答，返回成绩、答案、解析与历史"),
    "tutor": ("lesson, question, attemptId 可省略", "本节答疑，返回模式、回答、引用章节"),
}
routes = {}
for file in src.glob("*Controller.java"):
    for verb, route in re.findall(r'@(Get|Post)Mapping\((?:value = )?"/([^"]+)"', file.read_text(encoding="utf8")):
        routes[route] = verb.upper()
if routes.keys() != notes.keys():
    raise SystemExit("接口清单与实现不符")

lines = ["# 课程接口", "", "前缀为 /api/v1。浏览器使用同源会话，POST 发送 JSON。登录、注册之外的课程请求由服务端确定学员编号。", "",
         "|方法|路径|参数|返回或用途|", "|---|---|---|---|"]
for route, (args, description) in notes.items():
    lines.append(f"|{routes[route]}|{route}|{args}|{description}|")
out = root / "contracts/README.md"
text = "\n".join(lines) + "\n"
if "--check" in sys.argv:
    if text != out.read_text(encoding="utf8"):
        raise SystemExit("请重新生成课程接口清单")
else:
    out.parent.mkdir(exist_ok=True)
    out.write_text(text, encoding="utf8", newline="\n")
print(len(routes), "routes OK")
