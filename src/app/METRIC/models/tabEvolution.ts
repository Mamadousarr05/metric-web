export type ConstructTbDTO = {
  userConnecteId: string;
  annee: string;           // "2025"
  moisActuel: string;      // "janvier"
  tbId?: string;
  typeStructure?: string;
  externeDRPS?: boolean;
  serverURL?: string;      // tu peux aussi envoyer 'serveurUrl' côté front, le back le mappe
  jambarsUsers?: any[];    // ton Array(782)
};

export type Tidy = {
  objectif: string;
  sousObjectif: string;
  indicateurId: string;
  indicateurName: string;
  structure: string;
  unite?: string;
  tendance?: string;
  operation?: string;
  moisId: string;                  // "janvier"
  valeur: number | null;           // ND/NA -> null
  objectifPeriodique: number | null;
  tao: number | null;
  analyse?: string;
  planAction?: string;
};
