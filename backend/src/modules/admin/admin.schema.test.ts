import { describe, it, expect } from 'vitest';
import { updateUserRoleSchema } from './admin.schema.js';
import { UserRole } from '../auth/auth.schema.js';

describe('Admin Schemas Validation', () => {
  it('deve aceitar roles válidas (USER e ADMIN)', () => {
    const validUser = updateUserRoleSchema.safeParse({ role: UserRole.USER });
    expect(validUser.success).toBe(true);

    const validAdmin = updateUserRoleSchema.safeParse({ role: UserRole.ADMIN });
    expect(validAdmin.success).toBe(true);
  });

  it('deve rejeitar roles inválidas', () => {
    const invalid = updateUserRoleSchema.safeParse({ role: 'SUPER_ADMIN' });
    expect(invalid.success).toBe(false);
  });
});
