import assert from 'node:assert/strict';
import { test } from 'node:test';
import { InvalidTransitionError } from '../src/domain/errors';
import { DEFAULT_TRANSITIONS, TicketStateMachine } from '../src/domain/ticket-state-machine';
import { TICKET_STATUSES } from '../src/domain/ticket-status';

const machine = new TicketStateMachine();

test('допустимые переходы проходят проверку', () => {
  assert.doesNotThrow(() => machine.assertTransition('ACCEPTED', 'IN_PROGRESS'));
  assert.doesNotThrow(() => machine.assertTransition('IN_PROGRESS', 'WAITING_PARTS'));
  assert.doesNotThrow(() => machine.assertTransition('WAITING_PARTS', 'IN_PROGRESS'));
  assert.doesNotThrow(() => machine.assertTransition('IN_PROGRESS', 'DONE'));
});

test('недопустимый переход вызывает InvalidTransitionError', () => {
  assert.throws(() => machine.assertTransition('ACCEPTED', 'DONE'), InvalidTransitionError);
  assert.throws(() => machine.assertTransition('NEW', 'IN_PROGRESS'), InvalidTransitionError);
});

test('из DONE выйти нельзя', () => {
  for (const status of TICKET_STATUSES) {
    assert.equal(machine.canTransition('DONE', status), false);
  }
});

test('OCP: новая таблица переходов меняет поведение без правки класса', () => {
  const fastTrack = new TicketStateMachine({ ...DEFAULT_TRANSITIONS, ACCEPTED: ['IN_PROGRESS', 'DONE'] });
  assert.equal(machine.canTransition('ACCEPTED', 'DONE'), false);
  assert.equal(fastTrack.canTransition('ACCEPTED', 'DONE'), true);
});
