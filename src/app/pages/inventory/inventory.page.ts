import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RedirectService } from '@app/core';
import { IonicModule } from '@ionic/angular';

@Component({
  selector: 'app-inventory',
  templateUrl: './inventory.page.html',
  styleUrls: ['./inventory.page.scss'],
  standalone: true,
  imports: [CommonModule, IonicModule, FormsModule],
})
export class InventoryPage {


  quickActions = [
    {
      icon: 'cloud-upload-outline',
      title: "Cargar Inventario",
      subtitle: "Actualizar existencias",
      description: "Sube y actualiza el stock.",
      path: '/cargar/inventario'
    },
    {
      icon: 'cube-outline',
      title: "Consulta el stock actual",
      subtitle: "Existencias actuales",
      description: "Consulta el stock actual.",
      path: '/saldo-productos'
    },
    {
      icon: 'alert-circle-outline',
      title: "Alertas de Stock",
      subtitle: "Niveles mínimos",
      description: "Revisa niveles críticos.",
      path: '/alertas-stock'
    },
    {
      icon: 'document-text-outline',
      title: "Reporte Kardex",
      subtitle: "Movimientos históricos",
      description: "Historial de movimientos.",
      path: '/kardex'
    },
    {
      icon: 'create-outline',
      title: "Registrar Novedad",
      subtitle: "Cambios y devoluciones",
      description: "Ajustes y devoluciones.",
      path: '/novedades-inventario'
    },
  ];


  suggestedFeatures = [
    {
      icon: 'analytics-outline',
      title: "Análisis y Pronósticos",
      description: "Usa datos históricos para predecir la demanda futura y optimizar compras.",
      comingSoon: true,
    },
    {
      icon: 'people-outline',
      title: "Gestión de Proveedores",
      description: "Centraliza la información de tus proveedores y su rendimiento.",
      comingSoon: true,
    },
    {
      icon: 'hardware-chip-outline',
      title: "Integración con Ventas",
      description: "Conecta tu P.O.S o e-commerce para un control automatizado.",
      comingSoon: true,
    },
  ];

  activityData = [
    { id: 1, product: 'Laptop Pro', type: 'salida', reason: 'Venta online', quantity: 2, timestamp: 'hace 5 min' },
    { id: 2, product: 'Mouse Gamer', type: 'entrada', reason: 'Compra', quantity: 20, timestamp: 'hace 1 hora' },
    { id: 3, product: 'Teclado Mec.', type: 'salida', reason: 'Ajuste', quantity: 1, timestamp: 'hace 3 horas' },
    { id: 4, product: 'Auriculares', type: 'salida', reason: 'Devolución', quantity: 5, timestamp: 'ayer' },
    { id: 5, product: 'Monitor 4K', type: 'entrada', reason: 'Compra', quantity: 10, timestamp: 'ayer' },
  ];


  constructor(
    private readonly router: Router,
    private readonly redirectService: RedirectService
  ) { }

  goToPage(url?: string) {
    if (url) {
      this.redirectService.redirectTo(url);
    }
  }

}

