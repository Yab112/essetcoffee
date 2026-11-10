/** Absolute address of a page on the public website (the admin runs on its own domain). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const siteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
