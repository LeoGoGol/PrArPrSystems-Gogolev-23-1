import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';
import { createHttpServer } from '../src/api/http-server';
import { WorkLogController } from '../src/api/work-log.controller';
import { DEMO } from '../src/infrastructure/sqlite/demo-data';
import { createApp } from '../src/composition-root';
import { InMemoryEventPublisher } from '../src/infrastructure/events/in-memory-event-publisher';
import { DatabaseSync } from 'node:sqlite';
import { applySchema } from '../src/infrastructure/sqlite/schema';
import { seedDemoData } from '../src/infrastructure/sqlite/demo-data';

const db = new DatabaseSync(':memory:');
applySchema(db);
seedDemoData(db);
const { controller } = createApp({ db, publisher: new InMemoryEventPublisher() });
const server = createHttpServer(controller satisfies WorkLogController);
let baseUrl = '';

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => server.close());

const post = (ticketId: string, headers: Record<string, string>, body: string) =>
  fetch(`${baseUrl}/api/tickets/${ticketId}/status`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  });

test('HTTP: полный цикл запроса возвращает 200 и новый статус', async () => {
  const response = await post(
    DEMO.ticketAccepted,
    { 'x-actor-id': DEMO.consultantA },
    JSON.stringify({ targetStatus: 'IN_PROGRESS' }),
  );
  assert.equal(response.status, 200);
  assert.equal(((await response.json()) as { status: string }).status, 'IN_PROGRESS');
});

test('HTTP: без идентификатора актора → 401', async () => {
  const response = await post(DEMO.ticketAccepted, {}, JSON.stringify({ targetStatus: 'IN_PROGRESS' }));
  assert.equal(response.status, 401);
});

test('HTTP: невалидный JSON → 400, неизвестный маршрут → 404', async () => {
  const bad = await post(DEMO.ticketAccepted, { 'x-actor-id': DEMO.consultantA }, '{oops');
  assert.equal(bad.status, 400);
  const unknown = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(unknown.status, 404);
});
