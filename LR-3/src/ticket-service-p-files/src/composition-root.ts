import type { DatabaseSync } from 'node:sqlite';
import { WorkLogController } from './api/work-log.controller';
import type { Clock, EventPublisher } from './application/ports';
import { WorkLogService } from './application/work-log.service';
import { TicketStateMachine } from './domain/ticket-state-machine';
import { SqliteUnitOfWork } from './infrastructure/sqlite/sqlite-unit-of-work';

export interface AppOptions {
  db: DatabaseSync;
  publisher: EventPublisher;
  clock?: Clock;
  stateMachine?: TicketStateMachine;
}

/** Единственное место, где конкретные классы связываются друг с другом. */
export function createApp({ db, publisher, clock, stateMachine }: AppOptions) {
  const unitOfWork = new SqliteUnitOfWork(db);
  const service = new WorkLogService(unitOfWork, stateMachine ?? new TicketStateMachine(), publisher, clock);
  return { controller: new WorkLogController(service), unitOfWork };
}
