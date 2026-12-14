# 泛型工坊 · Java 泛型与类型安全

武汉大学《Java 应用开发》第 17 组课程项目，黄兴键、贾天润。

[项目报告](docs/第17组_泛型工坊项目报告.pdf)　[课堂汇报 PPT](docs/第17组_泛型工坊项目汇报.pptx)　[接口说明](contracts/README.md)　[资料来源](knowledge/raw/来源与摘录.md)

## 运行

使用 JDK 17 或 21、Maven 3.9、Node.js 22.12 及以上和 npm。首次构建需要下载依赖。在项目根目录按顺序运行，Maven 会把网页、知识库和建表脚本一起打入 JAR。

```powershell
npm ci --prefix frontend
npm run check --prefix frontend
npm run build --prefix frontend
mvn -B -ntp -f backend/pom.xml clean verify
java -jar backend/target/typeforge-backend-1.0.0.jar
```

打开 [本地课堂](http://127.0.0.1:8080/)，用固定演示账号登录。用户名和密码均为 `111`。所有使用者共享这份演示记录，仅用于本机课堂展示。默认使用 H2 文件库 `.work/group17`，重启后记录保留。

## 课堂演示

1. 在学习首页输入 `PECS`，点击输入框右侧的箭头，查看大纲并进入 G12，点击“记录已读”。
2. 在练习中给 P12 选 A 并提交。查看 0 分解析，点“请导师分析错因”，询问两个 `List<Object>` 形参为什么不合适。
3. 点击“下一步”，导师建议“再练一道”。在题目下点击“换一道题验证”，P21 选 B 得 100 分。再次点击“下一步”，导师建议“看代码示例”。
4. 点击“前往代码”，在 C12 中先填 `extends` 提交，再填 `super` 提交。打开“进度”。从空库开始时，应显示已读 1 节、已练 1 节、作答 4 次、答对 2 次。重复演示时，按时间查看最新四条。点记录里的章节名可回到题目。

## MySQL 和模型配置

课堂联调用独立的 MySQL 8.4 数据库和本地 Qwen3-4B。复现前先在 MySQL 中创建空库，并为应用账号授予该库的 CREATE、REFERENCES、SELECT 和 INSERT 权限。

```sql
CREATE DATABASE typeforge_g17 CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
```

在启动 JAR 的同一 PowerShell 窗口设置环境变量。把地址和模型名换成所用服务的实际值。MySQL 与模型可单独配置。

```powershell
$env:TYPEFORGE_DB_URL = 'jdbc:mysql://127.0.0.1:3306/typeforge_g17'
$env:TYPEFORGE_DB_USER = 'typeforge'
$env:TYPEFORGE_DB_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'MySQL 密码' -AsSecureString)).Password
$env:TYPEFORGE_TUTOR_PROVIDER_URL = 'http://127.0.0.1:18182/v1/chat/completions'
$env:TYPEFORGE_TUTOR_MODEL = 'qwen3-4b-q4'
java -jar backend/target/typeforge-backend-1.0.0.jar
```

如模型要求鉴权，启动前另设 `TYPEFORGE_TUTOR_API_KEY`。模型服务和权重需另行提供。未配置或服务不可用时，导师明确标注“课程原文”及原因。作答由 Java 对照题库判分。模型只解释问题，可能答错，可用例题和编译结果核实。

## 源码与验证

- `frontend/src` 提供 React 页面。Spring Boot 后端在 `backend/src/main/java/io/typeforge`，启动时仅执行 [schema.sql](database/schema.sql) 创建学员、阅读、作答三张表。
- `knowledge/raw` 保存原始 Java 程序与出处。Knowledge.java 从 JSON 构建 16 个知识点、16 份样例、33 道单选和 1 道代码补全，按 BM25 检索。题目带版本，交卷后返回解析。
- 在安装 Python 3.10 以上和 JDK 的环境中运行 `python scripts/verify.py`，检查来源、题号、原稿摘要、固定样例和 G12 的候选写法。10 份样例应编译运行，6 份应编译失败。网页不执行用户提交的代码。
- 研发过程、测试数据、人工智能工具使用及分工见项目报告第四、六至八章。
