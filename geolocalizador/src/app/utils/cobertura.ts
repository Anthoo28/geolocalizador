// Debe coincidir con helpers/cobertura.ts del backend
export const CENTRO_ICA: [number, number] = [-14.0677, -75.7286];
export const RADIO_KM = 1.3;
const RADIO_TIERRA_KM = 6371;

export const dentroDelCercado = (lat: number, lng: number): boolean => {
  const rad = (g: number) => (g * Math.PI) / 180;
  const a =
    Math.sin(rad(lat - CENTRO_ICA[0]) / 2) ** 2 +
    Math.cos(rad(CENTRO_ICA[0])) * Math.cos(rad(lat)) * Math.sin(rad(lng - CENTRO_ICA[1]) / 2) ** 2;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.sqrt(a)) <= RADIO_KM;
};
