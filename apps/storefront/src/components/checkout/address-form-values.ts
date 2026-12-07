import type { z } from 'zod';
import type { AddressDTO, addressInputSchema } from '@jan/shared';

export type FormIn = z.input<typeof addressInputSchema>;
export type FormOut = z.output<typeof addressInputSchema>;

export type Serviceability =
  { state: 'idle' | 'checking' } | { state: 'ok'; localities: string[] } | { state: 'no' };

// Only schema fields: the schema is strict, so DTO extras (id, serviceable) would fail validation silently.
export function toFormValues(initial?: AddressDTO | null): Partial<FormIn> {
  return initial
    ? {
        label: initial.label,
        fullName: initial.fullName,
        phone: initial.phone,
        whatsapp: initial.whatsapp ?? '',
        line1: initial.line1,
        line2: initial.line2 ?? '',
        area: initial.area,
        city: initial.city,
        state: initial.state,
        pincode: initial.pincode,
        landmark: initial.landmark ?? '',
        location: initial.location,
        isDefault: initial.isDefault,
      }
    : { label: 'Home', state: 'Gujarat', isDefault: false, location: null };
}
