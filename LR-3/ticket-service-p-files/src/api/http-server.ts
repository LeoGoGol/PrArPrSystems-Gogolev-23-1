import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { HttpResponse } from './http';
import type { WorkLogController } from './work-log.controller';

const STATUS_ROUTE = /^\/api\/tickets\/([^/]+)\/status$/;

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  return text === '' ? undefined : JSON.parse(text);
}

/** Тонкий адаптер Node HTTP → контроллер. В продакшене эту роль выполняет NestJS. */
export function createHttpServer(controller: WorkLogController): Server {
  return createServer(async (request, response) => {
    const send = ({ status, body }: HttpResponse): void => {
      response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(body));
    };

    try {
      const match = STATUS_ROUTE.exec(request.url ?? '');
      if (request.method !== 'POST' || !match) {
        return send({ status: 404, body: { code: 'NOT_FOUND' } });
      }
      // Заголовок-заменитель токена: в системе актора определяют API Gateway и Identity Service.
      const actorId = request.headers['x-actor-id'];
      if (typeof actorId !== 'string' || actorId === '') {
        return send({ status: 401, body: { code: 'UNAUTHORIZED' } });
      }
      let body: unknown;
      try {
        body = await readJson(request);
      } catch {
        return send({ status: 400, body: { code: 'BAD_REQUEST', message: 'Некорректный JSON' } });
      }
      return send(await controller.changeStatus({ params: { ticketId: match[1] ?? '' }, body, actorId }));
    } catch (error) {
      console.error(error);
      return send({ status: 500, body: { code: 'INTERNAL_ERROR' } });
    }
  });
}
