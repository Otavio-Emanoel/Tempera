FROM node:20-alpine

WORKDIR /app

# Firestore e Storage emulators requerem Java JRE 21+ e bash
RUN apk add --no-cache openjdk21-jre bash curl

# Instalar firebase-tools globalmente
RUN npm install -g firebase-tools

# Copiar arquivos de configuração
COPY firebase.json firestore.rules firestore.indexes.json storage.rules .firebaserc ./

EXPOSE 4000 8080 9099 9199

CMD ["firebase", "emulators:start", "--project", "tempera-b2025"]
