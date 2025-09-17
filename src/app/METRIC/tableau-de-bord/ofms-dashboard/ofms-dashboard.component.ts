import { Component, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';

// Chart.js v4
import { Chart, registerables, ChartData, ChartOptions, ChartConfiguration, ChartType, TooltipItem } from 'chart.js';
import { ReportingServiceService } from '../reporting-service.service';
import { ConstructTbDTO, Tidy } from '../../models/tabEvolution';
import { ActivatedRoute, Router } from '@angular/router';
Chart.register(...registerables);


@Component({
  selector: 'app-ofms-dashboard',
  templateUrl: './ofms-dashboard.component.html',
  styleUrls: ['./ofms-dashboard.component.css'],
})
export class OfmsDashboardComponent implements OnInit {
  payload: any;
  tidy: any[] = [];

  indicateurs: {id:string, name:string}[] = [];
  selectedIndId: string | null = null;
  currentUnit: string | undefined = '%';

  loading = false;
  error: string | null = null;
  body: ConstructTbDTO = {
    userConnecteId: '6763031a4047534e93ff6d4c',
    annee: '2025',
    moisActuel: 'janvier',
    tbId: '67e52c5d6cd31e3fb6355753',
    typeStructure: undefined,       // ex: 'PEX' si besoin
    externeDRPS: true,
    serverURL: 'http://127.0.0.1:3009/',
    //jambarsUsers: this.jambarsUsers!
  };
  // === Chart.js - Bar
  barChartType: ChartType = 'bar';
  barChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  barChartOptions: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom' },
      tooltip: {
        callbacks: {
          label: (ctx: TooltipItem<'bar'>) => {
            const raw = ctx.raw as number | null;
            const unit = this.currentUnit ?? '';
            const val = (raw === null || raw === undefined) ? 'ND' : raw.toString();
            return `${ctx.dataset.label}: ${val}${unit === '%' ? '%' : ''}`;
          }
        }
      }
    },
    scales: {
      x: { stacked: false },
      y: {
        stacked: false,
        beginAtZero: true,
        suggestedMax: 120,             // ajuste si besoin
        ticks: {
          callback: (v: string | number) => {
            const unit = this.currentUnit ?? '';
            return unit === '%' ? `${v}%` : `${v}`;
          }
        }
      }
    }
  };

  constructor(private reporting: ReportingServiceService,  private activatedRoute: ActivatedRoute,private router: Router
) {}

  // ngOnInit(): void {
  //   this.fetchData();
  // }
ngOnInit(): void {
  // 1) Lecture depuis l’état de navigation (si on vient du bouton)
  const state = (this.router.getCurrentNavigation()?.extras?.state || window.history.state) as any;
  // 2) Si tu veux un fallback sur query params (optionnel)
  const qp = this.activatedRoute.snapshot.queryParamMap;
  const annee = state?.annee ?? qp.get('annee');       // si tu veux garder le fallback
  const mois  = state?.mois  ?? qp.get('mois');
  const tbId  = state?.tbId  ?? qp.get('tbId');
  const user  = state?.user  ?? qp.get('user');

  this.body = {
    ...this.body,                  // valeurs par défaut
    annee:      annee      ?? this.body.annee,
    moisActuel: mois       ?? this.body.moisActuel,
    tbId:       tbId       ?? this.body.tbId,
    userConnecteId: user   ?? this.body.userConnecteId,
  };

  this.fetchData();
}

  fetchData(): void {
    this.loading = true;
    this.error = null;

    // this.body = (ton body de postConstructTBData déjà construit)
    this.reporting.postConstructTBData(this.body).subscribe({
      next: (data) => {
        this.payload = data;
        if (!data?.success) {
          this.error = 'Réponse invalide (success=false)';
          this.loading = false;
          return;
        }

        // “Tidy” = 12 mois/indicateur (à partir de saisiesByIndicateur)
        this.tidy = flattenReporting(data);

        // Liste des indicateurs et sélection par défaut
        this.indicateurs = listIndicateurs(data);
        this.selectedIndId = this.indicateurs[0]?.id ?? null;

        // Construire l’histogramme tri-métriques
        this.updateChart();

        this.loading = false;
      },
      error: (e) => {
        this.error = e?.message ?? 'Erreur réseau';
        this.loading = false;
      }
    });
  }

