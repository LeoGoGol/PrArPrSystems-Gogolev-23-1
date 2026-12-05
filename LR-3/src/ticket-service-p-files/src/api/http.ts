export interface HttpRequest {
  params: Readonly<Record<string, string>>;
  body: unknown;
  /** Идентификатор консультанта из проверенного токена (проверяют API Gateway и Identity Service). */
  actorId: string;
}

export interface HttpResponse {
  status: number;
  body: unknown;
}
