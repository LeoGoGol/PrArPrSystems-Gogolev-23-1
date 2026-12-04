import type { Ticket } from '../domain/ticket';
import type { TicketStatus } from '../domain/ticket-status';

/** Порты: узкие интерфейсы, нужные службе. Реализации живут в infrastructure. */

export interface TicketRepository {
  findById(ticketId: string): Promise<Ticket | null>;
  save(ticket: Ticket): Promise<void>;
}

export interface NewWorkEntry {
  ticketId: string;
  consultantId: string;
  summary: string;
  createdAt: Date;
}

export interface CustomerRecordRepository {
  addWorkEntry(entry: NewWorkEntry): Promise<void>;
}

export interface TicketStatusChanged {
  type: 'TicketStatusChanged';
  ticketId: string;
  from: TicketStatus;
  to: TicketStatus;
  changedBy: string;
  occurredAt: string;
}

export type DomainEvent = TicketStatusChanged;

export interface EventPublisher {
  publish(event: DomainEvent): Promise<void>;
}

export interface Repositories {
  tickets: TicketRepository;
  customerRecords: CustomerRecordRepository;
}

/** Выполняет работу в одной транзакции: либо сохранено всё, либо ничего. */
export interface UnitOfWork {
  run<T>(work: (repositories: Repositories) => Promise<T>): Promise<T>;
}

export type Clock = () => Date;
