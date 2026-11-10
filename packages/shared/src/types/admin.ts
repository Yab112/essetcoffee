// Shapes the API returns for admin screens.

/** A change waiting for a second person's approval, shown on an editor. */
export type WaitingChange = { id: string; by: string; at: string; mine: boolean };

/** Logo + business name for the admin chrome and sign-in screens. */
export type AdminBrand = { name: string; logo: string; style: "mono" | "original"; logoWidth: number; logoHeight: number };
