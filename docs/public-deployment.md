# 无登录公开部署

## 清单与数据边界

“我的清单”保存在访客浏览器的 `trail-kit-v1` 中，显示偏好另存 `trail-settings-v1`。服务器接收出行条件用于当次计算，不持久化个人清单、勾选状态或访客身份；公共数据库只保存装备百科和规则。

不同设备、浏览器或浏览器配置分别保存；同一配置的同站点标签页共享存储，多人共用该配置会看到同一清单。关闭浏览器后通常可恢复，但清理站点数据、存储被禁用、浏览器回收或退出无痕浏览都可能导致丢失。没有云端恢复、跨设备同步、导入导出或账号。HTTP、HTTPS、不同域名和端口属于不同来源；从开发地址或临时域名切换到正式域名不会迁移清单。[MDN Web Storage](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)

标签页检测到另一页面更新或清除清单后，会显示刷新提示并暂停本页的清单保存、生成和删除。所有清单写入和删除通过同源 Web Locks 互斥锁串行执行，并在锁内核对最近读取的存储值，防止两个标签页同时通过旧值检查。这不提供多人实时协作；手工修改存储或仍运行旧版代码的标签页不遵守新锁，发布后应刷新所有旧标签页。浏览器不支持或不允许 Web Locks 时保留读取与本页临时使用，提示无法保存，不冒险写入或删除。[Web Locks 说明](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)刷新后读取最新记录再继续。显示设置不受清单暂停影响。

## 单服务器配置

采用 Nginx 静态前端 + 同机 Java 17 后端 + MySQL；对外只开放 HTTPS 和 HTTP 重定向入口，后端维持 `127.0.0.1:8080`。不直接运行 Vite 开发服务器，不将 8080 暴露到公网。

1. 在构建机执行 `mvn -f backend/pom.xml package`、`npm --prefix frontend ci`、`npm --prefix frontend run build`。构建需要 Java 17+、Maven 3.9+、Node 22+。
2. 将 JAR 放到 `/srv/hiker-equipment/backend/trail-guide-0.1.0.jar`，前端构建放到 `/srv/hiker-equipment/frontend/dist`。保留上一版 JAR/dist 以便回滚；不要将数据、备份或环境文件放入静态根目录。
3. 创建新的 MySQL 数据库，由数据库运维用户执行 `deploy/mysql-schema.sql`。运行账户只需公共内容表的读取、插入和更新权限；以后更改结构使用单独受控迁移，不依赖应用自动改表。
4. 使用独立、无交互登录的 `trailguide` 服务账户，准备其可写目录 `/var/lib/trail-guide`。应用首次成功读取目录时导入种子；已有目录不会被覆盖。内容维护与备份依照 README 的显式命令执行。
5. 在服务器 `/etc/trail-guide.env` 中设置以下环境变量（此文件不进入仓库，权限 600，并由服务管理器读取）。不在命令行中传入密码或令牌：

```text
DB_URL=jdbc:mysql://<database-host>:3306/<database>
DB_USER=<runtime-database-user>
DB_PASSWORD=<database-password>
ADMIN_TOKEN=<random-secret-at-least-32-characters>
PORT=8080
```

远程 MySQL 的传输加密按数据库服务要求配置到 JDBC URL，不将示例主机替换为私有端点后提交。`ADMIN_TOKEN` 也可不设置，此时后台继续关闭；公开阅读与推荐不受影响。内容维护不是访客登录系统。

