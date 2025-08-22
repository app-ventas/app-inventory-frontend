import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category, numberToCurrency } from '@app/core';
import { IonicModule, ModalController } from '@ionic/angular';

@Component({
  selector: 'app-subcategory-select',
  templateUrl: './subcategory-select.component.html',
  styleUrls: ['./subcategory-select.component.scss'],
  imports: [CommonModule, IonicModule, FormsModule],
  standalone: true,
})
export class SubcategorySelectComponent {

  @Input() categories: Category[] = [];
  @Output() ngSubcategorySelected = new EventEmitter<Category>();
  @Output() ngCancel = new EventEmitter<void>();

  searchTerm: string = '';
  filteredCategories: Category[] = [];
  expandedCategoryIds = new Set<string | number>();

  constructor(private readonly modalCtrl: ModalController) {
  }

  onCategorySelected(category: Category) {
    this.ngSubcategorySelected.emit(category);
  }

  trackByCategoryId(index: number, category: Category): number {
    return category.id;
  }

  showCategoryPrice(category: Category) {
    if (category.salePrice) {
      return numberToCurrency(category.salePrice.saleCost);
    }
    return '';
  }

  close() {
    this.ngCancel.emit();
  }
}
