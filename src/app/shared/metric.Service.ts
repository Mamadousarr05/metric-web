import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Router } from "@angular/router";
import { environment } from "src/environments/environment.prod";
import { SectionView } from "../METRIC/models/SectionView";
import { AuthService } from "../pages/auth/auth.service";
import { CookieService } from "ngx-cookie-service";
@Injectable()
export class metricService {
  //prod
  // serverURL = "https://apis.jambars.orange-sonatel.com/metric/";

  // local
  //serverURL = "http://127.0.0.1:3009/";
  serverURL =environment.serverURLMETRIC;

  currentUser: any;
  sectionViews: any;
  constructor(
    private httpClient: HttpClient,
     private router: Router,
     private authService: AuthService,
     private cookieService: CookieService,
     private http:HttpClient
  ) {}

  download(file: string) {
    const url = `${this.serverURL}filesReporting/${file}`;
  
    this.httpClient.get(url, { responseType: 'blob' }).subscribe({
      next: (response) => {
        const blob = new Blob([response], { type: 'application/octet-stream' });
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = file;
        link.click();
      },
      error: (err) => {
        console.error('Erreur lors du téléchargement : ', err);
        alert('Une erreur est survenue. Vérifiez votre connexion ou vos autorisations.');
      },
    });
  }

  downloadById(fileId: string) {
    const headers = new HttpHeaders().set('Authorization', `Bearer ${this.authService.getToken()}`);
  
    this.http.get(`${this.serverURL}files/${fileId}`, { headers, responseType: 'blob', observe: 'response' }).subscribe({
      next: (response) => {
        const blob = new Blob([response.body as BlobPart], { type: response.headers.get('Content-Type') || 'application/octet-stream' });
  
        // Récupérer le nom du fichier depuis le header `Content-Disposition`
        let filename = 'downloaded_file';
        const contentDisposition = response.headers.get('Content-Disposition');
        if (contentDisposition) {
          const match = contentDisposition.match(/filename="(.+)"/);
          if (match) {
            filename = match[1];
          }
        }
  
        // Création d'un lien pour télécharger le fichier
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename; // Utiliser le nom du fichier récupéré
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.error('Erreur de téléchargement', error);
      }
    });
  }
  
  

  post(url, data): any {
    url = this.serverURL + url;
    console.log(url);
    return this.httpClient.post<any>(encodeURI(url), data);
  }

  get(url): any {
    url = this.serverURL + url;
    return this.httpClient.get<any>(encodeURI(url));
  }

  put(url, id, data): any {
    url = this.serverURL + url + "/" + id;
    return this.httpClient.put<any>(encodeURI(url), data);
   }

  patch(url, id, data): any {
    url = this.serverURL + url + "/" + id;
    return this.httpClient.patch<any>(encodeURI(url), data);
  }

  postFile(type, file) {
    return this.post("files/" + type, file);
  }

  delete(url, id): any {
    url = this.serverURL + url + "/" + id;
    return this.httpClient.delete<any>(encodeURI(url));
  }

  deleteFile(fileId): any {
    const url = `${this.serverURL}files/${fileId}/delete`;
    return this.httpClient.post<any>(encodeURI(url), {});
  }

  reloadRoute() {
    let currentUrl = `${this.router.url}`;
    this.router.navigateByUrl("/", { skipLocationChange: true }).then(() => {
      this.router.navigate([currentUrl]);
    });
  }

  loadStyle(href: string, renderer): void {
    const link = renderer.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    renderer.appendChild(document.head, link);
  }

  getCurrentUser() {
    const user: any = this.authService.getCurrentAccount();
    if (user == null) {
      return null;
    } else {
      const accountRoles = this.authService.getAccountRoles();
      if (accountRoles.length != 0) {
        user.jambarRoles = accountRoles;
        const accessToken = this.authService.getToken();
        if (accessToken && accessToken.length > 0) {
          user.accessToken = accessToken;
        } else {
          return null;
        }
        const accountSectionsString = this.cookieService.get("accountSections");
        const accountSections = JSON.parse(accountSectionsString || "[]");
        user.accountSections = accountSections;
        return user;
      } else {
        return null;
      }
    }
  }

  getSectionViews(roles: string[]) {
    let sectionViews = new SectionView(
      false,
      false,
      false,
      false
     
    );

    if (roles.includes("ROLE_METRIC_ADMIN")) {
      sectionViews.metricAdmin = true;
    }
 if (roles.includes("ROLE_METRIC_OFMS")) {
      sectionViews.metricOfms = true;
    }
    if (roles.includes("ROLE_METRIC_ANIMATEUR")) {
      sectionViews.metricAnimateur = true;
    }
    if (roles.includes("ROLE_METRIC_MANAGER")) {
      sectionViews.metricManager = true;
    }

    return sectionViews;
  }

  getRolesUserConnect() {
    this.currentUser = this.getCurrentUser();
    if (this.currentUser && this.currentUser.jambarRoles) {
      this.sectionViews = this.getSectionViews(this.currentUser.jambarRoles);
    }
  }
}
