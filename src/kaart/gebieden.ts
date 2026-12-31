import grenzen from '../../public/kaart/grenzen.json' with {type: 'json'};
import wereldkaart from '../../public/kaart/wereld.json' with {type: 'json'};

/** Alle namen die `gebied` in een aflevering mag hebben. */
export const gebieden = ['nederland', ...Object.keys(grenzen.provincies), ...Object.keys(wereldkaart.landen)];
