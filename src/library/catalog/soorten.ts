/** Wat de catalogus over een onderdeel vastlegt. Alles hier is gebouwd, tenzij `waar` iets anders zegt. */
export type Status = 'experimental' | 'review' | 'approved' | 'deprecated';
export type Categorie = 'maritime' | 'aviation' | 'vehicles' | 'energy' | 'infrastructure' | 'industry' | 'buildings' | 'economy' | 'technology' | 'people' | 'nature' | 'military' | 'geography' | 'data' | 'media' | 'layout' | 'effect';
export type Format = 'news' | 'explainer';
export type Item = {
  id: string; naam: string; /** Nederlandse naam. */ nl: string; categorie: Categorie;
  /** Wat het is: een voorwerp, een geografisch effect, een visual, een effect of een compositie. */ type: 'object' | 'geo' | 'visual' | 'effect' | 'composition' | 'scene';
  uitleg: string; /** Nederlandse zoekwoorden. */ nlWoorden: string[]; /** Engelse zoekwoorden. */ enWoorden: string[]; /** Onderwerpen in het nieuws waar het bij past. */ onderwerpen: string[];
  formats: Format[]; niveaus: ('map' | 'detailed')[]; animaties: string[]; eigenschappen: string[]; /** Te plaatsen op coördinaten. */ geo: boolean;
  bestand: string; /** Leeg bij onderdelen die je alleen via een afleveringsbestand gebruikt. */ invoer?: string; voorbeeld: string;
  techniek: string; beperkingen: string[]; /** Leesbaar op een telefoon, met de maat waarop dat is bekeken. */ telefoon: string; demo?: string; belasting?: string;
  status: Status; approved: boolean;
  /** `hier` staat op deze branch. Een andere naam is de branch waar het op staat. */ waar: string;
  /** Het nieuwere onderdeel dat hetzelfde laat zien. */ opvolger?: string;
};
