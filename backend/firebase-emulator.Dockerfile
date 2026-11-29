FROM node:22-alpine

WORKDIR /app

# Firestore e Storage emulators requerem Java JRE 21+ e bash
RUN apk add --no-cache openjdk21-jre bash curl

# Instalar firebase-tools globalmente
RUN npm install -g firebase-tools

# Copiar arquivos de configuração
COPY firebase.json firestore.rules firestore.indexes.json storage.rules .firebaserc ./

RUN mkdir -p /emulator-data

EXPOSE 4000 8080 9099 9199

CMD ["sh", "-c", "if [ -f /emulator-data/firebase-export-metadata.json ]; then exec firebase emulators:start --project tempera-b2025 --import=/emulator-data --export-on-exit=/emulator-data; else exec firebase emulators:start --project tempera-b2025 --export-on-exit=/emulator-data; fi"]
