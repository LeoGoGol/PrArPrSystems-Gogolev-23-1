import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { CustomerRecordRepository, NewWorkEntry } from '../../application/ports';

/** Запись работ в карточку клиента: история клиента — это work_entries его заявок. */
export class SqliteCustomerRecordRepository implements CustomerRecordRepository {
  constructor(private readonly db: DatabaseSync) {}

  async addWorkEntry(entry: NewWorkEntry): Promise<void> {
    this.db
      .prepare(
        `INSERT INTO work_entries (work_entry_id, ticket_id, consultant_id, summary, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(randomUUID(), entry.ticketId, entry.consultantId, entry.summary, entry.createdAt.toISOString());
  }
}
