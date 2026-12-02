// Konfiguracja etapów: ujęcia kamery i kadr do zrzutu fallback.
// Kolejność etapów NIE jest tu zapisana – wynika z kolejności sekcji [data-stage] na stronie
// (a ta z `etapy` w src/config.js). Każdy etap ma swoje ujęcia; ścieżka kamery (CatmullRom)
// powstaje przez sklejenie ujęć w kolejności sekcji.
//
// keys: punkty kamery w lokalnym postępie etapu t ∈ (0, 1]: pos – pozycja, look – punkt, na który patrzy,
//       fov – pionowe pole widzenia (stopnie) dla ekranu 16:10. Na wąskich ekranach FOV rośnie (do 88°),
//       a ujęcia z outside: true (kamera poza mieszkaniem) mogą się dodatkowo cofnąć, żeby zmieścić kadr.
// still: lokalne t, z którego robimy zrzut public/fallback/<id>.webp.

export const START = { pos: [9.4, 1.62, 3.85], look: [6.0, 1.45, 3.85], fov: 52 };

export const STAGES = {
  przed: {
    still: 0.8,
    keys: [
      { t: 0.45, pos: [7.85, 1.62, 3.85], look: [4.2, 1.42, 3.75], fov: 56 },
      { t: 1.0, pos: [6.35, 1.6, 4.35], look: [1.0, 1.35, 3.0], fov: 58 },
    ],
  },
  sciany: {
    still: 0.86,
    keys: [
      { t: 0.4, pos: [3.0, 1.5, 4.1], look: [2.15, 1.3, 0.0], fov: 58 },
      { t: 1.0, pos: [2.5, 1.45, 3.75], look: [2.0, 1.25, 0.0], fov: 58 },
    ],
  },
  sufit: {
    still: 1.0,
    keys: [
      { t: 0.4, pos: [3.4, 1.25, 4.7], look: [1.7, 2.55, 1.6], fov: 62 },
      { t: 1.0, pos: [3.7, 1.3, 5.0], look: [1.9, 2.5, 1.9], fov: 62 },
    ],
  },
  podloga: {
    still: 0.8,
    keys: [
      { t: 0.35, pos: [3.9, 2.15, 5.05], look: [1.8, 0.0, 2.3], fov: 60 },
      { t: 1.0, pos: [4.05, 2.25, 5.15], look: [2.0, 0.0, 2.0], fov: 60 },
    ],
  },
  lazienka: {
    still: 1.0,
    keys: [
      { t: 0.18, pos: [2.7, 1.6, 3.95], look: [6.0, 1.4, 3.95], fov: 60 },
      { t: 0.38, pos: [5.95, 1.6, 4.75], look: [6.3, 1.25, 1.3], fov: 60 },
      { t: 0.62, pos: [6.3, 1.6, 2.95], look: [5.8, 1.15, 0.5], fov: 64 },
      { t: 1.0, pos: [6.5, 1.62, 2.35], look: [5.5, 1.0, 0.45], fov: 66 },
    ],
  },
  po: {
    still: 1.0,
    keys: [
      { t: 0.28, pos: [5.2, 4.4, 4.2], look: [3.8, 0.4, 2.3], fov: 55, outside: true },
      { t: 0.62, pos: [0.6, 7.6, 10.0], look: [3.6, 0.3, 2.6], fov: 40, outside: true },
      { t: 1.0, pos: [-3.6, 8.6, 11.0], look: [3.7, 0.1, 2.75], fov: 33, outside: true },
    ],
  },
};
