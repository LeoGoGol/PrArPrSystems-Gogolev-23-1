/** Единственное место, где перечислены статусы заявки (тип, валидация и CHECK в БД строятся из него). */
export const TICKET_STATUSES = [
  'NEW',
  'ASSIGNED',
  'ACCEPTED',
  'IN_PROGRESS',
  'WAITING_PARTS',
  'DONE',
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

export function isTicketStatus(value: unknown): value is TicketStatus {
  return typeof value === 'string' && (TICKET_STATUSES as readonly string[]).includes(value);
}
