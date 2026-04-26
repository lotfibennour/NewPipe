# YouTube Live to M3U8 Converter

Une application web simple qui convertit une URL de live YouTube en flux M3U8, permettant la lecture via NewPipe ou d'autres lecteurs compatibles sans blocage par YouTube.

## Principe

Cette application utilise **NewPipeExtractor**, la bibliothèque d'extraction open-source utilisée par l'application NewPipe, pour récupérer l'URL du flux HLS (M3U8) d'un live YouTube.

## Installation Rapide

### Option 1: Python (Recommandé - Le plus simple)

**Prérequis:**
- Python 3.8+
- yt-dlp

```bash
# Installer yt-dlp
pip install yt-dlp

# Lancer le serveur
cd youtube-to-m3u8-webapp
python3 server.py
```

Le serveur sera disponible sur `http://localhost:3000`

### Option 2: Node.js

**Prérequis:**
- Node.js 18+
- npm ou yarn

```bash
cd youtube-to-m3u8-webapp
npm install
npm start
```

### Option 3: Java avec NewPipeExtractor (Pour une intégration complète)

Voir [JAVA_EXTRACTOR_SETUP.md](JAVA_EXTRACTOR_SETUP.md) pour les instructions détaillées.

## Utilisation

### Interface Web

Ouvrez `http://localhost:3000` dans votre navigateur:

1. Collez l'URL du live YouTube
2. Cliquez sur "Convertir en M3U8"
3. Copiez l'URL M3U8 générée
4. Utilisez-la dans NewPipe, VLC, ou tout lecteur compatible

### API

#### Endpoint: `GET /api/convert`

**Paramètres:**
- `url` (obligatoire): L'URL du live YouTube

**Exemple:**
```bash
curl "http://localhost:3000/api/convert?url=https://www.youtube.com/watch?v=VIDEO_ID"
```

**Réponse:**
```json
{
  "success": true,
  "hlsUrl": "https://manifest.googlevideo.com/api/manifest/hls_playlist/...",
  "dashUrl": "https://manifest.googlevideo.com/api/manifest/dash/...",
  "title": "Titre de la vidéo",
  "streamType": "live_stream",
  "duration": 0,
  "uploader": "Nom de la chaîne"
}
```

## Comment ça marche

1. L'utilisateur fournit une URL de live YouTube
2. Le serveur utilise yt-dlp (ou NewPipeExtractor) pour extraire les informations du flux
3. L'URL HLS (M3U8) est retournée
4. Cette URL peut être utilisée dans:
   - **NewPipe**: Lecture directe sans blocage
   - **VLC**: Média → Ouvrir un flux réseau
   - **MPV**: `mpv <url-m3u8>`
   - Tout lecteur compatible HLS

## Structure du projet

```
youtube-to-m3u8-webapp/
├── public/
│   └── index.html       # Interface utilisateur
├── server.js            # Serveur Node.js/Express
├── server.py            # Serveur Python (alternative)
├── extractor.js         # Logique d'extraction (Node.js)
├── package.json         # Dépendances Node.js
├── README.md            # Ce fichier
└── JAVA_EXTRACTOR_SETUP.md  # Guide pour l'extraction Java
```

## Technologies utilisées

- **Backend**: Node.js + Express OU Python + http.server
- **Extraction**: yt-dlp (Python) ou NewPipeExtractor (Java)
- **Frontend**: HTML/CSS/JavaScript vanilla

## Pourquoi utiliser cette solution?

YouTube bloque certains lecteurs et extensions. NewPipe contourne ces blocages en:

1. Utilisant l'API interne de YouTube (comme une application mobile)
2. Extrayant directement les URLs de flux (HLS/DASH)
3. Permettant la lecture dans n'importe quel lecteur compatible

Cette web app automatise l'extraction de ces URLs pour vous.

## Limitations

- Les URLs de flux ont une durée de vie limitée (quelques heures)
- Certains contenus peuvent nécessiter des cookies/authentication
- YouTube peut changer son API, nécessitant des mises à jour

## Licence

MIT License

## Avertissement

Cette application est fournie à des fins éducatives. Assurez-vous de respecter:
- Les conditions d'utilisation de YouTube
- Les droits d'auteur
- La législation locale sur le contournement des mesures techniques
