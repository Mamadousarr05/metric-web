// src/app/METRIC/structures/structures.component.ts
import { Component, OnInit, ViewChild, AfterViewInit } from "@angular/core";
import { Router } from "@angular/router";

import { MatTableDataSource } from "@angular/material/table";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort } from "@angular/material/sort";

import {
  UntypedFormBuilder,
  UntypedFormGroup,
  Validators,
} from "@angular/forms";

import { NotificationService } from "src/app/shared/services/notifications";
import { BaseService } from "src/app/shared/base.service";
import { metricService } from "src/app/shared/metric.Service";

import * as XLSX from "xlsx";

interface StructureRow {
  id: string;
  sigle: string;
  name: string;
  type: string;
  parentSigle: string;
  childrenCount: number;
}

interface StructureOption {
  id: string;
  sigleComplet: string;
}

@Component({
  selector: "app-structures",
  templateUrl: "./structures.component.html",
  styleUrls: ["./structures.component.css"],
})
export class StructuresComponent implements OnInit, AfterViewInit {
  /** ----- Tableau Angular Material ----- */
  displayedColumns: string[] = [
    "sigle",
    "name",
    "type",
    "parentSigle",
    "childrenCount",
    "actions",
  ];
  dataSource = new MatTableDataSource<StructureRow>([]);
  loadingTable = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  /** ----- Données pour les modales ----- */
  structures: StructureOption[] = []; // pour le dropdown "structure à animer"
  structureUsers: any[] = []; // utilisateurs filtrés selon la structure choisie
  jambarUsers: any[] = []; // tous les utilisateurs (source)

  addAnimateurForm: UntypedFormGroup; // ⬅️ Untyped Form
  desactiverAnimateurs = true;

  animateursdropdownSettings: any;
  structuresdropdownSettings: any;

  /** ----- Import Excel ----- */
  selectedFile: File | null = null;
  eventFile: any = null;

  /** ----- (héritage de l'ancien composant) ----- */
  // conservé si utilisé dans un autre template
  options = { allowHtml: true, orientation: "horizontal" };
  width = 400;
  height = 400;

  constructor(
    private notification: NotificationService,
    private router: Router,
    private jambarsService: BaseService,
    private metricService: metricService,
    private fb: UntypedFormBuilder // ⬅️ Untyped
  ) {
    // Formulaire Untyped = plus permissif (évite l’erreur TS sur animateurs)
    this.addAnimateurForm = this.fb.group({
      structures: [null, Validators.required], // objet (singleSelection)
      animateurs: [[]], // tableau d'utilisateurs
    });
  }

  ngOnInit(): void {
    /** ----- Paramètres des dropdowns (ng-multiselect-dropdown) ----- */
    this.animateursdropdownSettings = {
      singleSelection: false,
      idField: "id",
      textField: "nomComplet",
      selectAllText: "Selectionner tout",
      unSelectAllText: "Deselectionner tout",
      noDataAvailablePlaceholderText:
        "Aucun animateur à définir pour cette structure",
      allowSearchFilter: true,
    };

    this.structuresdropdownSettings = {
      singleSelection: true,
      idField: "id",
      textField: "sigleComplet",
      allowSearchFilter: true,
    };

    /** 1) Charger les structures (table) */
    this.fetchStructuresAsTable();

    /** 2) Charger la liste simple des structures pour la modale "Animateurs" */
    this.metricService.get(`structures-sigle-complet`).subscribe(
      (res: any) => {
        this.structures = Array.isArray(res) ? res : [];
        console.log("STRUCTURE///",this.structures)
      },
      (err: any) => {
        console.error(err);
      }
    );

    /** 3) Charger les utilisateurs (Jambars) pour la modale "Animateurs" */
    this.jambarsService.get("/jambars/utilisateurs", true).subscribe(
      (res: any) => {
        const utilisateurs = Array.isArray(res) ? res : res?.data;
        if (Array.isArray(utilisateurs)) {
          utilisateurs.forEach((u: any) => {
            u.nomComplet = `${u.prenom} ${u.nom}`;
            this.jambarUsers.push(u);
          });
          this.structureUsers = this.jambarUsers;
        } else {
          const msg = "Erreur : Données utilisateurs Jambars invalides.";
          this.notification.showNotification(
            "top",
            "right",
            "danger",
            "METRIC",
            msg
          );
        }
      },
      (err: any) => {
        const msg = "Vérifier votre connexion internet";
        this.notification.showNotification(
          "top",
          "right",
          "danger",
          "METRIC",
          msg
        );
      }
    );

    /** Filtre (sigle + nom + type + parent) */
    this.dataSource.filterPredicate = (row, filter) => {
      const blob = `${row.sigle} ${row.name} ${row.type} ${row.parentSigle}`.toLowerCase();
      return blob.includes(filter);
    };
  }

  ngAfterViewInit(): void {
    // branche le paginator/sort une fois la vue prête
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
  }

