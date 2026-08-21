FROM node:20-alpine

WORKDIR /app

# Firestore emulator requires Java JRE and bash
RUN apk add --no-cache openjdk17-jre bash curl

# Install firebase-tools globally
RUN npm install -g firebase-tools

# Copy configuration files
COPY firebase.json firestore.rules .firebaserc ./

EXPOSE 4000 8080 9099

CMD ["firebase", "emulators:start", "--project", "tempera-b2025"]
