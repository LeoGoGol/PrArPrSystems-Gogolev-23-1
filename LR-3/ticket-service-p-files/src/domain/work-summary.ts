import { WorkSummaryInvalidError } from './errors';

export const MAX_WORK_SUMMARY_LENGTH = 2000;

/** Описание выполненных работ: обязательно при завершении заявки, иначе необязательно. */
export class WorkSummary {
  private constructor(readonly text: string) {}

  static of(raw: string | undefined, required: boolean): WorkSummary | null {
    const text = raw?.trim() ?? '';
    if (text === '') {
      if (required) {
        throw new WorkSummaryInvalidError('Для завершения заявки опишите выполненные работы');
      }
      return null;
    }
    if (text.length > MAX_WORK_SUMMARY_LENGTH) {
      throw new WorkSummaryInvalidError(`Описание работ длиннее ${MAX_WORK_SUMMARY_LENGTH} символов`);
    }
    return new WorkSummary(text);
  }
}
