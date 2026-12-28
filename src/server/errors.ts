/** An error whose message is written for the user and safe to display. */
export class UserError extends Error {}

export class NotFoundError extends UserError {
  constructor() {
    super("Cet élément n’existe plus. Rechargez la page.");
  }
}
