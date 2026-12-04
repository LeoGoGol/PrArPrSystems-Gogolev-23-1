import type { DomainEvent, EventPublisher } from '../../application/ports';

/** Складывает события в память. В продакшене вместо него — адаптер BullMQ с тем же портом. */
export class InMemoryEventPublisher implements EventPublisher {
  private readonly published: DomainEvent[] = [];

  async publish(event: DomainEvent): Promise<void> {
    this.published.push(event);
  }

  get events(): readonly DomainEvent[] {
    return this.published;
  }
}
