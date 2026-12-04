import type { DomainEvent, EventPublisher } from '../../application/ports';

/** Декоратор: пишет событие в журнал и передаёт его настоящему публикатору. */
export class LoggingEventPublisher implements EventPublisher {
  constructor(
    private readonly inner: EventPublisher,
    private readonly log: (line: string) => void = console.log,
  ) {}

  async publish(event: DomainEvent): Promise<void> {
    this.log(`[event] ${event.type} ${JSON.stringify(event)}`);
    await this.inner.publish(event);
  }
}
