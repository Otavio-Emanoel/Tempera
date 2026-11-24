/**
 * Tratamento humanizado de erros para usuários leigos (Mobile).
 * Converte códigos técnicos de API, falhas de rede e exceções do sistema
 * em mensagens acolhedoras, claras e em português coloquial, sem jargões técnicos.
 */

export type FriendlyErrorContext =
  | 'carregar'
  | 'gerar-ia'
  | 'exportar'
  | 'remover'
  | 'avaliar'
  | 'carregar-receita'
  | 'autenticacao'
  | 'pagamento'
  | 'midia'
  | 'perfil'
  | 'receita'
  | 'lista'
  | 'geral';

export interface FriendlyErrorInfo {
  title: string;
  message: string;
  buttonText: string;
  isAuthError: boolean;
  isNetworkError: boolean;
}

const TECHNICAL_SUBSTRINGS = [
  '.env',
  'api_key',
  'asaas_api_key',
  'asaas_environment',
  'next_public_',
  'expo_public_',
  'process.env',
  'backend/',
  'frontend/',
  'defina ',
  'asaas',
  'gateway',
  'webhook',
  'sandbox',
  'firebase',
  'firestore',
  'emulator',
  'fastify',
  'zod',
  'prisma',
  'redis',
  'ollama',
  'gemini',
  'openai',
  'groq',
  'vosk',
  'mediapipe',
  'webview',
  'expo go',
  'worker crash',
  'worker error',
  'docker',
  'npm run',
  'http://',
  'https://',
  'localhost',
  '127.0.0.1',
  '10.0.2.2',
  'econnrefused',
  'enotfound',
  'etimedout',
  'failed to fetch',
  'network request failed',
  'networkerror',
  'network error',
  'err_',
  'cors',
  'status code',
  'erro na requisição',
  'http 4',
  'http 5',
  'body/',
  'must be',
  'f_validation',
  'validation',
  'jwt',
  'bearer',
  'oauth',
  'csrf',
  'stack',
  'exception',
  'undefined',
  'syntaxerror',
  'typeerror',
  'referenceerror',
  '/api/',
  'tempera api',
  'timeout loading',
  'failed to load',
  'not defined',
  'permission denied',
  'requested device not found',
  'notallowederror',
  'notfounderror',
  'aborterror',
  'could not start video source',
  'bad-grammar',
  'language-not-supported',
  'service-not-allowed',
  'audio-capture',
];

const TECHNICAL_WORD_PATTERNS = [
  /\bapi\b/i,
  /\bjson\b/i,
  /\bnull\b/i,
  /\berror\b/i,
  /\btimeout\b/i,
  /\bpopup\b/i,
  /\bpop-ups\b/i,
  /\bexpo\b/i,
];

function extractErrorDetails(error: unknown): {
  statusCode?: number;
  errorCode?: string;
  rawMessage: string;
} {
  if (error && typeof error === 'object') {
    const err = error as Record<string, unknown>;
    const statusCode =
      typeof err.statusCode === 'number'
        ? err.statusCode
        : typeof err.status === 'number'
          ? err.status
          : undefined;
    const errorCode = typeof err.errorCode === 'string' ? err.errorCode : undefined;
    const rawMessage = typeof err.message === 'string' ? err.message : '';
    return { statusCode, errorCode, rawMessage };
  }

  if (typeof error === 'string') {
    return { rawMessage: error };
  }

  return { rawMessage: '' };
}

/**
 * Detecta se uma mensagem contém termos técnicos, nomes de SDKs/provedores,
 * variáveis de ambiente, rotas, códigos internos ou textos crus em inglês.
 */
