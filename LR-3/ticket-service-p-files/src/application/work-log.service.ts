import { TicketNotFoundError } from '../domain/errors';
import type { TicketStateMachine } from '../domain/ticket-state-machine';
import { WorkSummary } from '../domain/work-summary';
import type {
  ChangeStatusCommand,
  ChangeStatusResult,
  TicketStatusChanger,
} from './change-status';
import type { Clock, EventPublisher, UnitOfWork } from './ports';

/** UC-07 [FR-07] + UC-08 [FR-08]: смена статуса заявки и запись работ в карточку клиента. */
export class WorkLogService implements TicketStatusChanger {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly stateMachine: TicketStateMachine,
    private readonly events: EventPublisher,
    private readonly clock: Clock = () => new Date(),
  ) {}

  async changeStatus(command: ChangeStatusCommand): Promise<ChangeStatusResult> {
    const now = this.clock();

    const { ticket, previousStatus } = await this.unitOfWork.run(
      async ({ tickets, customerRecords }) => {
        const found = await tickets.findById(command.ticketId);
        if (!found) throw new TicketNotFoundError(command.ticketId);

        found.assertAssignedTo(command.consultantId);
        this.stateMachine.assertTransition(found.status, command.targetStatus);
        const summary = WorkSummary.of(command.workSummary, command.targetStatus === 'DONE');

        const previous = found.status;
        found.moveTo(command.targetStatus, now);
        await tickets.save(found);
        if (summary) {
          await customerRecords.addWorkEntry({
            ticketId: found.id,
            consultantId: command.consultantId,
            summary: summary.text,
            createdAt: now,
          });
        }
        return { ticket: found, previousStatus: previous };
      },
    );

    // Публикация после коммита: сбой очереди не откатывает уже сохранённую смену статуса.
    await this.events.publish({
      type: 'TicketStatusChanged',
      ticketId: ticket.id,
      from: previousStatus,
      to: ticket.status,
      changedBy: command.consultantId,
      occurredAt: now.toISOString(),
    });

    return { ticketId: ticket.id, status: ticket.status, updatedAt: now.toISOString() };
  }
}
