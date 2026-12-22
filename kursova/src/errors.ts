export type ErrorCode =
  'not-found' | 'slot-taken' | 'time-conflict' | 'key-reused' | 'email-taken' | 'bad-credentials' | 'bad-request';
export class DomainError extends Error {
  code: ErrorCode;
  constructor(code: ErrorCode) {
    super(code);
    this.code = code;
  }
}