export function isTechnicalErrorMessage(rawMessage: string): boolean {
  const trimmed = rawMessage.trim();
  if (!trimmed) return false;

  const lower = trimmed.toLowerCase();
  if (TECHNICAL_SUBSTRINGS.some((token) => lower.includes(token))) {
    return true;
  }

  return TECHNICAL_WORD_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function isCleanUserMessage(rawMessage: string): boolean {
  const trimmed = rawMessage.trim();
  return trimmed.length >= 5 && trimmed.length <= 180 && !isTechnicalErrorMessage(trimmed);
}

function getContextualFallback(context: FriendlyErrorContext): FriendlyErrorInfo {
  switch (context) {
    case 'pagamento':
      return {
        title: 'Pagamento Indisponível no Momento',
        message:
          'Nosso sistema de pagamento via PIX está temporariamente indisponível. Tente novamente em alguns instantes.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'autenticacao':
      return {
        title: 'Não Foi Possível Continuar',
        message:
          'Não conseguimos validar seus dados de acesso agora. Confira as informações e tente novamente.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'midia':
      return {
        title: 'Não Consegui Enviar o Arquivo',
        message:
          'Houve um imprevisto ao enviar sua imagem ou vídeo. Verifique o arquivo escolhido e tente novamente.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'perfil':
      return {
        title: 'Não Consegui Atualizar o Perfil',
        message:
          'Houve um imprevisto ao salvar as alterações do seu perfil. Tente novamente em alguns instantes.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'receita':
      return {
        title: 'Não Consegui Salvar a Receita',
        message:
          'Tivemos um contratempo ao processar sua receita. Tente novamente em alguns instantes.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'lista':
      return {
        title: 'Não Consegui Atualizar a Lista',
        message:
          'Tivemos uma dificuldade ao atualizar sua lista de compras agora. Tente novamente em instantes.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'avaliar':
      return {
        title: 'Não Consegui Publicar a Avaliação',
        message:
          'Houve um imprevisto ao registrar sua avaliação na receita. Verifique sua conexão e tente novamente.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'carregar-receita':
      return {
        title: 'Não Consegui Carregar a Receita',
        message:
          'Tivemos uma dificuldade para buscar as informações desta receita agora. Que tal tentar mais uma vez?',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'carregar':
      return {
        title: 'Não Consegui Carregar o Cardápio',
        message:
          'Tivemos uma dificuldade para buscar seu planejamento semanal. Que tal tentar mais uma vez?',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'gerar-ia':
      return {
        title: 'Não Consegui Gerar o Cardápio',
        message:
          'Não foi possível criar as sugestões automáticas neste momento. Verifique sua conexão e tente novamente.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'exportar':
      return {
        title: 'Falha ao Enviar para as Compras',
        message:
          'Não conseguimos transferir os ingredientes para sua Lista de Compras agora. Tente mais uma vez em instantes.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };

    case 'remover':
      return {
        title: 'Não Consegui Remover o Prato',
        message:
          'Houve um imprevisto ao retirar esta refeição do seu cardápio. Tente novamente em alguns segundos.',
        buttonText: 'Entendi',
        isAuthError: false,
        isNetworkError: false,
      };

    default:
      return {
        title: 'Ops! Algo Deu Errado',
        message:
          'Tivemos um contratempo inesperado ao processar seu pedido. Toque no botão abaixo para tentar novamente.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };
  }
}

export function getFriendlyErrorMessage(
  error: unknown,
  context: FriendlyErrorContext = 'geral'
): FriendlyErrorInfo {
  const { statusCode, errorCode, rawMessage } = extractErrorDetails(error);
  const lowerRaw = rawMessage.toLowerCase();
  const lowerCode = (errorCode || '').toLowerCase();

  // 1. Erros de Pagamento / Gateway indisponível (nunca vazar Asaas / .env / API_KEY)
  const isGatewayIssue =
    lowerRaw.includes('asaas') ||
    lowerRaw.includes('gateway') ||
    lowerRaw.includes('asaas_api_key') ||
    lowerRaw.includes('asaas_environment') ||
    lowerRaw.includes('webhook');

  if (isGatewayIssue || (context === 'pagamento' && statusCode !== undefined && statusCode >= 500)) {
    if (lowerRaw.includes('dados inválidos') || lowerRaw.includes('cpf') || lowerRaw.includes('cnpj')) {
      return {
        title: 'Dados Inválidos para Pagamento',
        message: 'Verifique se o CPF ou CNPJ informado está correto e tente novamente.',
        buttonText: 'Revisar Dados',
        isAuthError: false,
        isNetworkError: false,
      };
    }

    return {
      title: 'Pagamento Indisponível no Momento',
      message:
        'Nosso sistema de pagamento via PIX está temporariamente indisponível. Tente novamente em alguns instantes.',
      buttonText: 'Entendi',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 2. Autenticação (diferenciar login inválido de sessão expirada)
  const looksLikeExpiredSession =
    lowerCode.includes('token') ||
    lowerCode.includes('expired') ||
    lowerCode.includes('unauthorized') ||
    lowerRaw.includes('token') ||
    lowerRaw.includes('jwt') ||
    lowerRaw.includes('unauthorized') ||
    lowerRaw.includes('expirad') ||
    lowerRaw.includes('não autenticado') ||
    lowerRaw.includes('requer autenticação');

  if (context === 'autenticacao' && statusCode === 401 && !looksLikeExpiredSession) {
    return {
      title: 'Não Foi Possível Entrar',
      message: isCleanUserMessage(rawMessage)
        ? rawMessage.trim()
        : 'E-mail ou senha incorretos. Verifique seus dados e tente novamente.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  const isAuth =
    statusCode === 401 ||
    looksLikeExpiredSession ||
    (lowerCode.includes('auth') && context !== 'autenticacao' && statusCode !== 409 && statusCode !== 400);

  if (isAuth) {
    return {
      title: 'Sua Sessão Expirou',
      message: 'Por segurança, sua sessão foi encerrada. Faça login novamente para continuar.',
      buttonText: 'Fazer Login',
      isAuthError: true,
      isNetworkError: false,
    };
  }

  // 3. Sem Conexão / Falha de Rede (Status 0 ou NETWORK_ERROR)
  const isNetwork =
    statusCode === 0 ||
    lowerCode.includes('network') ||
    lowerCode.includes('offline') ||
    lowerRaw.includes('falha de conexão') ||
    lowerRaw.includes('network request failed') ||
    lowerRaw.includes('networkerror') ||
    lowerRaw.includes('failed to fetch') ||
    lowerRaw.includes('econnrefused') ||
    lowerRaw.includes('sem conexão') ||
    lowerRaw.includes('sem internet') ||
    lowerRaw.includes('offline');

  if (isNetwork) {
    return {
      title: 'Sem Conexão com a Internet',
      message:
        'Não conseguimos conectar à internet. Verifique se o seu Wi-Fi ou dados móveis estão ligados e tente novamente.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: true,
    };
  }

  // 4. Timeout / Limite de tempo (408 / AbortError)
  const isTimeout =
    statusCode === 408 ||
    lowerCode.includes('timeout') ||
    lowerRaw.includes('timeout') ||
    lowerRaw.includes('aborterror') ||
    lowerRaw.includes('demorou');

  if (isTimeout) {
    if (context === 'gerar-ia') {
      return {
        title: 'Chef Nano está Ocupado',
        message:
          'O Chef Nano está processando muitas receitas ao mesmo tempo e demorou para responder. Toque em Tentar Novamente.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };
    }
    return {
      title: 'Conexão Demorou Demais',
      message: 'A conexão demorou mais do que o esperado. Verifique sua internet e tente novamente.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 5. Limite diário de IA ou Cota Esgotada (402)
  const isQuota =
    statusCode === 402 ||
    lowerCode.includes('quota') ||
    lowerRaw.includes('cota') ||
    lowerRaw.includes('limite diário');

  if (isQuota) {
    return {
      title: 'Limite Diário Atingido',
      message:
        'Você atingiu o limite diário gratuito por hoje. Volte amanhã ou conheça o plano Tempera Chef.',
      buttonText: 'Entendi',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 6. Serviço temporariamente indisponível / IA ocupada (503)
  const isAiContext =
    context === 'gerar-ia' ||
    lowerCode.includes('ai_service') ||
    lowerRaw.includes('ollama') ||
    lowerRaw.includes('inteligência artificial');

  if (statusCode === 503 || isAiContext) {
    if (isAiContext) {
      return {
        title: 'Chef Nano está Ocupado',
        message:
          'O Chef Nano está processando muitas receitas ao mesmo tempo e demorou para responder. Toque em Tentar Novamente.',
        buttonText: 'Tentar Novamente',
        isAuthError: false,
        isNetworkError: false,
      };
    }

    return {
      title: 'Serviço Temporariamente Indisponível',
      message: 'O serviço está temporariamente indisponível. Tente novamente em alguns instantes.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 7. Muitas Requisições (429)
  if (statusCode === 429 || lowerCode.includes('rate_limit')) {
    return {
      title: 'Muita Calma na Cozinha!',
      message: 'Recebemos muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.',
      buttonText: 'Aguardar um Pouco',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 8. Permissão negada (403)
  if (statusCode === 403) {
    return {
      title: 'Acesso Não Permitido',
      message: isCleanUserMessage(rawMessage)
        ? rawMessage.trim()
        : 'Você não tem permissão para realizar esta ação.',
      buttonText: 'Entendi',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 9. Não encontrado (404)
  if (statusCode === 404 || lowerCode.includes('not_found')) {
    return {
      title: 'Item Não Encontrado',
      message: isCleanUserMessage(rawMessage)
        ? rawMessage.trim()
        : 'Não encontramos o item solicitado. Ele pode ter sido alterado ou removido.',
      buttonText: 'Entendi',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 10. Conflito (409)
  if (statusCode === 409) {
    return {
      title: 'Dados Já Cadastrados',
      message: isCleanUserMessage(rawMessage)
        ? rawMessage.trim()
        : 'Já existe um registro com esses dados. Confira as informações e tente novamente.',
      buttonText: 'Revisar',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 11. Erro interno do servidor (500+)
  if (statusCode !== undefined && statusCode >= 500) {
    return {
      title: 'Instabilidade Temporária',
      message: 'Passamos por uma instabilidade momentânea. Tente novamente em alguns instantes.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 12. Validação (400 / Schema Fastify / Zod)
  const isValidation =
    statusCode === 400 ||
    lowerRaw.includes('must be equal') ||
    lowerRaw.includes('body/') ||
    lowerRaw.includes('inclusivetags') ||
    lowerRaw.includes('must be') ||
    lowerRaw.includes('validation') ||
    lowerCode.includes('f_validation') ||
    lowerCode.includes('validation');

  if (isValidation) {
    if (isCleanUserMessage(rawMessage)) {
      return {
        title: 'Verifique os Dados',
        message: rawMessage.trim(),
        buttonText: 'Revisar',
        isAuthError: false,
        isNetworkError: false,
      };
    }
    if (context === 'avaliar') {
      return {
        title: 'Verifique os Dados da Avaliação',
        message:
          'Algumas opções selecionadas não estavam no formato esperado. Confira a nota e tente novamente.',
        buttonText: 'Ajustar Avaliação',
        isAuthError: false,
        isNetworkError: false,
      };
    }
    if (context === 'pagamento') {
      return {
        title: 'Dados Inválidos para Pagamento',
        message: 'Verifique os dados informados para o pagamento e tente novamente.',
        buttonText: 'Revisar Dados',
        isAuthError: false,
        isNetworkError: false,
      };
    }
    return {
      title: 'Informações Incompletas',
      message: 'Alguns dados não foram preenchidos corretamente. Revise as informações e tente novamente.',
      buttonText: 'Revisar',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 13. Caso geral: preserva mensagem de negócio limpa ou aplica fallback contextual
  if (isCleanUserMessage(rawMessage)) {
    return {
      title: 'Ops! Algo Deu Errado',
      message: rawMessage.trim(),
      buttonText: 'Entendi',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  return getContextualFallback(context);
}

/**
 * Converte qualquer erro desconhecido em uma string segura e amigável ao usuário,
 * preservando mensagens de negócio legíveis e bloqueando jargões técnicos.
 */
export function sanitizeErrorMessage(
  error: unknown,
  fallback?: string,
  context: FriendlyErrorContext = 'geral'
): string {
  const { statusCode, errorCode, rawMessage } = extractErrorDetails(error);
  const friendly = getFriendlyErrorMessage(error, context);

  const lowerRaw = rawMessage.toLowerCase();
  const hasSpecificHandling =
    lowerRaw.includes('asaas') ||
    lowerRaw.includes('gateway') ||
    lowerRaw.includes('webhook') ||
    statusCode === 0 ||
    statusCode === 401 ||
    statusCode === 402 ||
    statusCode === 403 ||
    statusCode === 404 ||
    statusCode === 408 ||
    statusCode === 409 ||
    statusCode === 429 ||
    (statusCode !== undefined && statusCode >= 400) ||
    Boolean(errorCode) ||
    isTechnicalErrorMessage(rawMessage);

  if (hasSpecificHandling) {
    return friendly.message;
  }

  if (isCleanUserMessage(rawMessage)) {
    return rawMessage.trim();
  }

  return fallback || friendly.message;
}
