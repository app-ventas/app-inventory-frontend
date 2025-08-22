import { Directive, Output, EventEmitter, HostListener, ElementRef } from '@angular/core';

@Directive({
    selector: '[acDroppable]',
    standalone: true
})
export class DroppableDirective {

    constructor(private readonly elementRef: ElementRef) { }

    @Output() acDrop = new EventEmitter();

    @HostListener('dragenter', ['$event'])
    onDragEnter(event: any) {
        this.elementRef.nativeElement.classList.add('over');
        return false;
    }
    @HostListener('dragover', ['$event'])
    onDragOver(event: DragEvent) {
        event.dataTransfer!.dropEffect = 'move';
        this.stopDefaultAction(event);
        this.elementRef.nativeElement.classList.add('over');
        return false;
    }

    @HostListener('dragleave', ['$event'])
    onDragLeave(event: any) {
        this.elementRef.nativeElement.classList.remove('over');
        return false;
    }

    @HostListener('drop', ['$event'])
    onDrop(event: DragEvent) {
        this.stopDefaultAction(event);
        this.elementRef.nativeElement.classList.remove('over');

        const data = JSON.parse(event.dataTransfer!.getData('Text'));
        this.acDrop.next(
            Object.assign(data, { coords: { x: event.offsetX, y: event.offsetY } })
        );
    }

    stopDefaultAction(event: any) {
        event.returnValue = false;

        if (typeof event.preventDefault !== 'undefined') {
            event.preventDefault();
        }
    }

    stopEvent(event: any) {
        if (typeof event.stopPropagation !== 'undefined') {
            event.stopPropagation();
        } else {
            event.cancelBubble = true;
        }
    }
}