  /** ===============================
   * Chargement des structures en tableau
   * =============================== */
  fetchStructuresAsTable(): void {
    this.loadingTable = true;

    this.metricService
      .get("structures?filter[include][]=structuresEnfants")
      .subscribe(
        (structures: any[]) => {
          // Index pour retrouver le parent via parentId
          const byId = new Map<string, any>(structures.map((s) => [s.id, s]));

          const rows: StructureRow[] = structures.map((s) => ({
            id: s.id,
            sigle: s.sigle,
            name: s.fullName || s.name || "",
            type: s.type,
            parentSigle:
              s.parentId && byId.get(s.parentId)
                ? byId.get(s.parentId).sigle
                : "—",
            childrenCount: Array.isArray(s.structuresEnfants)
              ? s.structuresEnfants.length
              : 0,
          }));

          this.dataSource.data = rows;
          // (ré)attache en cas de chargement tardif
          if (this.paginator) this.dataSource.paginator = this.paginator;
          if (this.sort) this.dataSource.sort = this.sort;

          this.loadingTable = false;
        },
        (err) => {
          console.error(err);
          const msg = `Erreur lors de la récupération des structures.`;
          this.notification.showNotification(
            "top",
            "right",
            "danger",
            "METRIC",
            msg
          );
          this.loadingTable = false;
        }
      );
  }

  /** Filtre texte du tableau */
  applyFilter(event: Event): void {
    const value = (event.target as HTMLInputElement).value
      .trim()
      .toLowerCase();
    this.dataSource.filter = value;
  }

  /** Ouvrir la page de détails d’une structure */
  openDetails(row: { id: string }): void {
    this.router.navigate(["/metric/structures", row.id]);
  }

  /** ===============================
   * Modale "Animateurs" : sélectionner la structure
   * =============================== */
  onStructureSelect(structure: StructureOption): void {
    this.desactiverAnimateurs = true;

    this.metricService
      .get(`structures/${structure.id}/users`)
      .subscribe((res: any) => {
        this.structureUsers = [];
        if (res.success) {
          if (res.collaborateurs.length === 0) {
            const msg = `Cette structure n'a pas de collaborateurs`;
            this.notification.showNotification(
              "top",
              "right",
              "warning",
              "METRIC",
              msg
            );
            this.desactiverAnimateurs = true;
          } else {
            res.collaborateurs.forEach((collaborateur: any) => {
              const found = this.jambarUsers.find(
                (u) => u.id === collaborateur.id
              );
              if (found) this.structureUsers.push(found);
            });
            this.desactiverAnimateurs = false;
          }
        } else {
          this.desactiverAnimateurs = true;
          this.notification.showNotification(
            "top",
            "right",
            "danger",
            "METRIC",
            res.message
          );
        }
      });
  }

  onStructureDeSelect(_: any): void {
    this.desactiverAnimateurs = true;
    this.structureUsers = this.jambarUsers;
    // et on vide la liste d’animateurs sélectionnés
    this.addAnimateurForm.patchValue({ animateurs: [] });
  }

  /** ===============================
   * Import Excel (structures en masse)
   * =============================== */
  onFileSelected(event: any): void {
    this.selectedFile = event.target.files[0] || null;
    if (
      this.selectedFile &&
      this.selectedFile.type !==
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ) {
      const msg = "Veuillez choisir un fichier Excel (.xlsx)";
      this.notification.showNotification(
        "top",
        "right",
        "danger",
        "METRIC",
        msg
      );
      this.selectedFile = null;
    }
  }

  uploadFile(): void {
    if (!this.selectedFile) return;

    const fileReader = new FileReader();
    fileReader.readAsBinaryString(this.selectedFile);
    fileReader.onload = () => {
      const workBook = XLSX.read(fileReader.result as string, {
        type: "binary",
      });
      const sheetName = workBook.SheetNames[0];
      const rows = XLSX.utils.sheet_to_json(workBook.Sheets[sheetName]);

      const payload = { structuresFromExcel: rows };
      this.metricService.post("structures/en-masse", payload).subscribe(
        (response: any) => {
          if (response.success) {
            this.notification.showNotification(
              "top",
              "right",
              "success",
              "METRIC",
              response.message
            );
            // rafraîchit le tableau
            this.fetchStructuresAsTable();
          } else {
            this.notification.showNotification(
              "top",
              "right",
              "danger",
              "METRIC",
              response.message
            );
          }
        },
        (_error: any) => {
          const msg = "Erreur lors de l'importation des données";
          this.notification.showNotification(
            "top",
            "right",
            "danger",
            "METRIC",
            msg
          );
        }
      );
    };

    // reset input file si besoin
    if (this.eventFile && this.eventFile.target) {
      this.eventFile.target.value = null;
    }
  }

  /** ===============================
   * Ajout des animateurs
   * =============================== */
  addAnimateurs(formValues: any): void {
    this.desactiverAnimateurs = true;

    this.metricService.post(`structures-add-animateurs`, formValues).subscribe(
      (res: any) => {
        this.notification.showNotification(
          "top",
          "right",
          "success",
          "METRIC",
          res.message
        );
        // reset propre du form
        this.addAnimateurForm.reset({ structures: null, animateurs: [] });
        this.desactiverAnimateurs = true;
      },
      () => {
        // en cas d’erreur, on réinitialise aussi pour éviter un état incohérent
        this.addAnimateurForm.reset({ structures: null, animateurs: [] });
        this.desactiverAnimateurs = true;
      }
    );
  }
}
