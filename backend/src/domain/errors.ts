/**
 * A single error type for the whole application so that every layer can signal
 * a failure without knowing how it will be turned into an HTTP response.
 */
export class AppError extends Error {
  constructor(
    readonly statusCode: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
    Error.captureStackTrace?.(this, new.target);
  }
}

/** The request was well formed but the values are not acceptable (400). */
export class ValidationError extends AppError {
  constructor(message: string, details?: unknown) {
    super(400, 'VALIDATION_ERROR', message, details);
  }
}

/** No valid credentials were presented (401). */
export class AuthenticationError extends AppError {
  constructor(message = 'Authentication is required to access this resource.') {
    super(401, 'UNAUTHENTICATED', message);
  }
}

/** The caller is known but not allowed to do this (403). */
export class ForbiddenError extends AppError {
  constructor(message = 'You are not allowed to perform this action.') {
    super(403, 'FORBIDDEN', message);
  }
}

/** The resource does not exist (404). */
export class NotFoundError extends AppError {
  constructor(message: string) {
    super(404, 'NOT_FOUND', message);
  }
}

/** A business rule forbids the change, usually because of current state (409). */
export class ConflictError extends AppError {
  constructor(code: string, message: string, details?: unknown) {
    super(409, code, message, details);
  }
}
