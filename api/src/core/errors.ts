// Errors the RPC layer turns into HTTP answers. `digest` marks them as control
// flow, so action code that turns ordinary errors into form messages lets
// them through (the same check it used for Next's redirect errors).

export class ApiError extends Error {
  digest = "API_ERROR";
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class RedirectSignal extends Error {
  digest = "API_REDIRECT";
  constructor(public to: string) {
    super(`Redirect to ${to}`);
    this.name = "RedirectSignal";
  }
}

/** Tells the admin to go to `to` (after sign-in, sign-out, …). */
export function redirect(to: string): never {
  throw new RedirectSignal(to);
}

export const signedOut = () => new ApiError(401, "signed_out", "Your session has ended. Sign in again.");
export const notFound = (what = "That item") => new ApiError(404, "not_found", `${what} was not found.`);
