import { z } from 'zod';
import { UserRole } from '../auth/auth.schema.js';

// Schema para alteração de role de usuário pelo Admin
export const updateUserRoleSchema = z.object({
  role: z.nativeEnum(UserRole, { required_error: 'Role é obrigatório (USER ou ADMIN)' }),
});

export type UpdateUserRoleDTO = z.infer<typeof updateUserRoleSchema>;
