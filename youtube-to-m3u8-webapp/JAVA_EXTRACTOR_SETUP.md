# Configuration pour l'extraction Java avec NewPipeExtractor

## Comment construire le JAR d'extraction

Cette application web peut utiliser NewPipeExtractor directement via un processus Java.
Voici comment configurer cette fonctionnalité:

### 1. Cloner NewPipeExtractor

```bash
git clone https://github.com/TeamNewPipe/NewPipeExtractor.git
cd NewPipeExtractor
```

### 2. Créer un programme CLI simple

Créez un fichier `src/main/java/org/schabi/newpipe/extractor/cli/Main.java`:

```java
package org.schabi.newpipe.extractor.cli;

import org.schabi.newpipe.NewPipe;
import org.schabi.newpipe.downloader.DownloaderImpl;
import org.schabi.newpipe.extractor.ServiceList;
import org.schabi.newpipe.extractor.stream.StreamInfo;
import org.schabi.newpipe.extractor.localization.ContentCountry;
import org.schabi.newpipe.extractor.localization.Localization;

import com.grack.nanojson.JsonWriter;

public class Main {
    public static void main(String[] args) throws Exception {
        // Initialiser NewPipe
        NewPipe.init(DownloaderImpl.getInstance(), 
                    Localization.DEFAULT, 
                    ContentCountry.DEFAULT);
        
        String url = null;
        
        // Parser les arguments
        for (int i = 0; i < args.length; i++) {
            if ("--url".equals(args[i]) && i + 1 < args.length) {
                url = args[i + 1];
            }
        }
        
        if (url == null) {
            System.err.println("Usage: java -jar extractor.jar --url <YOUTUBE_URL>");
            System.exit(1);
        }
        
        // Extraire les informations du flux
        StreamInfo info = StreamInfo.getInfo(ServiceList.YouTube, url);
        
        // Sortir en JSON
        System.out.println(JsonWriter.string()
            .object()
            .value("title", info.getName())
            .value("hls_manifest_url", info.getHlsUrl())
            .value("dash_manifest_url", info.getDashMpdUrl())
            .value("stream_type", info.getStreamType().name())
            .value("duration", info.getDuration())
            .value("uploader", info.getUploaderName())
            .end()
            .done());
    }
}
```

### 3. Ajouter la dépendance nanojson dans build.gradle

```gradle
dependencies {
    implementation 'com.github.TeamNewPipe:nanojson:1.1'
}
```

### 4. Construire le JAR

```bash
./gradlew shadowJar
```

### 5. Copier le JAR dans le dossier lib

```bash
cp build/libs/newpipe-extractor-cli-all.jar ../youtube-to-m3u8-webapp/lib/newpipe-extractor-cli.jar
```

## Structure attendue

```
youtube-to-m3u8-webapp/
├── lib/
│   └── newpipe-extractor-cli.jar
├── server.js
├── extractor.js
└── ...
```

## Alternative: Utiliser directement l'API de NewPipeExtractor en Java

Si vous préférez une implémentation Java complète, vous pouvez créer un serveur HTTP Java:

```java
import com.sun.net.httpserver.HttpServer;
import org.schabi.newpipe.extractor.stream.StreamInfo;
// ... imports

public class ExtractorServer {
    public static void main(String[] args) throws Exception {
        NewPipe.init(DownloaderImpl.getInstance());
        
        HttpServer server = HttpServer.create(new InetSocketAddress(3000), 0);
        server.createContext("/api/convert", exchange -> {
            // Gérer la requête et extraire l'URL HLS
            String url = extractUrlFromQuery(exchange.getRequestURI().getQuery());
            StreamInfo info = StreamInfo.getInfo(ServiceList.YouTube, url);
            
            String response = JsonWriter.string()
                .object()
                .value("success", true)
                .value("hlsUrl", info.getHlsUrl())
                .end()
                .done();
            
            exchange.sendResponseHeaders(200, response.length());
            exchange.getResponseBody().write(response.getBytes());
            exchange.close();
        });
        
        server.start();
        System.out.println("Serveur démarré sur http://localhost:3000");
    }
}
```

## Notes importantes

1. **Downloader**: NewPipeExtractor nécessite un Downloader pour faire les requêtes HTTP. Utilisez `DownloaderImpl` de NewPipe.

2. **Initialisation**: Toujours appeler `NewPipe.init()` avant toute extraction.

3. **Gestion des erreurs**: Les URLs peuvent expirer ou être invalides. Gérez les exceptions correctement.

4. **Rate limiting**: YouTube peut bloquer les requêtes excessives. Implémentez un système de cache.

5. **Cookies**: Pour certains contenus, des cookies peuvent être nécessaires.
