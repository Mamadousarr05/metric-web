import { Component, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";

import { NotificationService } from "src/app/shared/services/notifications";
import { BaseService } from "src/app/shared/base.service";
import { metricService } from "src/app/shared/metric.Service";

@Component({
  selector: "app-details-structures",
  templateUrl: "./details-structures.component.html",
  styleUrls: ["./details-structures.component.css"],
})
export class DetailsStructuresComponent implements OnInit {
  // état UI
  loading = false;
  error: string | null = null;

  // données
  structure: any = null;
  collaborateurs: any[] = [];
  indicateurs: any[] = [];

  // référen­tiel utilisateurs (Jambars)
  jambarUsers: any[] = [];

  // variables utilisées par tes modals existants
  userToManage: any = null;
  selectedRoles: string[] = [];
  userEmail: string = "";
  roles = ["animateur", "manager", "Support Metric", "none"];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private notification: NotificationService,
    private jambarsService: BaseService,
    private metricService: metricService
  ) {}

  ngOnInit(): void {
    const structureId = this.route.snapshot.paramMap.get("id");
    if (!structureId) {
      this.error = "Identifiant de structure manquant";
      return;
    }
    this.load(structureId);
  }

  /** Charge le référentiel Jambars + la structure */
  private load(structureId: string): void {
    this.loading = true;
    this.error = null;

    // 1) Charger les utilisateurs Jambars (pour enrichir les collaborateurs)
    this.fetchJambarsUsers(() => {
      // 2) Charger la structure (enfants + collaborateurs + indicateurs)
      this.fetchStructure(structureId);
    });
  }

  /** Récupération utilisateurs de Jambars et normalisation */
  private fetchJambarsUsers(done: () => void): void {
    // Deux implémentations existent chez toi :
    // - "/jambars/utilisateurs" (StructuresComponent)
    // - "Accounts" (DetailsStructuresComponent historique)
    // On essaie d’abord /jambars/utilisateurs, sinon fallback sur Accounts.
    this.jambarsService.get("/jambars/utilisateurs", true).subscribe({
      next: (res: any) => {
        const utilisateurs = Array.isArray(res) ? res : res?.data;
        this.jambarUsers = (utilisateurs || []).map((u: any) => ({
          ...u,
          nomComplet: `${u.prenom ?? ""} ${u.nom ?? ""}`.trim(),
        }));
        done();
      },
      error: () => {
        // fallback
        this.jambarsService.get("Accounts", true).subscribe({
          next: (res: any[]) => {
            this.jambarUsers = (res || []).map((u: any) => ({
              ...u,
              nomComplet: `${u.prenom ?? ""} ${u.nom ?? ""}`.trim(),
            }));
            done();
          },
          error: (err) => {
            console.error(err);
            this.jambarUsers = [];
            done(); // on continue quand même : on affichera les collaborateurs bruts côté Metric
          },
        });
      },
    });
  }

  /** Récupération de la structure + merge des collaborateurs avec Jambars */
  private fetchStructure(structureId: string): void {
    // Deux styles d’API LoopBack possibles : par id direct, ou via filter[where]
    // On utilise la version avec "where" qui existe déjà chez toi.
    const url =
      `structures?filter[include][]=structuresEnfants` +
      `&filter[include][]=collaborateurs` +
      `&filter[include][]=indicateurs` +
      `&filter[where][id]=${structureId}`;

    this.metricService.get(url).subscribe({
      next: (res: any) => {
        const s = Array.isArray(res) ? res[0] : res;
        if (!s) {
          this.error = "Structure introuvable";
          this.loading = false;
          return;
        }

        this.structure = s;

        // Indicateurs
        this.indicateurs = Array.isArray(s.indicateurs) ? s.indicateurs : [];

        // Collaborateurs
        const collaborateursMetric = Array.isArray(s.collaborateurs)
          ? s.collaborateurs
          : [];

        this.collaborateurs = collaborateursMetric.map((cm: any) => {
          const ref = this.jambarUsers.find((u) => u.id === cm.id);
          // merge des infos (ref Jambars prioritaire si présent)
          const prenom = ref?.prenom ?? cm?.prenom ?? "";
          const nom = ref?.nom ?? cm?.nom ?? "";
          const username = ref?.username ?? cm?.username ?? cm?.email ?? "";

          // détection rôles sur la structure courante
          const animateur = cm.structureAnimeeId === this.structure.id;
          const manager = cm.structureManagedId === this.structure.id;
          const supportMetric = !!cm.supportMetric;

          return {
            id: cm.id,
            prenom,
            nom,
            username,
            animateur,
            manager,
            supportMetric,
            email: ref?.email ?? cm?.email ?? "",
          };
        });

        this.loading = false;
      },
      error: (err) => {
        console.error(err);
        this.error = "Erreur lors du chargement de la structure";
        this.loading = false;
        this.notification.showNotification(
          "top",
          "right",
          "danger",
          "METRIC",
          this.error
        );
      },
    });
  }

  /* ======= Actions UI ======= */

  goToParent(): void {
    if (this.structure?.parentId && this.structure.parentId !== "null") {
      this.router.navigate(["/metric/structures", this.structure.parentId]);
    } else {
      this.router.navigate(["/metric/structures"]);
    }
  }

  goToDetails(child: any): void {
    if (!child?.id) return;
    this.router.navigate(["/metric/structures", child.id]);
  }

  goToDemande(): void {
    if (!this.structure?.id) return;
    this.router.navigate(["/metric/structures/indicateurs-suivis", this.structure.id]);
  }

  /* ======= Modals (rôles / suppression / ajout) – conservés pour compat ======= */

  setUserManage(user: any): void {
    this.userToManage = user;
    this.userEmail = user?.email ?? "";
  }

  submitUserForm(): void {
    if (!this.userToManage || !this.structure?.id) return;

    if (!this.selectedRoles || !this.userEmail) {
      const msg = "Formulaire invalide";
      this.notification.showNotification("top", "right", "danger", "METRIC", msg);
      return;
    }

    // validation simple
    for (const role of this.selectedRoles) {
      if (!this.roles.includes(role)) {
        const msg = "Formulaire invalide";
        this.notification.showNotification("top", "right", "danger", "METRIC", msg);
        return;
      }
    }

    this.metricService
      .post("structures/manager-animateur", {
        userId: this.userToManage.id,
        roles: this.selectedRoles,
        structureId: this.structure.id,
        email: this.userEmail,
      })
      .subscribe({
        next: (res: any) => {
          if (res?.success) {
            this.notification.showNotification(
              "top",
              "right",
              "success",
              "METRIC",
              res.message || "Rôles mis à jour"
            );
          }
          this.selectedRoles = [];
          // reload “léger”
          this.fetchStructure(this.structure.id);
        },
        error: (err) => {
          console.error(err);
          this.notification.showNotification(
            "top",
            "right",
            "danger",
            "METRIC",
            "Erreur lors de la mise à jour des rôles"
          );
        },
      });
  }

  retirerUser(): void {
    if (!this.userToManage?.id) return;

    this.metricService
      .post("structures-delete-user", { userId: this.userToManage.id })
      .subscribe({
        next: (res: any) => {
          if (res?.success) {
            this.notification.showNotification(
              "top",
              "right",
              "success",
              "METRIC",
              res.message || "Utilisateur retiré"
            );
            // reload “léger”
            if (this.structure?.id) this.fetchStructure(this.structure.id);
          } else {
            this.notification.showNotification(
              "top",
              "right",
              "danger",
              "METRIC",
              res?.message || "Échec du retrait"
            );
          }
        },
        error: (err) => {
          console.error(err);
          this.notification.showNotification(
            "top",
            "right",
            "danger",
            "METRIC",
            "Erreur lors du retrait de l'utilisateur"
          );
        },
      });
  }

  addUsers(formValue: any): void {
    if (!this.structure?.id) return;
    const usersToAdd = formValue?.usersToAdd || [];
    this.metricService
      .post("structures-add-user", {
        structureId: this.structure.id,
        usersToAdd,
      })
      .subscribe({
        next: (res: any) => {
          if (res?.success) {
            this.notification.showNotification(
              "top",
              "right",
              "success",
              "METRIC",
              res.message || "Utilisateurs ajoutés"
            );
            this.fetchStructure(this.structure.id);
          } else {
            this.notification.showNotification(
              "top",
              "right",
              "danger",
              "METRIC",
              res?.message || "Échec de l’ajout"
            );
          }
        },
        error: (err) => {
          console.error(err);
          this.notification.showNotification(
            "top",
            "right",
            "danger",
            "METRIC",
            "Erreur lors de l’ajout des utilisateurs"
          );
        },
      });
  }
}
