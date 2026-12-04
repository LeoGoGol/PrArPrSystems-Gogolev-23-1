import type { TicketStatus } from '../domain/ticket-status';

export interface ChangeStatusCommand {
  ticketId: string;
  consultantId: string;
  targetStatus: TicketStatus;
  workSummary?: string | undefined;
}

export interface ChangeStatusResult {
  ticketId: string;
  status: TicketStatus;
  updatedAt: string;
}

/** Единственное, что контроллеру нужно от службы. */
export interface TicketStatusChanger {
  changeStatus(command: ChangeStatusCommand): Promise<ChangeStatusResult>;
}
