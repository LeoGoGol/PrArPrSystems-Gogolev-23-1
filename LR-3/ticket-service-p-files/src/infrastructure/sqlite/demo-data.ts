import type { DatabaseSync } from 'node:sqlite';

/** Демонстрационные данные для запуска и тестов (одни и те же в обоих случаях). */
export const DEMO = {
  consultantA: '00000000-0000-4000-8000-0000000000a1',
  consultantB: '00000000-0000-4000-8000-0000000000b2',
  ticketAccepted: '00000000-0000-4000-8000-0000000000c1',
  ticketInProgress: '00000000-0000-4000-8000-0000000000c2',
  ticketNew: '00000000-0000-4000-8000-0000000000c3',
  customer: '00000000-0000-4000-8000-0000000000d1',
  store: '00000000-0000-4000-8000-0000000000e1',
} as const;

export function seedDemoData(db: DatabaseSync): void {
  const at = '2026-12-04T08:00:00.000Z';
  db.prepare('INSERT INTO stores VALUES (?, ?, ?, ?, ?, ?)').run(
    DEMO.store, 'Магазин на Тверской', 'Москва', 'ул. Тверская, 1', 55.7558, 37.6176,
  );
  db.prepare('INSERT INTO skills VALUES (?, ?, ?)').run(1, 'LAPTOP_REPAIR', 'Ремонт ноутбуков');
  db.prepare('INSERT INTO customers VALUES (?, ?, ?, ?, ?)').run(
    DEMO.customer, '+79990001122', null, 'Иван Петров', at,
  );
  const insertConsultant = db.prepare('INSERT INTO consultants VALUES (?, ?, ?, ?, ?, ?)');
  insertConsultant.run(DEMO.consultantA, DEMO.store, 'Анна Смирнова', '+79991110001', 'BUSY', at);
  insertConsultant.run(DEMO.consultantB, DEMO.store, 'Олег Орлов', '+79991110002', 'AVAILABLE', at);

  const insertTicket = db.prepare(
    `INSERT INTO tickets (ticket_id, customer_id, store_id, required_skill_id, consultant_id,
                          device_type, description, status, created_at, updated_at)
     VALUES (?, ?, ?, 1, ?, 'Ноутбук', 'Не включается', ?, ?, ?)`,
  );
  insertTicket.run(DEMO.ticketAccepted, DEMO.customer, DEMO.store, DEMO.consultantA, 'ACCEPTED', at, at);
  insertTicket.run(DEMO.ticketInProgress, DEMO.customer, DEMO.store, DEMO.consultantA, 'IN_PROGRESS', at, at);
  insertTicket.run(DEMO.ticketNew, DEMO.customer, DEMO.store, null, 'NEW', at, at);
}
