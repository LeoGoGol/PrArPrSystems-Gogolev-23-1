import type { DatabaseSync } from 'node:sqlite';
import type { Repositories, UnitOfWork } from '../../application/ports';
import { SqliteCustomerRecordRepository } from './sqlite-customer-record.repository';
import { SqliteTicketRepository } from './sqlite-ticket.repository';

/**
 * Транзакция на одном соединении SQLite. Запуски выстраиваются в очередь,
 * чтобы транзакции параллельных запросов не перемешивались на общем соединении.
 */
export class SqliteUnitOfWork implements UnitOfWork {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly db: DatabaseSync) {}

  run<T>(work: (repositories: Repositories) => Promise<T>): Promise<T> {
    const result = this.queue.then(() => this.runInTransaction(work));
    this.queue = result.catch(() => undefined);
    return result;
  }

  private async runInTransaction<T>(work: (repositories: Repositories) => Promise<T>): Promise<T> {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const value = await work({
        tickets: new SqliteTicketRepository(this.db),
        customerRecords: new SqliteCustomerRecordRepository(this.db),
      });
      this.db.exec('COMMIT');
      return value;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
}
