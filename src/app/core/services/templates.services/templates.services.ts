import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { StorageService } from '../storage/storage.services';
import { UserAuth } from '@app/core/models/user-auth';
import { ApiService } from '../api.services/api.service';
import { DataFormParam } from '@app/core/models/data-form-param';

// Interfaz para crear un nuevo template
export interface TemplatePayload {
  email: string;
  token: string;
  typeFile: string;
  fileName: string;
  dataParams: DataFormParam[];
}

// Interfaz para leer templates
export interface TemplateFile {
  fileName: string;       // Nombre del archivo JSON
  content: {
    dataParams: DataFormParam[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class TemplateService {

  private readonly saveTemplateUrl = '/save-templates.php';
  private readonly getTemplateUrl = '/get-templates.php';

  constructor(
    private readonly http: HttpClient,
    private readonly storageService: StorageService,
    private readonly apiService: ApiService
  ) { }

  /**
   * Crea un nuevo template en el servidor.
   */
  async saveTemplateFile(typeFile: string, fileName: string, dataParams: DataFormParam[]) {

    const userAuth = await this.storageService.getUserAuth() as UserAuth;

    const data: TemplatePayload = {
      email: userAuth.email,
      token: userAuth.token,
      typeFile: typeFile,
      dataParams: dataParams,
      fileName: fileName
    };

    try {
      const configProxy = await this.storageService.getConfig();
      const url = `${configProxy}/${this.saveTemplateUrl}`;

      const response = await firstValueFrom(this.http.post<TemplateFile[]>(url, data));
      return response;
    } catch (error) {
      this.apiService.handleError(error);
      throw error;
    }

  }

  /**
   * Consulta los templates existentes por tipo ('notify','form') para la organización.
   */
  async getTemplatesByType(typeFile: 'notify' | 'form' | 'report'): Promise<TemplateFile[]> {
    const userAuth = await this.storageService.getUserAuth() as UserAuth;

    const query = {
      email: userAuth.email,
      token: userAuth.token,
      orgId: userAuth.orgId,
      typeFile: typeFile
    };

    try {
      const configProxy = await this.storageService.getConfig();
      const url = `${configProxy}/${this.getTemplateUrl}`;
      return await firstValueFrom(this.http.post<TemplateFile[]>(url, query));
    } catch (error) {
      this.apiService.handleError(error);
      throw error;
    }
  }

}

