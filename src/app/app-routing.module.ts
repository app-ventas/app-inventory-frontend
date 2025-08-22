import { Routes } from '@angular/router';
import { AuthGuard } from './core';
import { LegalCasePage } from './pages/legal-case/legal-case.page';
import { ClientListPage } from './pages/client-list/client-list.page';
import { LoginPage } from './login/login.page';
import { LegalCaseListPage } from './pages/legal-case-list/legal-case-list.page';
import { ProcessListPage } from './pages/admin/process-list/process-list.page';
import { ProcessEditPage } from './pages/admin/process-edit/process-edit.page';
import { FolderPage } from './folder/folder.page';
import { LegalCaseClientPage } from './pages/legal-case-client/legal-case-client.page';
import { AgendaGridCalendarComponent } from './pages/agenda-grid-calendar/agenda-grid-calendar.component';
import { SalesPage } from './pages/sales/sales.page';
import { ShiftSalesPage } from './pages/shift-sales/shift-sales.page';
import { ProductCategoryConfigPage } from './pages/admin/product-category-config/product-category-config.page';
import { HomePage } from './pages/home/home.page';
import { InventoryPage } from './pages/inventory/inventory.page';
import { LoadInventoryPage } from './pages/inventory/load-inventory/load-inventory.page';
import { SearchInventoryPage } from './pages/inventory/search-inventory/search-inventory.page';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'inicio',
    pathMatch: 'full'
  },
  {
    path: 'folder/:id',
    component: FolderPage
  },
  {
    path: 'client-list',
    component: ClientListPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'legal-case',
    component: LegalCasePage,
  },
  {
    path: 'legal-case-client',
    component: LegalCaseClientPage,
  },
  {
    path: 'login',
    component: LoginPage,
  },
  {
    path: 'legal-case-list',
    component: LegalCaseListPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'agenda-calendar',
    component: AgendaGridCalendarComponent,
    canActivate: [AuthGuard]
  },
  {
    path: 'configuracion/servicios',
    component: ProcessListPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'admin/process-edit',
    component: ProcessEditPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'admin/process-create',
    component: ProcessEditPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'mis-turnos',
    component: ShiftSalesPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'ventas',
    component: SalesPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'configuracion/catalogo',
    component: ProductCategoryConfigPage,
    canActivate: [AuthGuard]
  },
  {
    path: 'inicio',
    component: HomePage,
    canActivate: [AuthGuard]
  },
  {
    path: 'inventario',
    component: InventoryPage,
    canActivate: [AuthGuard]
    
  },
  {
    path: 'cargar/inventario',
    component: LoadInventoryPage,
    canActivate: [AuthGuard]
  },
  
  {
    path: 'saldo-productos',
    component: SearchInventoryPage,
    canActivate: [AuthGuard]
  },

];
