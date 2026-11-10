"use client";

import { createContext, useContext } from "react";

// The signed-in person's permissions, provided by the admin shell, so client
// pieces can hide or disable what the server would refuse anyway.

const PermissionsContext = createContext<string[] | null>(null);

export const PermissionsProvider = PermissionsContext.Provider;

/** True when the signed-in person holds `perm`. Outside the shell (unknown), assumes yes; the server still checks. */
export function useCan(perm: string) {
  const perms = useContext(PermissionsContext);
  return perms === null || perms.includes(perm);
}
