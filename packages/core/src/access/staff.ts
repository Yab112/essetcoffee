// The signed-in staff member and permission helpers, shared by the API (which
// decides) and the admin (which shows or hides controls).

export type Staff = {
  id: string;
  name: string;
  email: string;
  sessionId: string;
  permissions: string[];
  roleNames: string[];
  isOwner: boolean;
  mustChangePassword: boolean;
};

export const can = (staff: Pick<Staff, "permissions"> | null, perm: string) => !!staff?.permissions.includes(perm);

export class AccessError extends Error {
  constructor(message = "You don’t have permission to do that.") {
    super(message);
    this.name = "AccessError";
  }
}

export const PASSWORD_RULE = "At least 10 characters.";
export const passwordProblem = (pw: string) => (pw.length < 10 ? "Use at least 10 characters." : pw.length > 200 ? "That password is too long." : null);