updateChart(): void {
  // Palette simple
const BAR_COLORS = {
  valeur:   '#ff8c00',   // orange
  objectif: '#a5d6a7',   // vert clair
  taoNull:  '#bdbdbd'    // gris quand pas de TAO
};

const BORDER_COLORS = {
  valeur:   '#e67e00',   // orange plus foncé
  objectif: '#2e7d32',   // vert foncé
  taoNull:  '#757575'    // gris foncé
};

// Couleurs dynamiques pour TAO
const TAO_OK_BG     = '#2ecc71'; // vert si >= 100
const TAO_OK_BORDER = '#1b5e20';
const TAO_KO_BG     = '#ef5350'; // rouge sinon
const TAO_KO_BORDER = '#b71c1c';

  if (!this.selectedIndId) {
    this.barChartData = { labels: [], datasets: [] };
    return;
  }

  const serie = getSeriesByIndicateur(this.payload, this.selectedIndId);

  this.currentUnit = serie[0]?.unite ?? '%';
  const libelle = getIndicateurNameById(this.payload, this.selectedIndId) ?? 'Série';

  const labels     = serie.map(s => s.moisId);
  const valeurs    = serie.map(s => s.valeur ?? null);
  const objectifs  = serie.map(s => s.objectifPeriodique ?? null);
  const taos       = serie.map(s => s.tao ?? null);

  // === Couleurs dynamiques pour TAO ===
  // (null -> gris; >=100 -> vert; sinon -> rouge)
  const taoBgColors = taos.map(v =>
    v == null ? BAR_COLORS.taoNull : (v >= 100 ? TAO_OK_BG : TAO_KO_BG)
  );
  const taoBorderColors = taos.map(v =>
    v == null ? BORDER_COLORS.taoNull : (v >= 100 ? TAO_OK_BORDER : TAO_KO_BORDER)
  );

  this.barChartData = {
    labels,
    datasets: [
      {
        label: `${libelle} - Valeur`,
        data: valeurs,
        backgroundColor: BAR_COLORS.valeur,
        borderColor: BORDER_COLORS.valeur,
        borderWidth: 1,
        borderRadius: 6,
        barThickness: 'flex',
        maxBarThickness: 36
      },
      {
        label: `Objectif`,
        data: objectifs,
        backgroundColor: BAR_COLORS.objectif,
        borderColor: BORDER_COLORS.objectif,
        borderWidth: 1,
        borderRadius: 6,
        barThickness: 'flex',
        maxBarThickness: 36
      },
      {
        label: `TAO`,
        data: taos,
        backgroundColor: taoBgColors,     // << tableau de couleurs
        borderColor: taoBorderColors,     // << tableau de couleurs
        borderWidth: 1,
        borderRadius: 6,
        barThickness: 'flex',
        maxBarThickness: 36
      }
    ]
  };
}

}


function toNumOrNull(v: any): number | null {
  if (v === null || v === undefined) return null;
  if (v === 'NA' || v === 'ND') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isNaN(n) ? null : n;
}

const MONTH_ORDER = new Map(
  ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre']
    .map((m,i)=>[m,i])
);

function computeTao(tendance: string | undefined, valeur: number | null, objectif: number | null): number | null {
  if (valeur == null || objectif == null || objectif === 0) return null;
  if (tendance === '≤') {
    if (valeur === 0) return null;
    return Math.round((100 * (objectif / valeur)) * 100) / 100;
  }
  // défaut: tendance ≥
  return Math.round((100 * (valeur / objectif)) * 100) / 100;
}

/**
 * Construit un tableau tidy en priorisant:
 *  - les séries mensuelles dans payload.saisiesByIndicateur (12 mois)
 *  - les métadonnées (nom, structure...) dans payload.indicateursRows
 *  - fallback: ancien format payload.reportingOngletRows
 */
