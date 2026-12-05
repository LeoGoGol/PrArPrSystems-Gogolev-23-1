import { InvalidTransitionError } from './errors';
import type { TicketStatus } from './ticket-status';

export type TransitionTable = Readonly<Record<TicketStatus, readonly TicketStatus[]>>;

/**
 * Допустимые переходы статусов. Это данные, а не код:
 * новый переход добавляется строкой в таблицу без изменения логики.
 * Тип Record<TicketStatus, …> заставляет описать каждый статус (проверка на этапе компиляции).
 */
export const DEFAULT_TRANSITIONS: TransitionTable = {
  NEW: ['ASSIGNED'],
  ASSIGNED: ['ACCEPTED', 'NEW'], // NEW — возврат в очередь при отказе (Routing Service)
  ACCEPTED: ['IN_PROGRESS'],
  IN_PROGRESS: ['WAITING_PARTS', 'DONE'],
  WAITING_PARTS: ['IN_PROGRESS'],
  DONE: [],
};

export class TicketStateMachine {
  constructor(private readonly table: TransitionTable = DEFAULT_TRANSITIONS) {}

  canTransition(from: TicketStatus, to: TicketStatus): boolean {
    return this.table[from].includes(to);
  }

  assertTransition(from: TicketStatus, to: TicketStatus): void {
    if (!this.canTransition(from, to)) {
      throw new InvalidTransitionError(from, to);
    }
  }
}
