import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_TRANSITIONS, TicketStateMachine } from '../src/domain/ticket-state-machine';
import { DEMO } from '../src/infrastructure/sqlite/demo-data';
import { LoggingEventPublisher } from '../src/infrastructure/events/logging-event-publisher';
import { createTestApp, FIXED_NOW } from './support/test-app';

const SUMMARY = 'Заменён SSD, переустановлена ОС';

test('основной поток: IN_PROGRESS → DONE с описанием работ', async () => {
  const app = createTestApp();

  const response = await app.changeStatus(DEMO.ticketInProgress, DEMO.consultantA, {
    targetStatus: 'DONE',
    workSummary: SUMMARY,
  });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    ticketId: DEMO.ticketInProgress,
    status: 'DONE',
    updatedAt: FIXED_NOW.toISOString(),
  });
  assert.deepEqual(app.ticketRow(DEMO.ticketInProgress), {
    status: 'DONE',
    closed_at: FIXED_NOW.toISOString(),
  });
  assert.equal(app.workEntryCount(DEMO.ticketInProgress), 1);
  assert.equal(app.events.events.length, 1);
  assert.deepEqual(app.events.events[0], {
    type: 'TicketStatusChanged',
    ticketId: DEMO.ticketInProgress,
    from: 'IN_PROGRESS',
    to: 'DONE',
    changedBy: DEMO.consultantA,
    occurredAt: FIXED_NOW.toISOString(),
  });
});

test('необязательное описание сохраняется и при промежуточном статусе', async () => {
  const app = createTestApp();

  const response = await app.changeStatus(DEMO.ticketInProgress, DEMO.consultantA, {
    targetStatus: 'WAITING_PARTS',
    workSummary: 'Заказан аккумулятор',
  });

  assert.equal(response.status, 200);
  assert.equal(app.ticketRow(DEMO.ticketInProgress)?.closed_at, null);
  assert.equal(app.workEntryCount(DEMO.ticketInProgress), 1);
});

test('alt: заявка не найдена → 404', async () => {
  const app = createTestApp();
  const response = await app.changeStatus('00000000-0000-4000-8000-00000000ffff', DEMO.consultantA, {
    targetStatus: 'IN_PROGRESS',
  });
  assert.equal(response.status, 404);
  assert.equal(app.events.events.length, 0);
});

test('alt: заявка назначена другому консультанту → 403', async () => {
  const app = createTestApp();
  const response = await app.changeStatus(DEMO.ticketInProgress, DEMO.consultantB, {
    targetStatus: 'DONE',
    workSummary: SUMMARY,
  });
  assert.equal(response.status, 403);
  assert.equal(app.ticketRow(DEMO.ticketInProgress)?.status, 'IN_PROGRESS');
});

test('alt: недопустимый переход ACCEPTED → DONE → 409, данные не меняются', async () => {
  const app = createTestApp();
  const response = await app.changeStatus(DEMO.ticketAccepted, DEMO.consultantA, {
    targetStatus: 'DONE',
    workSummary: SUMMARY,
  });
  assert.equal(response.status, 409);
  assert.equal(app.ticketRow(DEMO.ticketAccepted)?.status, 'ACCEPTED');
  assert.equal(app.workEntryCount(DEMO.ticketAccepted), 0);
  assert.equal(app.events.events.length, 0);
});

test('alt: завершение без описания работ → 422, статус не меняется', async () => {
  const app = createTestApp();
  const response = await app.changeStatus(DEMO.ticketInProgress, DEMO.consultantA, {
    targetStatus: 'DONE',
    workSummary: '   ',
  });
  assert.equal(response.status, 422);
  assert.equal(app.ticketRow(DEMO.ticketInProgress)?.status, 'IN_PROGRESS');
});

test('некорректное тело запроса → 400', async () => {
  const app = createTestApp();
  for (const body of [undefined, 'DONE', {}, { targetStatus: 'FLYING' }, { targetStatus: 'DONE', workSummary: 5 }]) {
    const response = await app.changeStatus(DEMO.ticketInProgress, DEMO.consultantA, body);
    assert.equal(response.status, 400);
  }
});

test('параллельные запросы: проходит один, второй получает 409', async () => {
  const app = createTestApp();
  const body = { targetStatus: 'DONE', workSummary: SUMMARY };

  const responses = await Promise.all([
    app.changeStatus(DEMO.ticketInProgress, DEMO.consultantA, body),
    app.changeStatus(DEMO.ticketInProgress, DEMO.consultantA, body),
  ]);

  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  assert.equal(app.workEntryCount(DEMO.ticketInProgress), 1);
});

test('транзакция: сбой после сохранения откатывает изменения', async () => {
  const app = createTestApp();

  await assert.rejects(
    app.unitOfWork.run(async ({ tickets }) => {
      const ticket = await tickets.findById(DEMO.ticketInProgress);
      ticket?.moveTo('DONE', FIXED_NOW);
      if (ticket) await tickets.save(ticket);
      throw new Error('сбой посередине');
    }),
    /сбой посередине/,
  );

  assert.equal(app.ticketRow(DEMO.ticketInProgress)?.status, 'IN_PROGRESS');
});

test('OCP: служба работает с другой таблицей переходов без изменений', async () => {
  const fastTrack = new TicketStateMachine({ ...DEFAULT_TRANSITIONS, ACCEPTED: ['IN_PROGRESS', 'DONE'] });
  const app = createTestApp({ stateMachine: fastTrack });
  const response = await app.changeStatus(DEMO.ticketAccepted, DEMO.consultantA, {
    targetStatus: 'DONE',
    workSummary: SUMMARY,
  });
  assert.equal(response.status, 200);
});

test('LSP: любой EventPublisher подставляется вместо другого', async () => {
  const logged: string[] = [];
  const app = createTestApp({
    wrapPublisher: (inner) => new LoggingEventPublisher(inner, (line) => logged.push(line)),
  });

  const response = await app.changeStatus(DEMO.ticketInProgress, DEMO.consultantA, {
    targetStatus: 'DONE',
    workSummary: SUMMARY,
  });

  assert.equal(response.status, 200);
  assert.equal(app.events.events.length, 1);
  assert.equal(logged.length, 1);
});
