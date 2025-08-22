import { Component, Input, Output, EventEmitter, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { numberToCurrency, Process, Product, Category } from '@app/core';

@Component({
  standalone: true,
  selector: 'app-category-tree',
  styleUrls: ['./category-tree.component.scss'],
  templateUrl: './category-tree.component.html',
  imports: [CommonModule, IonicModule, FormsModule]
})
export class CategoryTreeComponent {

  @Input() categories !: Category[];
  @Input() expandAll: boolean = false;
  @Input() productSelected?: Product;
  @Input() categorySelected?: Category;
  @Input() serviceSelected?: Process;
  @Input() searchTerm: string = '';

  @Output() onSelectProduct = new EventEmitter<Product>();
  @Output() onSelectCategory = new EventEmitter<Category>();
  @Output() onSelectService = new EventEmitter<Process>();

  // controla qué nodos están expandidos
  expandedNodes = new Set<number>();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['expandAll'] || (changes['categories'] && this.categories?.length)) {
      if (this.expandAll) {
        const allIds = this.getAllCategoryIds(this.categories);
        this.expandedNodes = new Set(allIds);
      }
    }
  }

  getAllCategoryIds(categories: Category[]): number[] {
    const ids: number[] = [];

    function collect(categoryList: Category[]) {
      for (const cat of categoryList) {
        ids.push(cat.id);
        if (cat.subcategories?.length) {
          collect(cat.subcategories);
        }
      }
    }

    collect(categories);

    return ids;
  }

  toggleNode(event: Event, category: Category, parentCategory: Category | undefined = undefined) {
    event.stopPropagation();
    event.preventDefault();
    const id = category.id;
    this.expandAll = false;
    if (this.expandedNodes.has(id)) {
      this.expandedNodes.delete(id);
    } else {
      this.onCategoryClicked(category,parentCategory);
      this.expandedNodes.add(id);
    }
  }

  isExpanded(id: number): boolean {
    return this.expandedNodes.has(id);
  }

  onToggleExpandAll(expandAll: boolean | undefined = undefined) {
    this.searchTerm = '';
    if (expandAll) { this.expandAll = expandAll; }
    if (this.expandAll) {
      const allIds = this.getAllCategoryIds(this.categories);
      this.expandedNodes = new Set(allIds);
    } else {
      this.expandedNodes.clear();
    }
  }

  showCategoryPrice(category: Category) {
    if (category.salePrice) {
      return numberToCurrency(category.salePrice.saleCost);
    }
    return '';
  }

  showProductPrice(category: Category, product: Product) {
    if (this.showCategoryPrice(category) == '' && product.priceCategories) {
      return numberToCurrency(product.priceCategories.find(pc => pc.categoryId === category.id)?.unitPrice);
    }
    return '';
  }

  showServicesPrice(category: Category, service: Process) {
    if (this.showCategoryPrice(category) == '' && service.servicesPriceCategory) {
      return numberToCurrency(service.servicesPriceCategory.unitPrice);
    }
    return '';
  }

  formatServiceName(service: Process): string {
    const name = service.name || '';
    const prefix = name.toLowerCase().includes('servicio') ? '' : 'Servicio ';
    return `${prefix}${name}`;
  }

  onProductClicked(product: Product, category: Category) {
    this.onSelectProduct.emit(product);
  }

  onCategoryClicked(category: Category, parentCategory: Category | undefined = undefined) {
    if(parentCategory){
      category.parentCategory = parentCategory;
    }
    this.onSelectCategory.emit(category);
  
    if(this.searchTerm.length > 0) {
      this.expandAll = true;
      this.onToggleExpandAll();
      setTimeout(() => {
        this.goToScroll(category.id);
      }, 100);
    }
  }
  
  onServiceClicked(service: Process, category: Category) {
    this.onSelectService.emit(service);
  }

  goToScroll(categoryId: number) {
    const target = document.getElementById(`category-${categoryId}`);
    const container = document.querySelector('.container-category-tree');

    if (target && container) {
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();

      // Calcular el desplazamiento relativo del target dentro del contenedor
      const offset = targetRect.top - containerRect.top + container.scrollTop;

      container.scrollTo({ top: offset, behavior: 'smooth' });
    }
  }

  trackByProductId(index: number, product: Product): number {
    return product.id;
  }

  trackByServicesId(index: number, service: Process): number {
    return service.id;
  }

  trackByCategoryId(index: number, category: Category): number {
    return category.id;
  }

}
