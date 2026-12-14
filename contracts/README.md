# 课程接口

前缀为 /api/v1。浏览器使用同源会话，POST 发送 JSON。登录、注册之外的课程请求由服务端确定学员编号。

|方法|路径|参数|返回或用途|
|---|---|---|---|
|POST|auth/register|username, password|注册学习账号|
|POST|auth/session|username, password|登录并建立会话|
|POST|auth/logout|{}|退出会话|
|GET|course|无|当前学员、版本、课文、来源、无答案的题目、阅读及作答记录|
|GET|search|q|按 BM25 得分返回至多五条知识片段|
|POST|reading|lesson, revision|记录本节已读，返回已读章节|
|POST|attempts|exercise, revision, answer|保存一次作答，返回成绩、答案、解析与历史|
|POST|tutor|lesson, question, attemptId 可省略|本节答疑，返回模式、回答、引用章节|
