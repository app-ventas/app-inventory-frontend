import { Client } from "./clients";

export interface DeliveryInfo {
  id: number;
  clientId: number;
  client?: Client;
  city_name: string;
  state_name: string;
  country_name: string;
  comments?: string;
}
