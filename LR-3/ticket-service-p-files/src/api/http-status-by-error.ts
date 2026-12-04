import type { DomainErrorCode } from '../domain/errors';

/** Новая доменная ошибка = новая строка здесь (тип Record не даст забыть). */
export const HTTP_STATUS_BY_ERROR: Readonly<Record<DomainErrorCode, number>> = {
  TICKET_NOT_FOUND: 404,
  NOT_ASSIGNED: 403,
  INVALID_TRANSITION: 409,
  WORK_SUMMARY_INVALID: 422,
};
