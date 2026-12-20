export type ErrorCode =
  | "AUTH_REQUIRED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "RESOURCE_NOT_FOUND"
  | "INVITATION_EXPIRED"
  | "INVITATION_INVALID"
  | "INVITATION_REVOKED"
  | "BOX_FULL"
  | "NO_AVAILABLE_WISH"
  | "ACTIVE_WISH_EXISTS"
  | "INVALID_STATE_TRANSITION"
  | "IDEMPOTENCY_CONFLICT"
  | "RATE_LIMITED"
  | "CONFLICT"
  | "MOCK_PAYMENT_DISABLED"
  | "INTERNAL_ERROR";

const STATUS: Record<ErrorCode, number> = {
  AUTH_REQUIRED: 401,
  FORBIDDEN: 403,
  VALIDATION_ERROR: 422,
  RESOURCE_NOT_FOUND: 404,
  INVITATION_EXPIRED: 410,
  INVITATION_INVALID: 404,
  INVITATION_REVOKED: 410,
  BOX_FULL: 409,
  NO_AVAILABLE_WISH: 409,
  ACTIVE_WISH_EXISTS: 409,
  INVALID_STATE_TRANSITION: 409,
  IDEMPOTENCY_CONFLICT: 409,
  RATE_LIMITED: 429,
  CONFLICT: 409,
  MOCK_PAYMENT_DISABLED: 403,
  INTERNAL_ERROR: 500,
};

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string, status?: number) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status ?? STATUS[code];
  }
}

export function fail(code: ErrorCode, message: string, status?: number): never {
  throw new AppError(code, message, status);
}
