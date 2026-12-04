import { DatabaseSync } from 'node:sqlite';
import { createHttpServer } from './api/http-server';
import { createApp } from './composition-root';
import { InMemoryEventPublisher } from './infrastructure/events/in-memory-event-publisher';
import { LoggingEventPublisher } from './infrastructure/events/logging-event-publisher';
import { DEMO, seedDemoData } from './infrastructure/sqlite/demo-data';
import { applySchema } from './infrastructure/sqlite/schema';

const db = new DatabaseSync(':memory:');
applySchema(db);
seedDemoData(db);

const { controller } = createApp({
  db,
  publisher: new LoggingEventPublisher(new InMemoryEventPublisher()),
});

const port = Number(process.env['PORT'] ?? 3000);
createHttpServer(controller).listen(port, () => {
  console.log(`Ticket Service слушает http://localhost:${port}`);
  console.log('Пример (ACCEPTED → IN_PROGRESS):');
  console.log(
    `curl -X POST http://localhost:${port}/api/tickets/${DEMO.ticketAccepted}/status ` +
      `-H "x-actor-id: ${DEMO.consultantA}" -H "content-type: application/json" ` +
      `-d '{"targetStatus":"IN_PROGRESS"}'`,
  );
});
