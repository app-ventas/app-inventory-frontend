import { Injectable } from '@angular/core';
import { Category, Provider, Sale, ApiService, Shift, EmployeeShift, Product, Process, PaymentMethod, FilterSalesParameters, FilterReportParam, KardexMovement, SaleLocation } from '@app/core';

@Injectable({
    providedIn: 'root'
})
export class SalesApiService {
    
    private readonly apiShiftsUrl = '/sales/get-shifts.php';
    private readonly apiSaveShiftsUrl = '/sales/save-shifts.php';
    private readonly apiGetSalesCategoryUrl = '/sales/get-sales-category.php';
    private readonly apiGetSalesLocationUrl = '/sales/get-sales-location.php';
    private readonly apiSaveSalesCategoryUrl = '/sales/save-sales-category.php';
    private readonly apiSaveSaleUrl = '/sales/save-sale.php';
    private readonly apiGetSalesUrl = '/sales/get-sales.php';
    private readonly apiGetFilterReportParamsUrl = '/sales/get-filter-report-params.php';
    private readonly apiGetPaymentMethodsUrl = '/sales/get-payment-methods.php';
    private readonly apiGetKardexProductsUrl = '/sales/get-kardex-products.php';
    private readonly apiSavePaymentMethodsUrl = '/sales/save-payment-methods.php';
    private readonly apiSaveEmployeeShiftUrl = '/sales/save-employee-shift.php';
    private readonly apiGetClientSaleDefaultUrl = '/sales/get-client-sale-default.php';
    private readonly apiGetKardexMovementtUrl = '/sales/get-kardex-movement.php';

    private readonly apiSaveProductsUrl = '/sales/save-products.php';
    private readonly apiGetProductsUrl = '/sales/get-products.php';
    private readonly apiGetProvidersUrl = '/sales/get-providers.php';
    private readonly apiSaveProductCategoryUrl = '/sales/save-product-category.php';
    private readonly apiSaveServiceCategoryUrl = '/sales/save-service-category.php';
    private readonly apiSaveFilterReportParamSUrl = '/sales/save-filter-report-params.php';
    private readonly apiRemoveFilterReportParamSUrl = '/sales/remove-filter-report-params.php';
    private readonly apiSaveKardexMovementsUrl = '/sales/save-kardex-movements.php';
    private readonly apiSaveProvidersUrl = '/sales/save-providers.php';

    constructor(
        private readonly apiService: ApiService
    ) { }

    getShifts(): Promise<Shift[]> {
        const url = this.apiShiftsUrl;
        return this.apiService.sendPost(url, {});
    }

    getShiftsByEmployee(employeeId: number): Promise<Shift[]> {
        const url = this.apiShiftsUrl;
        return this.apiService.sendPost(url, { employeeId });
    }

    saveShiftConfig(shifts: Shift[]) {
        const url = this.apiSaveShiftsUrl;
        return this.apiService.sendPost(url, { shifts });
    }

    getCategories(): Promise<Category[]> {
        const url = this.apiGetSalesCategoryUrl;
        return this.apiService.sendPost(url, {});
    }

    saveCategories(categories: Category[]) {
        const url = this.apiSaveSalesCategoryUrl;
        return this.apiService.sendPost(url, { categories });
    }

    getProducts(): Promise<Product[]> {
        const url = this.apiGetProductsUrl;
        return this.apiService.sendPost(url, {});
    }

    saveProducts(products: Product[]) {
        const url = this.apiSaveProductsUrl;
        return this.apiService.sendPost(url, { products });
    }

    getSalesLocation(): Promise<SaleLocation[]> {
        const url = this.apiGetSalesLocationUrl;
        return this.apiService.sendPost(url, {});
    }

    saveEmployeeShift(employeeShift: EmployeeShift) {
        const url = this.apiSaveEmployeeShiftUrl;
        return this.apiService.sendPost(url, { employeeShift });
    }

    getSales(filters: FilterSalesParameters): Promise<{ sales: Sale[], sql: string, params: any }> {
        const url = this.apiGetSalesUrl;
        return this.apiService.sendPost(url, { filters });
    }

    getFilterReportParams(employeeId: number): Promise<FilterReportParam[]> {
        const url = this.apiGetFilterReportParamsUrl;
        return this.apiService.sendPost(url, { employeeId });
    }

    getSalesByShift(shiftId: number): Promise<Sale[]> {
        const url = this.apiGetSalesUrl;
        return this.apiService.sendPost(url, { shiftId });
    }

    saveSale(sale: Sale) {
        const url = this.apiSaveSaleUrl;
        return this.apiService.sendPost(url, { sale });
    }

    getDefaultLocation(employeeId: number): Promise<SaleLocation[]> {
        const url = this.apiGetSalesLocationUrl;
        return this.apiService.sendPost(url, { employeeId });
    }

    saveProductCategory(priceCategories: { productId: number, categoryId: number, unitPrice?: number }[], state: string) {
        const url = this.apiSaveProductCategoryUrl;
        return this.apiService.sendPost(url, { priceCategories, state });
    }

    saveServicesCategory(process: Process[], category: Category, state: string, unitPrice?: number) {
        const url = this.apiSaveServiceCategoryUrl;
        return this.apiService.sendPost(url, { process, categoryId: category.id, unitPrice, state });
    }

    getPaymentMethods(): Promise<PaymentMethod[]> {
        const url = this.apiGetPaymentMethodsUrl;
        return this.apiService.sendPost(url, {});
    }

    savePaymentMethods(paymentMethods: PaymentMethod[]) {
        const url = this.apiSavePaymentMethodsUrl;
        return this.apiService.sendPost(url, { paymentMethods });
    }
    
    saveFilterReportParams(employeeId:number, reportParams: FilterReportParam[]) {
        const url = this.apiSaveFilterReportParamSUrl;
        return this.apiService.sendPost(url, { employeeId, reportParams });
    }

    removeFilterReportParams(employeeId:number, reportParamIds: number[]) {
        const url = this.apiRemoveFilterReportParamSUrl;
        return this.apiService.sendPost(url, { employeeId, reportParamIds });
    }
    
    getKardexProducts(): Promise<Product[]> {
        const url = this.apiGetKardexProductsUrl;
        return this.apiService.sendPost(url, {});
    }
    
    getKardexMovements(): Promise<KardexMovement[]> {
        const url = this.apiGetKardexMovementtUrl;
        return this.apiService.sendPost(url, {});
    }

    saveKardexMovements(kardexMovements: KardexMovement[]) {
        const url = this.apiSaveKardexMovementsUrl;
        return this.apiService.sendPost(url, { kardexMovements });
    }    


    getProviders(): Promise<Provider[]> {
        const url = this.apiGetProvidersUrl;
        return this.apiService.sendPost(url, {});
    }

    saveProviders(providers: Provider[]) {
        const url = this.apiSaveProvidersUrl;
        return this.apiService.sendPost(url, { providers });
    }

}
