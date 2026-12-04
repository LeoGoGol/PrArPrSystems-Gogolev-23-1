import type { TicketStatus } from './ticket-status';

export type DomainErrorCode =
  | 'TICKET_NOT_FOUND'
  | 'NOT_ASSIGNED'
  | 'INVALID_TRANSITION'
  | 'WORK_SUMMARY_INVALID';

/** Базовая ошибка предметной области: верхние слои обрабатывают её по `code`, не зная подклассов. */
export abstract class DomainError extends Error {
  abstract readonly code: DomainErrorCode;
}

export class TicketNotFoundError extends DomainError {
  readonly code = 'TICKET_NOT_FOUND' as const;
  constructor(ticketId: string) {
    super(`Заявка ${ticketId} не найдена`);
  }
}

export class NotAssignedError extends DomainError {
  readonly code = 'NOT_ASSIGNED' as const;
  constructor(ticketId: string, consultantId: string) {
    super(`Заявка ${ticketId} не назначена консультанту ${consultantId}`);
  }
}

export class InvalidTransitionError extends DomainError {
  readonly code = 'INVALID_TRANSITION' as const;
  constructor(from: TicketStatus, to: TicketStatus) {
    super(`Переход ${from} → ${to} недопустим`);
  }
}

export class WorkSummaryInvalidError extends DomainError {
  readonly code = 'WORK_SUMMARY_INVALID' as const;
}
