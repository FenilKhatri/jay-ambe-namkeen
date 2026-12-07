export interface Area {
  id: string;
  pincode: string;
  locality: string;
  city: string;
  isActive: boolean;
  deliveryChargeOverride: number | null;
  notes: string | null;
}

export const paise = (s: string) => Math.round(Number(s) * 100);
