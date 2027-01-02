/** De maten van de havenkraan in meters. Los van three, zodat de overslag en de tests ermee kunnen rekenen. */
export const HAVENKRAAN = {
  /** Afstand tussen de rails. */ SPOOR: 30,
  /** Reikwijdte vanaf de rail aan de waterkant. */ ARM: 66,
  /** Uitsteek aan de landkant. */ ACHTER: 15,
  /** Hoogte waar de ligger op rust. */ LIGGER: 47,
  /** Halve afstand tussen de benen langs de kade. */ BEEN: 9.6,
  /** Hoogste stand van de onderkant van de grijper. */ HIJS_MAX: 43,
  /** Bovenkant van de onderste dwarsbalk: daar moet een container overheen. */ DREMPEL: 5.1,
} as const;
