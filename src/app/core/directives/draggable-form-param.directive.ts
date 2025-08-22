import { Directive, HostBinding, Input, HostListener, ElementRef, } from '@angular/core';
import { JsPlumbService } from '../services';

@Directive({
    selector: '[acDraggableFormParam]',
    standalone: true
})
export class DraggableFormParamDirective {

    private data!: any;

    constructor(
        private readonly elementRef: ElementRef,
        private readonly jsPlumbService: JsPlumbService) { }

    @HostBinding('draggable')
    get draggable() {
        return true;
    }

    @Input()
    set acDraggableFormParam(data: any | undefined) {
        this.data = data;
    }

    @HostListener('dragstart', ['$event'])
    onDragStart(event: any) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('Text', JSON.stringify(this.data));
        this.elementRef.nativeElement.classList.add('drag');
        this.jsPlumbService.onDragStartSubject(this.data);
    }

    @HostListener('dragend', ['$event'])
    onDragEnd(event: any) {
        this.elementRef.nativeElement.classList.remove('drag');
        this.jsPlumbService.onDragEndSubject();
    }
}
