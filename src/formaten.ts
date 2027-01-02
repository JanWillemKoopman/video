import nieuws from '../config/format.json' with {type: 'json'};
import uitleg from '../config/explainer.json' with {type: 'json'};

/**
 * De twee vaste formats naast elkaar. The World This Week staat in config/format.json, The World Explained in config/explainer.json.
 * Ze delen dezelfde velden, dus alles wat een format leest werkt voor allebei. De versies van de explainer beginnen bij 101. Zo kunnen
 * beide formats los van elkaar doornummeren en blijft elke regel "vanaf versie 3" ook voor een explainer gelden.
 */
export const UITLEG_VANAF = 101;
/** Is dit een explainer? Alleen het versienummer beslist, dus ook een halve aflevering zonder inhoud hoort meteen bij het goede format. */
export const isUitleg = (a: {formaat?: number}): boolean => (a.formaat ?? 0) >= UITLEG_VANAF;
type Uitlegrij = (typeof uitleg.uitleg)[number];
/** Wat alleen een explainer kent. */
export type Uitlegformaat = Pick<Uitlegrij, 'hoofdstukken' | 'wens' | 'versie' | 'spraakPerZin'> & {omvang: Record<Omvang, number[]>; overgang: {adem: number}; openingen: Record<string, {stem: number}>; beeld: {perAard: Record<Aard, number[]>}};
export const OMVANG = ['eenvoudig', 'gemiddeld', 'complex'] as const;
export type Omvang = (typeof OMVANG)[number];
/** Waar het onderwerp om draait. Dat bepaalt hoeveel echt beeld er te verwachten is en hoeveel de kaart kan vertellen. */
export const AARD = ['gebeurtenis', 'ontwikkeling', 'proces'] as const;
export type Aard = (typeof AARD)[number];
export const uitlegformaat = (versie: number | undefined): Uitlegformaat | undefined => uitleg.uitleg.find((f) => f.versie === versie);

type Nieuwsrij = (typeof nieuws.wereld)[number];
/** Alle versies van beide formats. Een explainer heeft geen vast aantal berichten, want zijn hoofdstukken volgen uit het verhaal. */
export const RIJEN = [...nieuws.wereld, ...(uitleg.uitleg as unknown as Nieuwsrij[])];
export const NIEUWSTE_UITLEG = RIJEN.at(-1)!;
