export interface Sector {
  _id: string;
  nombre: string;
}

export interface Comisaria {
  _id: string;
  nombre: string;
  sector?: Sector | null;
}
