import { CommonModule } from '@angular/common';
import { Component, Input, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, Client, DialogService, ScreenSize, ScreenSizeService } from '@app/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'app-client-selector',
  templateUrl: './client-selector.component.html',
  styleUrls: ['./client-selector.component.scss'],
  imports: [CommonModule, FormsModule, IonicModule]
})
export class ClientSelectorComponent implements OnInit {

  @Input() filterName: string | undefined;
  @Input() filterNumber: string | undefined;
  @Input() filteredClients: Client[] = [];
  isSmallScreen = false;

  constructor(
    private readonly screenSizeService: ScreenSizeService,
    private readonly apiService: ApiService,
    private readonly dialogService: DialogService,
  ) { }

  ngOnInit() {
    this.initialize();
  }

  async initialize() {

    // Suscribe al observable del servicio para recibir actualizaciones sobre el tamaño de la pantalla
    this.screenSizeService.isLandscape$.subscribe((screenSize: ScreenSize) => {
      this.isSmallScreen = screenSize.isSmallScreen;
    });
    this.screenSizeService.checkScreenSize();
  }

  async filterClient() {
    const clients = await this.apiService.getClients(this.filterName, this.filterNumber).catch((e) => {
      this.dialogService.showMessageError(JSON.stringify(e));
    });
    if (clients) {
      this.filteredClients = clients;
    }
  }

  setFilterClient(type: string) {
    if (type == 'number') {
      this.filterName = undefined;
    }
    else if (type == 'name') {
      this.filterNumber = undefined;
    }
  }
}
