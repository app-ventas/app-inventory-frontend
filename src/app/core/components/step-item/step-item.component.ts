import { Component, ElementRef, Input, OnInit, ViewChild } from '@angular/core';
import { Step } from '@app/core/models/step';

@Component({
  selector: 'step-item',
  templateUrl: './step-item.component.html',
  styleUrls: ['./step-item.component.scss'],
  standalone: true
})
export class StepItemComponent implements OnInit {

  @ViewChild('puzzleCanvas') puzzleCanvas: ElementRef<HTMLCanvasElement> | undefined;

  @Input() step!: Step;


  constructor() {

  }

  ngOnInit() {
    setTimeout(() => {
      this.drawPuzzlePiece();
    }, 3000);
  }

  drawPuzzlePiece() {

    if (this.puzzleCanvas?.nativeElement) {
      const canvas: HTMLCanvasElement = this.puzzleCanvas.nativeElement;
      const ctx: CanvasRenderingContext2D = canvas.getContext('2d')!;

      const width = 300;
      const height = 200;
      const holeRadius = 20;

      const cx = width / 2;
      const cy = height / 2;

      ctx.beginPath();

      // 🔹 Comenzar en esquina superior izquierda
      ctx.moveTo(holeRadius, holeRadius);

      // Lado superior
      ctx.lineTo(cx - holeRadius, holeRadius);
      ctx.arc(cx, holeRadius, holeRadius, Math.PI, 0, true); // concavidad
      ctx.lineTo(width - holeRadius, holeRadius);

      // Lado derecho
      ctx.lineTo(width - holeRadius, cy - holeRadius);
      ctx.arc(width - holeRadius, cy, holeRadius, -Math.PI / 2, Math.PI / 2, true); // concavidad derecha
      ctx.lineTo(width - holeRadius, height - holeRadius);

      // Lado inferior
      ctx.lineTo(cx + holeRadius, height - holeRadius);
      ctx.arc(cx, height - holeRadius, holeRadius, 0, Math.PI, false); // protuberancia
      ctx.lineTo(holeRadius, height - holeRadius);

      // Lado izquierdo
      ctx.lineTo(holeRadius, cy + holeRadius);
      ctx.arc(holeRadius, cy, holeRadius, Math.PI / 2, -Math.PI / 2, false); // protuberancia izquierda
      ctx.lineTo(holeRadius, holeRadius);

      //  Rellenar
      ctx.fillStyle = '#001F3F'; // Azul oscuro
      ctx.fill();

      // Borde
      ctx.strokeStyle = '#7FDBFF'; // Azul claro
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

}
