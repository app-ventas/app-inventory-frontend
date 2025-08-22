import { Directive, HostBinding, Input, HostListener, ElementRef, } from '@angular/core';
import { JsPlumbService } from '../services';

@Directive({
    selector: '[acDraggable]',
    standalone: true
})
export class DraggableDirective {
    
    constructor(private elementRef: ElementRef,
            private jsPlumbService: JsPlumbService) { }

    private data : any;

    @HostBinding('draggable')
    get draggable() {
        return true;
    }

    @Input()
    set acDraggable(data: any) {
        this.data = data;
    }

    @HostListener('dragstart', ['$event'])
    onDragStart(event : any) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('Text', JSON.stringify(this.data));
        this.elementRef.nativeElement.classList.add('drag');
        //this.jsPlumbService.onDragStartSubject();
        // return false;
    }

    @HostListener('dragend', ['$event'])
    onDragEnd(event: any) {
        this.elementRef.nativeElement.classList.remove('drag');
        //this.jsPlumbService.onDragEndSubject();
        // return false;
    }
}
