const BASE = import.meta.env.BASE_URL;

export const ILLUSTRATIONS = {
  heroDoctor: `${BASE}illustrations/hero-doctor.webp`,
  careDelivery: `${BASE}illustrations/care-delivery.webp`,
  docEvelyn: `${BASE}illustrations/doc-evelyn.webp`,
  docMarcus: `${BASE}illustrations/doc-marcus.webp`,
  docChloe: `${BASE}illustrations/doc-chloe.webp`,
} as const;

export function getDoctorIllustration(doctorId: string, doctorName?: string): string {
  const key = `${doctorId} ${doctorName ?? ''}`.toLowerCase();
  if (key.includes('marcus') || key.includes('lim')) return ILLUSTRATIONS.docMarcus;
  if (key.includes('chloe') || key.includes('ng')) return ILLUSTRATIONS.docChloe;
  return ILLUSTRATIONS.docEvelyn;
}
