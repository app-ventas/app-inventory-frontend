// autocomplete.directive.ts
import { Directive, ElementRef, EventEmitter, HostListener, Input, Output, Renderer2 } from '@angular/core';

@Directive({
    selector: '[appAutocomplete]',
    standalone: true
})
export class AutocompleteDirective {

    @Output() suggestionChange = new EventEmitter<string>();
    @Output() onHideSuggestions = new EventEmitter<string>();
    @Input() suggestions: string[] = [];
    private container!: HTMLElement;
    private panel!: HTMLElement;
    private filteredSuggestions: string[] = [];
    private selectedIndex = -1; // ítem marcado con teclado
    private backdrop!: HTMLElement;

    constructor(
        private readonly el: ElementRef,
        private readonly renderer: Renderer2
    ) { }

    @HostListener('ionInput', ['$event'])
    onIonInput(event: any) {
        const value = (event.target as HTMLIonInputElement).value || '';

        this.showSuggestions(String(value).toLowerCase());
        if (value == '') {
            this.suggestionChange.emit('');
        }
    }

    @HostListener('ionFocus', ['$event'])
    onIonFocus(event: any) {
        if (!this.panel) {
            this.createPanel();
        }

        const value = (event.target as HTMLIonInputElement).value || '';
        this.showSuggestions(String(value).toLowerCase());
    }

    // Nuevo HostListener para capturar teclas arriba, abajo y enter
    @HostListener('keydown', ['$event'])
    onKeyDown(event: KeyboardEvent) {
        if (!this.panel || this.filteredSuggestions.length === 0) return;

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.selectedIndex = (this.selectedIndex + 1) % this.filteredSuggestions.length;
            this.updateSelection();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            this.selectedIndex = (this.selectedIndex - 1 + this.filteredSuggestions.length) % this.filteredSuggestions.length;
            this.updateSelection();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (this.selectedIndex >= 0 && this.selectedIndex < this.filteredSuggestions.length) {
                this.selectSuggestion(this.filteredSuggestions[this.selectedIndex]);
            }
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.hideSuggestions();
        }
    }

    private createPanel() {
        this.container = this.renderer.createElement('div');
        this.panel = this.renderer.createElement('div');
        this.renderer.addClass(this.container, 'suggestion-panel');
        this.renderer.addClass(this.panel, 'suggestion-list');
        this.renderer.setStyle(this.panel, 'z-index', '999');
        this.renderer.setStyle(this.container, 'z-index', '999');
        this.renderer.addClass(this.el.nativeElement, 'input-white');
        this.renderer.setStyle(this.el.nativeElement, 'z-index', '999');
        this.renderer.setStyle(this.panel, 'width', this.el.nativeElement.offsetWidth + 'px');
        this.blockScroll();

        this.renderer.appendChild(this.el.nativeElement.parentElement, this.container);
        this.renderer.appendChild(this.container, this.panel);
    }

    private showSuggestions(value: string) {
        if (!this.panel || !this.suggestions.length) return;

        if (!this.backdrop) {
            this.createBackdrop();
        }
        this.renderer.setStyle(this.backdrop, 'display', 'block');
        this.panel.innerHTML = '';

        this.filteredSuggestions = this.suggestions;
        if (value) {
            this.filteredSuggestions = this.suggestions.filter(s => s.toLowerCase().includes(value));
        }

        if (this.filteredSuggestions.length === 0) {
            this.renderer.setStyle(this.panel, 'display', 'none');
            return;
        }

        this.renderer.setStyle(this.panel, 'display', 'block');
        this.selectedIndex = -1; // reset selección al mostrar lista

        this.filteredSuggestions.forEach((s, index) => {
            const item = this.renderer.createElement('div');
            this.renderer.addClass(item, 'suggestion-item');
            item.textContent = s;

            // Añadir clase selected si corresponde
            if (index === this.selectedIndex) {
                this.renderer.addClass(item, 'selected');
            }

            this.renderer.listen(item, 'click', () => {
                this.selectSuggestion(s);
            });

            this.renderer.appendChild(this.panel, item);
        });
    }

    private updateSelection() {
        Array.from(this.panel.children).forEach((child, index) => {
            if (index === this.selectedIndex) {
                this.renderer.addClass(child, 'selected');
                // Scroll para asegurar visibilidad si es necesario
                (child as HTMLElement).scrollIntoView({ block: 'nearest' });
            } else {
                this.renderer.removeClass(child, 'selected');
            }
        });
    }

    private selectSuggestion(suggestion: string) {

        this.el.nativeElement.value = suggestion;
        this.renderer.setStyle(this.panel, 'display', 'none');
        this.selectedIndex = -1;

        // Opcional: para que Angular detecte cambio si usas ngModel
        this.el.nativeElement.dispatchEvent(new Event('input'));
        this.hideSuggestions();
        this.suggestionChange.emit(suggestion);
    }

    private createBackdrop() {
        this.backdrop = this.renderer.createElement('div');
        this.renderer.addClass(this.backdrop, 'backdrop-class-transparent');
        const lastIonContent = this.getLastIonContentParent(this.el.nativeElement);
        this.renderer.appendChild(lastIonContent, this.backdrop);
        const id = new Date().getTime();
        this.renderer.setAttribute(this.backdrop, "id", "backdrop" + id);
        this.renderer.setStyle(this.backdrop, 'z-index', '998');
        setTimeout(() => {
            // Escuchar click en backdrop para cerrar lista
            this.renderer.listen(this.backdrop, 'click', (event) => {
                event.stopPropagation();
                this.hideSuggestions();
            });
        });
    }

    private hideSuggestions() {
        if (this.panel) {
            this.renderer.setStyle(this.panel, 'display', 'none');
        }

        if (this.backdrop) {
            const lastIonContent = this.getLastIonContentParent(this.el.nativeElement);
            this.renderer.removeChild(lastIonContent, this.backdrop);
            this.backdrop = undefined!;
        }
        this.onHideSuggestions.emit();
    }

    private getLastIonContentParent(element: HTMLElement): HTMLElement | null {
        let current = element.parentElement;
        let lastIonContent: HTMLElement | null = null;

        while (current) {
            if (current.tagName.toLowerCase() === 'ion-content') {
                lastIonContent = current;
            }
            current = current.parentElement;
        }

        return lastIonContent;
    }

    blockScroll() {
        this.renderer.listen(this.panel, 'wheel', (event: WheelEvent) => {
            const el = this.panel;

            const scrollAtTop = el.scrollTop === 0;
            const scrollAtBottom = el.scrollHeight - el.scrollTop === el.clientHeight;

            // Si el panel no tiene scroll (contenido menor o igual que la altura visible) o 
            // si el scroll está arriba y la rueda intenta subir,
            // o si está abajo y la rueda intenta bajar, evita propagar y hacer scroll externo
            if (el.scrollHeight <= el.clientHeight ||
                (event.deltaY < 0 && scrollAtTop) ||
                (event.deltaY > 0 && scrollAtBottom)) {
                event.preventDefault();
                event.stopPropagation();
            }
        });

    }

}
