import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'getByPath' })
export class GetByPathPipe implements PipeTransform {
  transform(obj: any, path: string): any {
    if (!obj || !path) return '';
    return path.split('.').reduce((prev, curr) => prev?.[curr], obj);
  }
}
