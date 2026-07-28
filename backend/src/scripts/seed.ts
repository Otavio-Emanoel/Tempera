import { initializeFirebase } from '../config/firebase.js';
import { env } from '../config/env.js';
import { adminService } from '../modules/admin/admin.service.js';
import { getFirebaseAuth } from '../config/firebase.js';

async function runSeed() {
  console.log('🌱 Iniciando script de Seed seguro...');

  // 1. Inicializa o Firebase
  initializeFirebase();
  const auth = getFirebaseAuth();

  const adminEmail = env.ADMIN_EMAIL || 'admin@tempera.com.br';
  const adminPassword = env.ADMIN_PASSWORD || 'Admin@123456';

  let adminUid: string;

  // 2. Verificar ou Criar a conta do Administrador no Firebase Auth
  try {
    const existingUser = await auth.getUserByEmail(adminEmail);
    adminUid = existingUser.uid;
    console.log(`👤 Usuário Admin já existente encontrado no Firebase Auth (UID: ${adminUid}).`);
  } catch {
    console.log(`✨ Criando nova conta de Administrador (${adminEmail})...`);
    const newUser = await auth.createUser({
      email: adminEmail,
      password: adminPassword,
      displayName: 'Administrador Tempera',
    });
    adminUid = newUser.uid;
    console.log(`✅ Conta Admin criada com sucesso (UID: ${adminUid}).`);
  }

  // 3. Promover a conta para a Role de ADMIN (Claims + Firestore)
  await adminService.setUserRole(adminUid, 'ADMIN' as any);

  console.log('🎉 Seed de Administrador finalizada com sucesso de forma totalmente segura!');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('❌ Erro durante a execução do Seed:', err);
  process.exit(1);
});
