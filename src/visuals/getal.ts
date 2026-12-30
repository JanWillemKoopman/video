/** Hoe een getal eruitziet, overal hetzelfde: op de kaart, in een grafiek en in een kerncijfer. */
export const toon = (n: number, m: {voor?: string; na?: string; decimalen?: number} = {}) => `${n < 0 ? '−' : ''}${m.voor ?? ''}${Math.abs(n).toLocaleString('en-US', {minimumFractionDigits: m.decimalen ?? 0, maximumFractionDigits: m.decimalen ?? 0})}${m.na ?? ''}`;
