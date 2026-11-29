# Fluxos E2E Nativos com Maestro (Android / iOS)

Estes fluxos reutilizam exatamente os mesmos `testID`s instrumentados para a suíte automatizada estilo Patrol em `mobile/e2e/`.

## Como executar no emulador ou dispositivo físico

1. Instale o CLI do Maestro (`https://maestro.mobile.dev`):
   ```bash
   curl -Ls "https://get.maestro.mobile.dev" | bash
   ```
2. Suba o app no emulador Android ou simulador iOS:
   ```bash
   cd mobile
   EXPO_PUBLIC_DATA_SOURCE=api EXPO_PUBLIC_API_URL=http://10.0.2.2:3333/api npx expo start --android
   ```
   > Se estiver usando Development Build com package próprio em vez do Expo Go, ajuste `appId: host.exp.exponent` nos `.yaml`.
3. Rode os fluxos:
   ```bash
   maestro test .maestro/
   ```
