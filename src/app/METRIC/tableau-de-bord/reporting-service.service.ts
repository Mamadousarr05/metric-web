import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ConstructTbDTO } from '../models/tabEvolution';

export interface TidyRow {
  synthese: string;
  mois: string;     // ex: "Janvier-2025"
  valeur: number;   // 0..1
}

@Injectable({ providedIn: 'root' })
export class ReportingServiceService {
  // 👉 utilise ton API locale
  private readonly baseUrl = 'http://127.0.0.1:3009';
    private key = 'reporting_payload';

  constructor(private http: HttpClient) {}

  postConstructTBData(body: ConstructTbDTO): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/construct-tb/data`, body);
  }

  getKpiSeries(indicator: string, year: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/reporting/kpi/series`, { params: { indicator, year } });
  }

  set(data: any) {
    sessionStorage.setItem(this.key, JSON.stringify(data));
  }

  get(): any | null {
    const raw = sessionStorage.getItem(this.key);
    return raw ? JSON.parse(raw) : null;
  }

  clear() {
    sessionStorage.removeItem(this.key);
  }
}
