export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (s, m) => { throw new HttpError(s, m); };
