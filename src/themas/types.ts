import type {Aflevering, Beeld, Tijdlijn} from '../aflevering.ts';
import type {Grond, GrondLaag} from '../kaart/grond.ts';
import type {GeoBestanden, Getimed} from '../kaart/Kaartobjecten.tsx';
import type {Penseel} from '../kaart/penseel.ts';
import type {Lens} from '../kaart/projectie.ts';
import type {Plan} from '../plan.ts';
import type {Stijl} from '../visuals/stijl.ts';
import type {Themanaam} from './namen.ts';

/** De proefbank bekijkt visuals ook zonder kaart. In een aflevering is de kaart er altijd. */
export type Proefgrond = {grond: 'kaart' | 'neutraal' | 'transparant'; ondertitel: boolean};
/** Wat elk thema krijgt. Alles is al uitgerekend uit de aflevering en de woordtijden, een thema kiest alleen de vorm. */
export type VerhaalProps = {
  aflevering: Aflevering; tijdlijn: Tijdlijn; plan: Plan;
  lens: Lens; geo: GeoBestanden; lagen: GrondLaag[]; grond: Grond; objecten: Getimed[]; uitgelicht: {gebied: string; sterkte: number}[];
  /** Het resultaat van `laad`. */ data: unknown;
  zones: boolean;
  /** Alleen in technische proefbeelden: waarom de camera staat waar hij staat, met de beelden die daarvoor nodig zijn. */ diagnose?: Record<string, Beeld>;
  proef?: Proefgrond;
};
export type Thema = {
  naam: Themanaam;
  omschrijving: string;
  /** Lettertypen in CSS-notatie. De film begint pas als ze geladen zijn. */
  letters: string[];
  /** Kleuren, letters en plek van de visuals boven de kaart. */
  visualstijl: Stijl;
  /** Kleuren en materialen voor alles wat op de kaart beweegt. */
  penseel: Penseel;
  /** Haalt eenmalig eigen kaartdata op, vóór het eerste frame. */
  laad?: (aflevering: Aflevering) => Promise<unknown>;
  /** De hele compositie van een aflevering met werkwijze 3. */
  Verhaal: React.FC<VerhaalProps>;
};
