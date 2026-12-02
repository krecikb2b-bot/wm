// Wymiary mieszkania (metry). Oś x: zachód → wschód, z: północ → południe, y: w górę.
// Pokój 4,4 × 5,4 (23,8 m²), łazienka 2,68 × 2,5 (6,7 m²), przedpokój 2,68 × 2,78 (7,5 m²) ≈ 38 m².

export const H = 2.6; // wysokość pomieszczeń
export const EXT = 0.3; // grubość ścian zewnętrznych
export const INT = 0.12; // grubość ścianek działowych
export const NEW_CEIL = H - 0.15; // poziom nowego sufitu g-k

export const ROOM = { x0: 0, x1: 4.4, z0: 0, z1: 5.4 };
export const BATH = { x0: 4.52, x1: 7.2, z0: 0, z1: 2.5 };
export const HALL = { x0: 4.52, x1: 7.2, z0: 2.62, z1: 5.4 };

// Otwory (współrzędna wzdłuż ściany: od–do, dół–góra)
export const WINDOW = { z0: 1.5, z1: 3.9, y0: 0.85, y1: 2.3 }; // ściana zachodnia x=0
export const PASSAGE = { z0: 3.3, z1: 4.6, y0: 0, y1: 2.1 }; // pokój ↔ przedpokój, x=4.4..4.52
export const BATH_DOOR = { x0: 5.9, x1: 6.7, y0: 0, y1: 2.05 }; // łazienka ↔ przedpokój, z=2.5..2.62
export const ENTRY = { z0: 3.4, z1: 4.3, y0: 0, y1: 2.05 }; // drzwi wejściowe, ściana wschodnia x=7.2

// Obrys całości (z grubością ścian) – do AO, cokołu i cienia
export const OUTER = { x0: -EXT, x1: 7.2 + EXT, z0: -EXT, z1: 5.4 + EXT };
export const CENTER = { x: 3.6, z: 2.7 };

// Kolory marki
export const COLORS = {
  accent: 0x2f5d4a, // zieleń butelkowa
  warmWhite: 0xf6f1e8,
  beige: 0xe8dccb,
  oak: 0xd9b98c,
  page: 0xf4efe7,
  cap: 0xd8cfc1,
};
