import { NotAssignedError } from './errors';
import type { TicketStatus } from './ticket-status';

export interface TicketSnapshot {
  id: string;
  customerId: string;
  consultantId: string | null;
  status: TicketStatus;
  updatedAt: Date;
  closedAt: Date | null;
}

/** Заявка с точки зрения UC-07: знает, кому назначена, и умеет менять статус. */
export class Ticket {
  private constructor(private readonly state: TicketSnapshot) {}

  static restore(snapshot: TicketSnapshot): Ticket {
    return new Ticket({ ...snapshot });
  }

  get id(): string {
    return this.state.id;
  }

  get customerId(): string {
    return this.state.customerId;
  }

  get status(): TicketStatus {
    return this.state.status;
  }

  assertAssignedTo(consultantId: string): void {
    if (this.state.consultantId !== consultantId) {
      throw new NotAssignedError(this.state.id, consultantId);
    }
  }

  /** Допустимость перехода проверяет TicketStateMachine; здесь только применение результата. */
  moveTo(status: TicketStatus, now: Date): void {
    this.state.status = status;
    this.state.updatedAt = now;
    this.state.closedAt = status === 'DONE' ? now : null;
  }

  toSnapshot(): TicketSnapshot {
    return { ...this.state };
  }
}
