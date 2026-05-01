# WezzCraft Launcher

Własny klient/launcher Minecraft z wbudowanymi modami FPS, modyfikacjami klienta i nowoczesnym GUI.

![WezzCraft](https://img.shields.io/badge/WezzCraft-Launcher-6c3ce0?style=for-the-badge)
![Electron](https://img.shields.io/badge/Electron-28-47848F?style=for-the-badge&logo=electron)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=for-the-badge&logo=node.js)

## Funkcje

### Logowanie
- **Premium (Microsoft)** - logowanie przez konto Microsoft powiązane z Minecraft
- **Non-Premium (Offline)** - gra bez konta premium z wybranym nickiem

### Mody FPS (wbudowane)
- **Sodium** - optymalizacja renderowania
- **Lithium** - optymalizacja silnika gry
- **Phosphor** - optymalizacja oświetlenia
- **LazyDFU** - szybsze ładowanie gry
- **Entity Culling** - ukrywanie niewidocznych entity
- **FerriteCore** - zmniejszenie zużycia RAM
- **Smooth Boot** - optymalizacja startu
- **Iris Shaders** - wsparcie dla shaderów

### Modyfikacje klienta
- Xaero's Minimap
- Inventory Sorter
- Fullbright
- Armor Status HUD
- Coordinate Display
- FPS Counter
- Chat Tweaks
- Zoom (OptiFine-style)

### Zarządzanie modami
- Dodawanie własnych modów (.jar)
- Włączanie/wyłączanie modów
- Usuwanie modów
- Otwieranie folderu modów

### Zmiana skina
- Wgrywanie własnych skinów (PNG)
- Galeria gotowych skinów
- Wybór modelu postaci (Steve/Alex)

### Ustawienia
- **Pamięć RAM** - suwak 1-16 GB
- **Katalog gry** - zmiana ścieżki Minecraft
- **Rozdzielczość** - szerokość, wysokość, pełny ekran
- **Java** - ścieżka do Java, argumenty JVM
- **Motyw** - 5 motywów kolorystycznych
- **Wersja Minecraft** - wybór wersji (1.7.10 - 1.20.4)
- **Mod Loader** - Vanilla, Fabric, Forge

## Instalacja

### Wymagania
- Node.js 18+
- npm 9+

### Uruchomienie w trybie deweloperskim

```bash
# Klonowanie repozytorium
git clone https://github.com/wezzowska/wezzcraft-launcher.git
cd wezzcraft-launcher

# Instalacja zależności
npm install

# Uruchomienie
npm start

# Uruchomienie w trybie deweloperskim (z DevTools)
npm run dev
```

### Budowanie aplikacji

```bash
# Windows
npm run build:win

# Linux
npm run build:linux

# macOS
npm run build:mac
```

## Struktura projektu

```
wezzcraft-launcher/
├── src/
│   ├── main.js          # Proces główny Electron
│   ├── index.html       # Główny plik HTML (GUI)
│   ├── styles.css       # Style CSS
│   └── renderer.js      # Logika interfejsu
├── assets/              # Ikony i zasoby
├── package.json         # Konfiguracja projektu
└── README.md
```

## Technologie

- **Electron** - framework aplikacji desktopowej
- **Node.js** - środowisko uruchomieniowe
- **Font Awesome** - ikony
- **Inter** - czcionka interfejsu
- **electron-store** - przechowywanie ustawień
- **minecraft-launcher-core** - uruchamianie Minecraft

## Licencja

MIT License
