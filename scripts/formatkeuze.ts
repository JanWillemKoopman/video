import {FORMATNAAM, kiesFormat, SKILL} from '../src/formatkeuze.ts';

/**
 * De eerste stap van elke nieuwe productie, vóór onderzoek, script of bestand.
 *
 *   node scripts/formatkeuze.ts "<letterlijke opdracht van de gebruiker>"
 */
const opdracht = process.argv.slice(2).join(' ').trim();
if (!opdracht) throw new Error('Geef de letterlijke opdracht van de gebruiker.');
const k = kiesFormat(opdracht);
if (k.format === 'geen') console.log(`Format: geen, want ${k.waarom}.\n${k.doe}`);
else console.log(k.format === 'vraag' ? `Format: nog niet duidelijk, want ${k.waarom}.\nStel één vraag en wacht op het antwoord: ${k.vraag}`
  : `Format: ${k.format}, ${FORMATNAAM[k.format]}.\nWant ${k.waarom}.\nGebruik de skill ${SKILL[k.format]} en zeg in één zin tegen de gebruiker welk format het is. Ga dan verder.`);
