export const ILLUSTRATIONS = {
  heroDoctor: '/illustrations/hero-doctor.webp',
  careDelivery: '/illustrations/care-delivery.webp',
  docEvelyn: '/illustrations/doc-evelyn.webp',
  docMarcus: '/illustrations/doc-marcus.webp',
  docChloe: '/illustrations/doc-chloe.webp',
} as const;

export function getDoctorIllustration(doctorId: string, doctorName?: string): string {
  const key = `${doctorId} ${doctorName ?? ''}`.toLowerCase();
  if (key.includes('marcus') || key.includes('lim')) return ILLUSTRATIONS.docMarcus;
  if (key.includes('chloe') || key.includes('ng')) return ILLUSTRATIONS.docChloe;
  return ILLUSTRATIONS.docEvelyn;
}
