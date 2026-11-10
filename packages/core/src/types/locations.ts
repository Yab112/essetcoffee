// Where guest feedback comes from: branches → rooms/areas → tables. Managed in
// Admin → Guest feedback → Locations. Every table has its own QR code
// (/feedback?t=<code>), so a response is tagged with its table, room and
// branch without the guest filling anything in.

export type Branch = {
  id: string;
  name: string;
  nameAm: string | null;
  active: boolean;
  sortOrder: number;
  createdAt: Date;
};

/** A room or area inside a branch (Garden, Upstairs, Terrace…). */
export type BranchArea = {
  id: string;
  branchId: string;
  name: string;
  nameAm: string | null;
  active: boolean;
  sortOrder: number;
  createdAt: Date;
  branch?: Branch;
};

export type BranchTable = {
  id: string;
  areaId: string;
  /** "12", or a name like "Window 3". */
  label: string;
  labelAm: string | null;
  /** In the QR link (/feedback?t=<code>). Random, so tables can't be guessed. */
  code: string;
  active: boolean;
  sortOrder: number;
  createdAt: Date;
  area?: BranchArea;
};
