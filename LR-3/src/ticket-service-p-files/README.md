# Ticket Service: срез UC-07 «Вести заявку»

Учебная реализация к ЛР №3 (сквозной срез от HTTP до БД). Подробности и разбор принципов: [`../LAB_3_REPORT.md`](../LAB_3_REPORT.md).

```bash
npm install
npm run typecheck
npm test
npm start
```

Слои: `src/api` (контроллер, HTTP-адаптер), `src/application` (служба и порты), `src/domain` (заявка, автомат статусов), `src/infrastructure` (SQLite, события), `src/composition-root.ts` (сборка).
