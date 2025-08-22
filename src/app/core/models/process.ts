import { Endpoint as JsPlumbEndpoint } from 'jsplumb';
import { ProcessType } from './process-type';
import { Step } from './step';
import { UserRole } from './user-role';
import { ServicesPriceCategory } from './sales/services-price-category';

export interface Process {
  id: number;
  name: string;
  offerCode?: string;
  comments?: string;
  state: string;
  processTypeId: number;
  processType?: ProcessType;
  stepList?: Step[]; // Array of Steps
  endpointTargets?: Endpoint[];
  rolesList: string;
  roles?: UserRole[];
  servicesPriceCategory?: ServicesPriceCategory;
}

export interface Endpoint {
  anchorTarget: string;
  targetId: number;
  targetEndpoint?: any;
  selfSourceEndpoints: { endpoint: JsPlumbEndpoint, anchor: string }[];
  sourceIds: Sources[];
}
export interface Sources {
  sourceId: number;
  anchorSource: string;
}