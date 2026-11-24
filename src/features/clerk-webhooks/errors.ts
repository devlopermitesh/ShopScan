export class InvalidClerkWebhookEventError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidClerkWebhookEventError";
  }
}
