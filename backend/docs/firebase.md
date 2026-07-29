# 🔥 Configuração do Firebase & Firestore

Este documento descreve como o **Firebase Admin SDK** e o **Cloud Firestore** estão configurados de maneira **segura** e **desacoplada** no backend.

---

## 🔒 Regras de Segurança e Credenciais

> [!CAUTION]
> **NUNCA** commite arquivos `.env`, `serviceAccountKey.json` ou chaves privadas no Git! Todos esses arquivos e padrões estão incluídos no [.gitignore](file:///home/otavioemanoel/Imagens/tcc/Dev/Tempera/backend/.gitignore).

---

## 🛠️ Modos de Conexão Suportados

O módulo **[src/config/firebase.ts](file:///home/otavioemanoel/Imagens/tcc/Dev/Tempera/backend/src/config/firebase.ts)** suporta 3 métodos flexíveis de autenticação (em ordem de prioridade):

### Método 1: Arquivo JSON Local de Service Account (Recomendado no Desenvolvimento)
1. Baixe o arquivo JSON de chave privada no console do Firebase:
   - **Console do Firebase** -> *Configurações do Projeto* -> *Contas de Serviço* -> *Gerar nova chave privada*.
2. Salve o arquivo na raiz de `backend/` (ex: `serviceAccountKey.json`).
3. Adicione o caminho relativo no arquivo `.env`:
   ```env
   FIREBASE_SERVICE_ACCOUNT_PATH=serviceAccountKey.json
   ```

### Método 2: Variáveis de Ambiente Diretas (Recomendado para CI/CD ou Servidores de Produção)
Preencha as variáveis diretamente no `.env` do seu servidor:
```env
FIREBASE_PROJECT_ID=seu-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxx@seu-projeto.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMINHA_CHAVE_AQUI\n-----END PRIVATE KEY-----\n"
```

### Método 3: Credenciais Padrão da Aplicação (ADC)
Caso o backend seja implantado em ambientes da Google Cloud (ex: Google Cloud Run, Firebase App Hosting), o SDK detecta automaticamente a conta de serviço sem necessidade de passar credenciais manuais.

---

## 🧩 Como Usar o Firestore no Seu Módulo (Desacoplado)

Para acessar o Firestore em qualquer service do seu módulo, basta importar a função **`getDb()`** ou **`getFirebaseAuth()`**:

```typescript
import { getDb, getFirebaseAuth } from '../config/firebase.js';

export class RecipeService {
  async listRecipes() {
    const db = getDb();
    const snapshot = await db.collection('recipes').get();
    
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
  }
}
```

---

## 📈 Índices Compostos do Firestore (coleção `recipes`)

O módulo `recipes` (`src/modules/recipes/`) combina `where('tags', 'array-contains-any', ...)` com `orderBy('titleLower')` + cursores de paginação (`startAt`/`startAfter`/`endAt`) para manter a busca rápida sem depender de um serviço de busca externo (ver detalhes em `RecipesService.list`).

Essa combinação exige um **índice composto** no Firestore. Ao rodar a query pela primeira vez em produção/desenvolvimento, o próprio erro do Firestore no console/log traz um link para criar o índice automaticamente. Caso prefira provisionar antecipadamente, adicione a `firestore.indexes.json` do projeto:

```json
{
  "indexes": [
    {
      "collectionGroup": "recipes",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "tags", "arrayConfig": "CONTAINS" },
        { "fieldPath": "titleLower", "order": "ASCENDING" }
      ]
    }
  ]
}
```

E aplique com `firebase deploy --only firestore:indexes`.
