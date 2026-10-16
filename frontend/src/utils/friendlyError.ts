/**
 * Tratamento humanizado de erros para usuários leigos (Frontend Web).
 * Converte códigos técnicos de API, falhas de rede e exceções do sistema
 * em mensagens acolhedoras, claras e em português coloquial, sem jargões técnicos.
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
  context: 'carregar' | 'gerar-ia' | 'exportar' | 'remover' | 'geral' = 'geral'
): FriendlyErrorInfo {
  let statusCode: number | undefined;
  let errorCode: string | undefined;
  let rawMessage = '';

  if (error && typeof error === 'object') {
    const err = error as any;
    statusCode = typeof err.statusCode === 'number' ? err.statusCode : typeof err.status === 'number' ? err.status : undefined;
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

  // 2. Sem Conexão / Falha de Rede (Status 0 ou NETWORK_ERROR)
  const isNetwork =
    statusCode === 0 ||
    lowerCode.includes('network') ||
    lowerRaw.includes('falha de conexão') ||
    lowerRaw.includes('failed to fetch') ||
    lowerRaw.includes('network error') ||
    lowerRaw.includes('networkerror') ||
    lowerRaw.includes('sem internet') ||
    lowerRaw.includes('offline');

  if (isNetwork) {
    return {
      title: 'Sem Conexão com a Internet',
      message:
        'Não conseguimos conectar aos servidores. Verifique se a sua conexão com a internet está ativa e tente novamente.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: true,
    };
  }

  // 3. Limite diário de IA ou Cota Esgotada (402)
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

  // 4. Instabilidade ou Timeout da IA (503)
  if (statusCode === 503 || lowerCode.includes('ai') || lowerRaw.includes('ia') || lowerRaw.includes('timeout')) {
    return {
      title: 'Chef Nano está Ocupado',
      message:
        'O Chef Nano está processando muitas receitas ao mesmo tempo e demorou para responder. Toque em Tentar Novamente para gerar seu cardápio.',
      buttonText: 'Tentar Novamente',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 5. Muitas Requisições (429)
  if (statusCode === 429 || lowerCode.includes('rate_limit')) {
    return {
      title: 'Muita Calma na Cozinha!',
      message:
        'Recebemos muitos pedidos seguidos. Respire fundo, aguarde alguns segundinhos e tente novamente.',
      buttonText: 'Aguardar um Pouco',
      isAuthError: false,
      isNetworkError: false,
    };
  }

  // 6. Mensagens contextuais
  switch (context) {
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
