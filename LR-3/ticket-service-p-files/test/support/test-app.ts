import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../../src/composition-root';
import type { EventPublisher } from '../../src/application/ports';
import { TicketStateMachine } from '../../src/domain/ticket-state-machine';
import { InMemoryEventPublisher } from '../../src/infrastructure/events/in-memory-event-publisher';
import { seedDemoData } from '../../src/infrastructure/sqlite/demo-data';
import { applySchema } from '../../src/infrastructure/sqlite/schema';

export const FIXED_NOW = new Date('2026-12-04T10:00:00.000Z');

interface Options {
  stateMachine?: TicketStateMachine;
  /** Позволяет подставить другой публикатор вокруг InMemoryEventPublisher (проверка LSP). */
  wrapPublisher?: (inner: InMemoryEventPublisher) => EventPublisher;
}

/** Приложение на SQLite в памяти с демо-данными и фиксированными часами. */
export function createTestApp(options: Options = {}) {
  const db = new DatabaseSync(':memory:');
  applySchema(db);
  seedDemoData(db);

  const events = new InMemoryEventPublisher();
  const app = createApp({
    db,
    publisher: options.wrapPublisher ? options.wrapPublisher(events) : events,
    clock: () => FIXED_NOW,
    ...(options.stateMachine ? { stateMachine: options.stateMachine } : {}),
  });

  return {
    db,
    events,
    unitOfWork: app.unitOfWork,
    changeStatus: (ticketId: string, actorId: string, body: unknown) =>
      app.controller.changeStatus({ params: { ticketId }, body, actorId }),
    ticketRow: (ticketId: string) => {
      const row = db.prepare('SELECT status, closed_at FROM tickets WHERE ticket_id = ?').get(ticketId) as unknown as
        | { status: string; closed_at: string | null }
        | undefined;
      return row ? { ...row } : undefined; // обычный объект вместо объекта без прототипа
    },
    workEntryCount: (ticketId: string) =>
      Number(
        (db.prepare('SELECT COUNT(*) AS n FROM work_entries WHERE ticket_id = ?').get(ticketId) as unknown as { n: number }).n,
      ),
  };
}
