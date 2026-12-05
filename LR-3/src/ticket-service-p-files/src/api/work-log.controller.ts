import type { TicketStatusChanger } from '../application/change-status';
import { DomainError } from '../domain/errors';
import { isTicketStatus, type TicketStatus } from '../domain/ticket-status';
import type { HttpRequest, HttpResponse } from './http';
import { HTTP_STATUS_BY_ERROR } from './http-status-by-error';

type ParsedBody =
  | { ok: true; targetStatus: TicketStatus; workSummary: string | undefined }
  | { ok: false; message: string };

function parseBody(body: unknown): ParsedBody {
  if (typeof body !== 'object' || body === null) {
    return { ok: false, message: 'Тело запроса должно быть JSON-объектом' };
  }
  const { targetStatus, workSummary } = body as Record<string, unknown>;
  if (!isTicketStatus(targetStatus)) {
    return { ok: false, message: 'Поле targetStatus отсутствует или содержит неизвестный статус' };
  }
  if (workSummary !== undefined && typeof workSummary !== 'string') {
    return { ok: false, message: 'Поле workSummary должно быть строкой' };
  }
  return { ok: true, targetStatus, workSummary };
}

/** POST /api/tickets/:ticketId/status — только HTTP: разбор запроса и перевод ошибок в коды ответа. */
export class WorkLogController {
  constructor(private readonly statusChanger: TicketStatusChanger) {}

  async changeStatus(request: HttpRequest): Promise<HttpResponse> {
    const parsed = parseBody(request.body);
    if (!parsed.ok) {
      return { status: 400, body: { code: 'BAD_REQUEST', message: parsed.message } };
    }

    try {
      const result = await this.statusChanger.changeStatus({
        ticketId: request.params['ticketId'] ?? '',
        consultantId: request.actorId,
        targetStatus: parsed.targetStatus,
        workSummary: parsed.workSummary,
      });
      return { status: 200, body: result };
    } catch (error) {
      if (error instanceof DomainError) {
        return {
          status: HTTP_STATUS_BY_ERROR[error.code],
          body: { code: error.code, message: error.message },
        };
      }
      throw error;
    }
  }
}
