import { z } from 'zod';

// Interface do perfil de usuário armazenado no Firestore (coleção 'users')
export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  dietaryRestrictions: string[]; // ex: ['lactose', 'gluten', 'amendoim']
  textureAversions: string[];    // ex: ['pastoso', 'crocante', 'viscoso']
  accessibilitySettings: {
    voiceControlEnabled: boolean;
    gestureControlEnabled: boolean;
    highContrastMode: boolean;
    largeFont: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

// Schema de atualização de perfil do usuário via API
export const updateProfileSchema = z.object({
  displayName: z.string().min(2, 'Nome deve ter no mínimo 2 caracteres').optional(),
  photoURL: z.string().url('URL da foto inválida').nullable().optional(),
  dietaryRestrictions: z.array(z.string()).optional(),
  textureAversions: z.array(z.string()).optional(),
  accessibilitySettings: z.object({
    voiceControlEnabled: z.boolean().optional(),
    gestureControlEnabled: z.boolean().optional(),
    highContrastMode: z.boolean().optional(),
    largeFont: z.boolean().optional(),
  }).optional(),
});

export type UpdateProfileDTO = z.infer<typeof updateProfileSchema>;
