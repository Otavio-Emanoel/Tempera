import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  lgpdConsentInputSchema,
  updateLgpdConsentSchema,
  CURRENT_TERMS_VERSION,
  CulinaryLiteracyLevel,
  UserRole,
} from './auth.schema.js';

describe('Auth Schemas Validation', () => {
  describe('registerSchema', () => {
    it('deve validar com sucesso um payload válido de cadastro', () => {
      const validData = {
        email: 'chef@tempera.com.br',
        password: 'Password123',
        displayName: 'Chef Tempera',
        birthDate: '1995-05-20',
        culinaryLiteracyLevel: CulinaryLiteracyLevel.INTERMEDIATE,
        dietaryRestrictions: ['gluten', 'lactose'],
        textureAversions: ['crocante'],
        accessibilitySettings: {
          voiceControlEnabled: true,
          gestureControlEnabled: false,
          highContrastMode: false,
          largeFont: true,
        },
      };

      const result = registerSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe(validData.email);
        expect(result.data.culinaryLiteracyLevel).toBe(CulinaryLiteracyLevel.INTERMEDIATE);
      }
    });

    it('deve aplicar o valor padrão BEGINNER para culinaryLiteracyLevel quando não fornecido', () => {
      const minimalData = {
        email: 'iniciante@tempera.com.br',
        password: 'SecretPassword123',
      };

      const result = registerSchema.safeParse(minimalData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.culinaryLiteracyLevel).toBe(CulinaryLiteracyLevel.BEGINNER);
      }
    });

    it('deve rejeitar e-mail inválido', () => {
      const invalidData = {
        email: 'email-invalido',
        password: 'Password123',
      };

      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('deve rejeitar senha com menos de 6 caracteres', () => {
      const invalidData = {
        email: 'user@tempera.com.br',
        password: '123',
      };

      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('deve rejeitar formato de data de nascimento inválido', () => {
      const invalidData = {
        email: 'user@tempera.com.br',
        password: 'Password123',
        birthDate: '20-05-1995', // Formato incorreto (espera YYYY-MM-DD)
      };

      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('deve validar login com email e senha válidos', () => {
      const validData = {
        email: 'user@tempera.com.br',
        password: 'MyStrongPassword123',
      };

      const result = loginSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('deve rejeitar login com email vazio ou formato inválido', () => {
      const invalidData = {
        email: 'invalid-email',
        password: 'Password123',
      };

      const result = loginSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('deve rejeitar login com senha vazia', () => {
      const invalidData = {
        email: 'user@tempera.com.br',
        password: '',
      };

      const result = loginSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });

  describe('updateProfileSchema', () => {
    it('deve permitir atualização parcial de campos de preferências', () => {
      const updateData = {
        displayName: 'Novo Nome',
        culinaryLiteracyLevel: CulinaryLiteracyLevel.ADVANCED,
        dietaryRestrictions: ['amendoim'],
        accessibilitySettings: {
          gestureControlEnabled: true,
        },
      };

      const result = updateProfileSchema.safeParse(updateData);
      expect(result.success).toBe(true);
    });

    it('deve aceitar photoURL nula ou válida', () => {
      const withValidUrl = updateProfileSchema.safeParse({ photoURL: 'https://images.tempera.com/avatar.png' });
      expect(withValidUrl.success).toBe(true);

      const withNanoPreset = updateProfileSchema.safeParse({ photoURL: '/avatars/nano/nano-classic.png' });
      expect(withNanoPreset.success).toBe(true);

      const withNullUrl = updateProfileSchema.safeParse({ photoURL: null });
      expect(withNullUrl.success).toBe(true);

      const withInvalidUrl = updateProfileSchema.safeParse({ photoURL: 'not-a-url' });
      expect(withInvalidUrl.success).toBe(false);

      const withInvalidPresetPath = updateProfileSchema.safeParse({ photoURL: '/avatars/nano/../secret.png' });
      expect(withInvalidPresetPath.success).toBe(false);
    });
  });

  describe('sanitizeText', () => {
    it('deve limpar tags de script, iframe, manipuladores de evento e esquemas javascript', async () => {
      const { sanitizeText } = await import('./auth.schema.js');
      const attack = '<script>alert("xss")</script><iframe src="evil.com"></iframe><img src=x onerror=alert(1)>javascript:steal() Feijão';
      const cleaned = sanitizeText(attack);
      expect(cleaned).toBe('steal() Feijão');
    });

    it('deve remover caracteres nulos e caracteres de controle perigosos', async () => {
      const { sanitizeText } = await import('./auth.schema.js');
      const attack = 'Arroz\0\u0007 com \u001Fbrócolis';
      const cleaned = sanitizeText(attack);
      expect(cleaned).toBe('Arroz com brócolis');
    });
  });

  describe('LGPD consent schemas', () => {
    it('deve validar lgpdConsentInputSchema aplicando defaults da versão vigente', () => {
      const parsed = lgpdConsentInputSchema.parse({});
      expect(parsed).toEqual({
        termsAccepted: true,
        privacyAccepted: true,
        sensitiveHealthDataConsent: true,
        aiPersonalizationConsent: true,
        termsVersion: CURRENT_TERMS_VERSION,
      });
    });

    it('deve validar updateLgpdConsentSchema permitindo revogação parcial', () => {
      const parsed = updateLgpdConsentSchema.safeParse({
        sensitiveHealthDataConsent: false,
        aiPersonalizationConsent: true,
      });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.sensitiveHealthDataConsent).toBe(false);
        expect(parsed.data.aiPersonalizationConsent).toBe(true);
      }
    });

    it('deve aceitar registerSchema com objeto lgpdConsent', () => {
      const parsed = registerSchema.safeParse({
        email: 'lgpd@tempera.com.br',
        password: 'Password123',
        lgpdConsent: {
          termsAccepted: true,
          privacyAccepted: true,
          sensitiveHealthDataConsent: false,
          aiPersonalizationConsent: true,
          termsVersion: '1.0.0',
        },
      });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.lgpdConsent?.sensitiveHealthDataConsent).toBe(false);
        expect(parsed.data.lgpdConsent?.termsVersion).toBe('1.0.0');
      }
    });
  });
});