export function flattenReporting(payload: any): Tidy[] {
  const out: Tidy[] = [];

  // 1) Index des métadonnées par indicateurId depuis indicateursRows
  const metaById = new Map<string, any>();
  const rows = Array.isArray(payload?.indicateursRows) ? payload.indicateursRows : [];
  for (const r of rows) {
    // récupère l'id via le suivi présent dans la ligne (souvent janvier)
    const idFromSuivi = r?.suivisDeLaPeriode?.[0]?.indicateurId;
    const maybeId = idFromSuivi ?? r?.indicateurId ?? r?.id;
    if (!maybeId) continue;
    metaById.set(String(maybeId), {
      objectif: r?.objectif?.name ?? '',
      sousObjectif: r?.sousObjectif ?? '',
      indicateurName: r?.indicateurName ?? '',
      structure: r?.structure ?? '',
      unite: r?.unite ?? undefined,
      tendance: r?.tendance ?? undefined,
      operation: r?.operation ?? undefined
    });
  }

  // 2) Série mensuelle prioritaire: saisiesByIndicateur
  const sbi = payload?.saisiesByIndicateur ?? {};
  const sbiKeys = Object.keys(sbi);
  if (sbiKeys.length) {
    for (const indicateurId of sbiKeys) {
      const meta = metaById.get(indicateurId) ?? {};
      const serie = Array.isArray(sbi[indicateurId]) ? sbi[indicateurId] : [];
      for (const s of serie) {
        const valeur = toNumOrNull(s?.valeur);
        const objectif = toNumOrNull(s?.objectifPeriodique);
        out.push({
          objectif: meta.objectif ?? '',
          sousObjectif: meta.sousObjectif ?? '',
          indicateurId: String(indicateurId),
          indicateurName: meta.indicateurName ?? '',
          structure: meta.structure ?? '',
          unite: meta.unite,
          tendance: meta.tendance,
          operation: meta.operation,
          moisId: String(s?.moisId ?? ''),
          valeur,
          objectifPeriodique: objectif,
          tao: computeTao(meta.tendance, valeur, objectif),
          analyse: undefined,
          planAction: undefined
        });
      }
    }

    // tri par mois pour stabilité
    out.sort((a,b) => {
      if (a.indicateurId === b.indicateurId) {
        return (MONTH_ORDER.get(a.moisId) ?? 0) - (MONTH_ORDER.get(b.moisId) ?? 0);
      }
      return a.indicateurId.localeCompare(b.indicateurId);
    });

    return out;
  }

  // 3) Fallback ancien format: reportingOngletRows -> rows -> rows -> suivisDeLaPeriode
  const onglets = Array.isArray(payload?.reportingOngletRows) ? payload.reportingOngletRows : [];
  for (const onglet of onglets) {
    const objectifName = onglet?.objectif?.name ?? '';
    const groups = Array.isArray(onglet?.rows) ? onglet.rows : [];
    for (const g of groups) {
      const sousObjectif = g?.sousObjectif ?? '';
      const kpis = Array.isArray(g?.rows) ? g.rows : [];
      for (const r of kpis) {
        const suivis = Array.isArray(r?.suivisDeLaPeriode) ? r.suivisDeLaPeriode : [];
        for (const s of suivis) {
          const valeur = toNumOrNull(s?.valeur);
          const objectif = toNumOrNull(s?.objectifPeriodique);
          out.push({
            objectif: objectifName,
            sousObjectif,
            indicateurId: String(s?.indicateurId ?? ''),
            indicateurName: r?.indicateurName ?? '',
            structure: r?.structure ?? '',
            unite: r?.unite ?? undefined,
            tendance: r?.tendance ?? undefined,
            operation: r?.operation ?? undefined,
            moisId: String(s?.moisId ?? ''),
            valeur,
            objectifPeriodique: objectif,
            tao: computeTao(r?.tendance, valeur, objectif),
            analyse: r?.analyse ?? undefined,
            planAction: r?.planAction ?? undefined,
          });
        }
      }
    }
  }

  return out;
}

export function getSeriesByIndicateur(payload: any, indicateurId: string) {
  const tidy = flattenReporting(payload).filter(r => r.indicateurId === indicateurId);
  return tidy.sort((a,b) => (MONTH_ORDER.get(a.moisId) ?? 0) - (MONTH_ORDER.get(b.moisId) ?? 0));
}

export function getIndicateurNameById(payload: any, indicateurId: string): string | undefined {
  const row = (payload?.indicateursRows ?? []).find(
    (r: any) => r?.suivisDeLaPeriode?.[0]?.indicateurId === indicateurId
  );
  return row?.indicateurName;
}

export function listIndicateurs(payload: any): {id: string, name: string}[] {
  const res: {id:string,name:string}[] = [];
  const sbi = payload?.saisiesByIndicateur ?? {};
  for (const id of Object.keys(sbi)) {
    res.push({ id, name: getIndicateurNameById(payload, id) ?? id });
  }
  return res;
}
