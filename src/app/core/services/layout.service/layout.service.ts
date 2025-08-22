import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LayoutService {

  compactMenuSubject = new BehaviorSubject<boolean>(false);

  compactMenu$ = this.compactMenuSubject.asObservable();

  setCompactMenu(isCompact: boolean) {
    this.compactMenuSubject.next(isCompact);
  }

}