6. 参考 `deploy/trail-guide.service.example` 配置 systemd 服务，按实际 Java 路径调整。生产启动参数为 `--spring.profiles.active=production`，数据库变量缺失会启动失败，不会回退到本地 H2。生产配置使用 `ddl-auto=validate`，只检查结构；新数据库必须先应用结构文件。[Spring Boot 数据初始化](https://docs.spring.io/spring-boot/3.5/how-to/data-initialization.html)
7. 将 `deploy/nginx.conf.example` 纳入 Nginx 的 `http {}` 配置，替换 `example.com`、证书路径及前端根目录。证书由部署环境签发和续期；配置中不包含任何真实域名、证书或密钥。
8. 在服务器运行 `nginx -t`，通过后再重载配置。先在预发布环境完成下方检查，再接入正式流量。

## 请求限制、日志与检查

Nginx 示例限制请求体为 1 MiB；推荐接口按客户端 IP 限制为 5 次/秒，允许 20 次突发；管理接口为 1 次/秒、5 次突发。超额返回 429 JSON，前端也能处理代理返回 HTML 的 429。实际值需要结合共享网络用户和流量调整，IP 不是用户身份。[Nginx 限流参数](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)

示例假设 Nginx 直接接收流量。如果前置 CDN 或负载均衡，先配置受信任代理范围和真实客户端地址解析；不可直接信任任意客户端提交的转发头，否则限流会被绕过或所有用户共用限额。

访问日志只记录 IP、时间、方法、路径、状态和耗时，不记录查询参数、正文或 Authorization。Nginx 错误日志及系统日志仍可能包含请求上下文，需限制读取权限、设置留存和轮转，不开启 debug 或请求正文日志。不要在 URL 中携带管理令牌。应用异常堆栈仅供受限运维日志查看，不返回给访客。

上线前检查：

- `curl --fail --silent http://127.0.0.1:8080/api/catalog -o /dev/null` 检查后端与公共数据库可读取；用公开 HTTPS 地址检查完整链路。健康检查应使用 GET、不带管理令牌，设置超时，监测失败率和响应时间。
- 无令牌访问及写入 `/api/admin/catalog` 返回 401，普通 `/api/catalog` 不返回规则草稿；不同条件的并发推荐不串用、不产生会话 Cookie、不改变内容版本。
- 在预发布环境发送超过 1 MiB 的 JSON，确认 413；突发请求推荐接口，确认 429 且前端有可理解提示。不要用管理写接口做压测。
- 观察 5xx、推荐接口延迟、限流率、CPU/堆内存和数据库连接情况；将合成探测放在监控系统，不向浏览器暴露管理凭据。

## 备份与回滚

对公共 MySQL 数据库定期做一致性备份，例如用 `mysqldump --defaults-extra-file=<private-client-config> --single-transaction <database>` 输出到私有备份目录；凭据文件设置为仅备份账户可读，不使用命令行密码。备份账户权限按实际 MySQL 版本和备份选项配置。

备份应包含数据库、部署版本记录及内容维护的私有快照，按内容变更频率制定留存，并保存服务器外的受控副本。先恢复到隔离数据库验证，再安排恢复窗口；不直接覆盖运行中的生产数据库。数据库备份不包含访客浏览器中的清单，清单无法由服务器恢复。

应用回滚切换上一版 JAR 和 dist；涉及结构或内容变更时先验证旧版兼容性，内容回退使用已有版本保护命令，不重置 revision。

## 验证范围与扩容依据

仓库提供 `ConcurrentRecommendationsTest`：H2 内存库预热后，8 个工作线程经 Spring MockMvc 执行 64 次不同条件请求，核对完整结果、唯一装备和共享内容不变，并输出总耗时与 p50/p95。它用于并发正确性与本地回归，不模拟公网、MySQL、Nginx 或真实用户容量。

`CatalogStore.get()` 仍使用同步锁并逐次反序列化目录，当前不增加缓存。正式环境应按预期访问量，使用真实 MySQL 与代理测量响应时间和资源占用；仅在观测到目录读取成为瓶颈时，再引入按内容版本更新的缓存。单机测试不能承诺生产承载人数。

本轮本地验证记录（2026-11-27）：Java 17、Spring MockMvc/H2 的 64 请求探测总耗时约 39.7 ms，p50 3.7 ms、p95 12.4 ms。使用官方 Nginx 1.30.8 临时构建，在回环端口和临时受信任证书下校验示例：配置语法通过，静态页及 API 返回 200，未授权管理读取返回 401，超限 JSON 返回 413，60 次突发请求中 21 次 200、39 次 429；HTTP/HTTPS 访问日志均未包含测试查询参数。测试代理随后停止。未连接真实 MySQL，也未在 Linux 上运行 systemd；这些需在目标预发布环境验收。
