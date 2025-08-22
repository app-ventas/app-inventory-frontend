import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { RedirectService, StorageService } from '@app/core/services';

@Injectable({
  providedIn: 'root',
})
export class NoAuthGuard implements CanActivate {
  constructor(
    private readonly storageService: StorageService,   
    private readonly redirectService: RedirectService
  ) {}

  public async canActivate(): Promise<boolean> {
    const user = await this.storageService.getUserAuth();
    if (user) {
      this.redirectService.redirectTo('/');
      return false;
    }
    return true;
  }
}
