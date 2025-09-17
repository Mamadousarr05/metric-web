import { RouterModule } from "@angular/router";
import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MaterialModule } from "../app.module";
import { MetricRoute } from "./metric.routing";
import { METRICComponent } from "../METRIC/metric.component";
import { FormsModule } from "@angular/forms";
import { HttpClientModule } from "@angular/common/http";
import { ParametreComponent } from "./parametre/parametre.component";
import { DataTablesModule } from "angular-datatables";
import { ReactiveFormsModule } from "@angular/forms";
import { NgMultiSelectDropDownModule } from "ng-multiselect-dropdown";

import { NgxGraphModule } from "@swimlane/ngx-graph";
import { TableauDeBordComponent } from "./tableau-de-bord/tableau-de-bord.component";
import { DetailsTBComponent } from "./tableau-de-bord/details-tb/details-tb.component";
import { StructuresComponent } from "./structures/structures.component";

import { HeaderComponent } from "./global-components/header/header.component";
import { FooterComponent } from "./global-components/footer/footer.component";

import { IndicateursComponent } from "./indicateurs/indicateurs.component";
import { DetailsKpiComponent } from "./indicateurs/details-kpi/details-kpi.component";
import { DetailsStructuresComponent } from "./structures/details-structures/details-structures.component";
import { DemandeSuivisIndicateursComponent } from "./demande-suivis-indicateurs/demande-suivis-indicateurs.component";

import { BaseService } from "../shared/base.service";
import { metricService } from "../shared/metric.Service";
import { NotificationService } from "../shared/services/notifications";
import { GoogleChartsModule } from "angular-google-charts";
import { NgChartsModule } from 'ng2-charts';

import { AuthGuard } from "../pages/auth/auth-guard.service";
import { ActionGroupService } from "../pages/auth/actionGroup.service";
import { AuthService } from "../pages/auth/auth.service";
import { OfmsDashboardComponent } from './tableau-de-bord/ofms-dashboard/ofms-dashboard.component';
import { MatNativeDateModule } from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { MatSortModule } from "@angular/material/sort";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatTableModule } from "@angular/material/table";

@NgModule({
  declarations: [
    METRICComponent,
    IndicateursComponent,
    DetailsKpiComponent,
    ParametreComponent,
    TableauDeBordComponent,
    DetailsTBComponent,
    StructuresComponent,
    HeaderComponent,
    FooterComponent,
    DetailsStructuresComponent,
    DemandeSuivisIndicateursComponent,
    OfmsDashboardComponent,
  ],
  imports: [
    CommonModule,
    RouterModule.forChild(MetricRoute),
    FormsModule,
    MaterialModule,

    HttpClientModule,
    NgxGraphModule,
    GoogleChartsModule,
    NgChartsModule,
    ReactiveFormsModule,
    NgMultiSelectDropDownModule.forRoot(),

    DataTablesModule.forRoot(),
   MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule
  //     MatDatepickerModule,
  // MatNativeDateModule,
  // MatFormFieldModule,
  // MatInputModule,
  ],

  providers: [
    BaseService,
     NotificationService,
     NotificationService,
     BaseService,
     AuthGuard,
     ActionGroupService,
     AuthService,
     metricService],
})
export class MetricModule {}
