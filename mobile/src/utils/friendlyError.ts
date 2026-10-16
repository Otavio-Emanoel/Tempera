/**
 * Tratamento humanizado de erros para usuários leigos.
 * Converte códigos técnicos de API, falhas de rede e exceções do sistema
 * em mensagens acolhedoras, claras e em português coloquial, sem jargões.
 */

export interface FriendlyErrorInfo {
  title: string;
  message: string;
  buttonText: string;
  isAuthError: boolean;
  isNetworkError: boolean;
}

export function getFriendlyErrorMessage(
  error: unknown,
  context: 'carregar' | 'gerar-ia' | 'exportar' | 'remover' | 'avaliar' | 'carregar-receita' | 'geral' = 'geral'
): FriendlyErrorInfo {
  let statusCode: number | undefined;
  let errorCode: string | undefined;
  let rawMessage = '';

  if (error && typeof error === 'object') {
    const err = error as any;
    statusCode = typeof err.statusCode === 'number' ? err.statusCode : undefined;
    errorCode = typeof err.errorCode === 'string' ? err.errorCode : undefined;
    rawMessage = typeof err.message === 'string' ? err.message : '';
  } else if (typeof error === 'string') {
    rawMessage = error;
  }

  const lowerRaw = rawMessage.toLowerCase();
  const lowerCode = (errorCode || '').toLowerCase();

  // 1. Erros de Autenticação / Sessão Expirada / Token Inválido (401)
  const isAuth =
    statusCode === 401 ||
    lowerCode.includes('auth') ||
    lowerCode.includes('token') ||
    lowerRaw.includes('token') ||
    lowerRaw.includes('jwt') ||
    lowerRaw.includes('unauthorized') ||
    lowerRaw.includes('expirado') ||
    lowerRaw.includes('não autenticado');

  if (isAuth) {
    return {
      title: 'Sua Sessão Expirou',
      message:
        'Por segurança, sua sessão foi encerrada. Basta fazer login novamente para continuar acessando seu cardápio e receitas.',
      buttonText: 'Fazer Login',
      isAuthError: true,
      isNetworkError: false,
    };
  }

  // 2. Sem Conexão / Falha de Rede / Servidor Inacessível (Status 0 ou NETWORK_ERROR)
  const isNetwork =
    statusCode === 0 ||
    lowerCode.includes('network') ||
    lowerRaw.includes('falha de conexão') ||
    lowerRaw.includes('network request failed') ||
    lowerRaw.includes('networkerror') ||
    lowerRaw.includes('failed to fetch') ||
    lowerRaw.includes('econnrefused') ||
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

  // 3. Limite diário de IA ou Cota Esgotada (402 / AI_QUOTA_EXCEEDED)
  const isQuota =
    statusCode === 402 ||
    lowerCode.includes('quota') ||
    lowerRaw.includes('cota') ||
    lowerRaw.includes('limite diário');

  if (isQuota) {
    return {
      title: 'Limite Diário do Chef Nano',
      message:
        'Você já utilizou todas as suas gerações gratuitas de cardápio por hoje. Que tal experimentar o plano Tempera Chef ou voltar amanhã?',
      buttonText: 'Entendi',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 4. Inteligência Artificial Ocupada / Timeout (503 / AI_SERVICE_UNAVAILABLE)
  const isAiBusy =
    statusCode === 503 ||
    lowerCode.includes('ai_service') ||
    lowerRaw.includes('ollama') ||
    lowerRaw.includes('timeout') ||
    lowerRaw.includes('ia') ||
    context === 'gerar-ia';

  if (isAiBusy && (statusCode === 503 || lowerCode.includes('ai') || lowerRaw.includes('ia') || lowerRaw.includes('timeout'))) {
    return {
      title: 'Chef Nano está Ocupado',
      message:
        'O Chef Nano está processando muitas receitas ao mesmo tempo e demorou para responder. Toque em Tentar Novamente para gerar seu cardápio.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 5. Muitas Requisições Seguidas / Rate Limit (429)
  const isRateLimit = statusCode === 429 || lowerCode.includes('rate_limit');
  if (isRateLimit) {
    return {
      title: 'Muita Calma na Cozinha!',
      message:
        'Recebemos muitos pedidos seguidos. Respire fundo, aguarde alguns segundinhos e tente novamente.',
      buttonText: 'Aguardar um Pouco',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 6. Não Encontrado (404 / NOT_FOUND)
  if (statusCode === 404 || lowerCode.includes('not_found')) {
    return {
      title: 'Item Não Encontrado',
      message:
        'A receita ou refeição procurada não foi encontrada. Ela pode ter sido alterada ou removida.',
      buttonText: 'Entendi',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 7. Instabilidade no Servidor (500)
  if (statusCode && statusCode >= 500) {
    return {
      title: 'Instabilidade Temporária',
      message:
        'Nossa cozinha digital passou por uma instabilidade momentânea. Já estamos ajustando tudo! Tente novamente em instantes.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 8. Erro de Validação de Dados / Parâmetros Incorretos (400 ou Schema Fastify/Zod)
  const isValidation =
    statusCode === 400 ||
    lowerRaw.includes('must be equal') ||
    lowerRaw.includes('body/') ||
    lowerRaw.includes('inclusivetags') ||
    lowerRaw.includes('must be') ||
    lowerRaw.includes('validation') ||
    lowerCode.includes('f_validation');

  if (isValidation) {
    if (context === 'avaliar') {
      return {
        title: 'Verifique os Dados da Avaliação',
        message:
          'Algumas opções selecionadas não estavam no formato esperado. Por favor, confira a nota e as características escolhidas e tente novamente.',
        buttonText: 'Ajustar Avaliação',
        isAuthError: false,
        isNetworkError: false,
      };
    }
    return {
      title: 'Informações Incompletas',
      message:
        'Não foi possível concluir a ação porque alguns dados não estavam preenchidos corretamente. Por favor, revise as informações.',
      buttonText: 'Revisar',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 9. Mensagens por contexto amigável
  switch (context) {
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
      // Se a mensagem original já for um texto limpo em português sem URLs nem jargões técnicos:
      const hasTechJargon =
        lowerRaw.includes('http') ||
        lowerRaw.includes('api') ||
        lowerRaw.includes('undefined') ||
        lowerRaw.includes('null') ||
        lowerRaw.includes('error') ||
        lowerRaw.includes('exception') ||
        lowerRaw.includes('stack') ||
        lowerRaw.includes('status code');

      if (rawMessage.length > 5 && rawMessage.length < 150 && !hasTechJargon) {
        return {
          title: 'Ops! Algo Deu Errado',
          message: rawMessage,
          buttonText: 'Entendi',
          isAuthError: false,
          isNetworkError: false,
        };
      }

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
