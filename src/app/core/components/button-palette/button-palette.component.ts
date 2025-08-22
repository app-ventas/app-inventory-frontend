import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output } from '@angular/core';
import { IonicModule } from '@ionic/angular';

export interface ColorCss {
  background: string,
  colorContrast: string,
  borderColor: string
}

@Component({
  selector: 'button-palette',
  templateUrl: './button-palette.component.html',
  styleUrls: ['./button-palette.component.scss'],
  standalone: true,
  schemas: [],
  imports: [
    IonicModule,
    CommonModule,
  ],
})
export class ButtonPaletteComponent {

  @Output() colorSelected = new EventEmitter<ColorCss>();

  colors: ColorCss[] = [
  { background: '#ffffff', colorContrast: '#000000', borderColor: '#bfbfbf' },
  { background: '#f4f4f4', colorContrast: '#000000', borderColor: '#cfcfcf' },
  { background: '#dfeeff', colorContrast: '#001f40', borderColor: '#aaccee' },
  { background: '#d9eddc', colorContrast: '#002a11', borderColor: '#9cd2aa' },
  { background: '#ffe2b4', colorContrast: '#3b1b00', borderColor: '#f3bb77' },
  { background: '#fff3c2', colorContrast: '#3b3000', borderColor: '#e9d682' },
  { background: '#fcd2d2', colorContrast: '#610000', borderColor: '#e9a4a4' },
  { background: '#e2d4f7', colorContrast: '#1c1133', borderColor: '#c3aef0' },
  { background: '#c6f1ff', colorContrast: '#00222b', borderColor: '#9adbea' },
  { background: '#c8e6c9', colorContrast: '#248f24', borderColor: '#a3e6a3' },
  { background: '#ffe0e0', colorContrast: '#400000', borderColor: '#f2b6b6' },
  { background: '#fff5e1', colorContrast: '#ccb993', borderColor: '#edd5a5' },
  { background: '#ddd6f9', colorContrast: '#1a1333', borderColor: '#b8abeb' },
  { background: '#d6fcf1', colorContrast: '#004f3b', borderColor: '#a2e9db' },
];

  selectedColor !: ColorCss;
  visibleCount = 8;
  currentPage = 0;

  get totalPages(): number {
    return Math.ceil(this.colors.length / this.visibleCount);
  }

  get pages(): any[] {
    return Array(this.totalPages).fill(0);
  }

  get visibleColors() {
    const start = this.currentPage * this.visibleCount;
    return this.colors.slice(start, start + this.visibleCount);
  }

  selectColor(color: any) {
    this.selectedColor = color;
    this.colorSelected.emit(color);
  }

  nextSlide() {
    if (this.currentPage < this.totalPages - 1) {
      this.currentPage++;
    }
  }

  prevSlide() {
    if (this.currentPage > 0) {
      this.currentPage--;
    }
  }
}