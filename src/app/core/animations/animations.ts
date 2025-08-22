import { trigger, transition, style, animate, query, group } from "@angular/animations";

export const slideInAnimation = trigger('slideInAnimation', [
  transition(':enter', [
    style({ transform: 'translateY(-20px)', opacity: 0 }), // Reducimos la distancia de desplazamiento para mayor rapidez
    animate('300ms ease-out', style({ transform: 'translateY(0)', opacity: 1 })), // Reducimos el tiempo de animación a 300ms
  ]),
]);


export const slideOutAnimation = trigger('slideOutAnimation', [
  transition(':leave', [
    animate('0.5s ease-in', style({ transform: 'translateY(-100%)', opacity: 0 })),
  ]),
]);

export const fadeAnimation = trigger('fadeAnimation', [
  transition(':enter', [
    style({ opacity: 0, height: '0', }),
    animate('100ms ease-out', style({ opacity: 1, height: '*' }))]
  ),
  transition(':leave',
    [style({ opacity: 1, height: '*' }),
    animate('300ms ease-out', style({ opacity: 0, height: '0', }))]
  )
]);

export const filterAnimation = trigger('filterAnimation', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(20px)' }),
    animate('200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
  ]),
  transition(':leave', [
    animate('150ms ease-in', style({ opacity: 0, transform: 'translateY(20px)' })),
  ]),
]);


export const animImageSlider = trigger('animImageSlider', [
  transition(':increment', [
    query(':enter, :leave', style({ position: 'fixed', width: '100%' }), { optional: true }),
    group([
      query(':enter', [style({ transform: 'translateX(100%)' }), animate('.3s ease-out', style({ transform: 'translateX(0%)' }))], {
        optional: true,
      }),
      query(':leave', [style({ transform: 'translateX(0%)' }), animate('.3s ease-out', style({ transform: 'translateX(-100%)' }))], {
        optional: true,
      }),
    ]),
  ]),
  transition(':decrement', [
    query(':enter, :leave', style({ position: 'fixed', width: '100%' }), { optional: true }),
    group([
      query(':enter', [style({ transform: 'translateX(-100%)' }), animate('.3s ease-out', style({ transform: 'translateX(0%)' }))], {
        optional: true,
      }),
      query(':leave', [style({ transform: 'translateX(0%)' }), animate('.3s ease-out', style({ transform: 'translateX(100%)' }))], {
        optional: true,
      }),
    ]),
  ]),
])