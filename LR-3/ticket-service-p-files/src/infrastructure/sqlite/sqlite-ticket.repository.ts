import type { DatabaseSync } from 'node:sqlite';
import type { TicketRepository } from '../../application/ports';
import { Ticket } from '../../domain/ticket';
import { isTicketStatus } from '../../domain/ticket-status';

interface TicketRow {
  ticket_id: string;
  customer_id: string;
  consultant_id: string | null;
  status: string;
  updated_at: string;
  closed_at: string | null;
}

export class SqliteTicketRepository implements TicketRepository {
  constructor(private readonly db: DatabaseSync) {}

  async findById(ticketId: string): Promise<Ticket | null> {
    const row = this.db
      .prepare(
        `SELECT ticket_id, customer_id, consultant_id, status, updated_at, closed_at
           FROM tickets WHERE ticket_id = ?`,
      )
      .get(ticketId) as unknown as TicketRow | undefined;
    if (!row) return null;
    if (!isTicketStatus(row.status)) {
      throw new Error(`В БД неизвестный статус заявки: ${row.status}`);
    }
    return Ticket.restore({
      id: row.ticket_id,
      customerId: row.customer_id,
      consultantId: row.consultant_id,
      status: row.status,
      updatedAt: new Date(row.updated_at),
      closedAt: row.closed_at ? new Date(row.closed_at) : null,
    });
  }

  async save(ticket: Ticket): Promise<void> {
    const snapshot = ticket.toSnapshot();
    this.db
      .prepare('UPDATE tickets SET status = ?, updated_at = ?, closed_at = ? WHERE ticket_id = ?')
      .run(
        snapshot.status,
        snapshot.updatedAt.toISOString(),
        snapshot.closedAt ? snapshot.closedAt.toISOString() : null,
        snapshot.id,
      );
  }
}
