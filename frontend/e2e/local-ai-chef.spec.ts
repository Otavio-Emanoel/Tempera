import { test, expect } from '@playwright/test';
import { askAiChef } from '../src/services/ai/localAiChef';

test.describe('Testes Unitários: Assistente Culinário Local (localAiChef)', () => {
  test('deve responder com sugestão de substituição para ovo', async () => {
    const res = await askAiChef('como substituo o ovo nesta receita?');
    expect(res).toBeDefined();
    expect(res.answer.toLowerCase()).toMatch(/chia|banana/);
    expect(res.source).toBeDefined();
  });

  test('deve responder com sugestão de substituição para leite de vaca', async () => {
    const res = await askAiChef('qual o melhor substituto para o leite?');
    expect(res).toBeDefined();
    expect(res.answer.toLowerCase()).toMatch(/aveia|amêndoas|amendoas/);
  });

  test('deve responder com sugestão de substituição para queijo', async () => {
    const res = await askAiChef('posso trocar o queijo por algo sem lactose?');
    expect(res).toBeDefined();
    expect(res.answer.toLowerCase()).toMatch(/castanhas|levedura|tofu/);
  });

  test('deve fornecer dica de como salvar prato com excesso de sal', async () => {
    const res = await askAiChef('coloquei muito sal na comida, como conserto?');
    expect(res).toBeDefined();
    expect(res.answer.toLowerCase()).toMatch(/batata|limão|limao|líquido|liquido/);
  });

  test('deve orientar sobre temperatura e fogo', async () => {
    const res = await askAiChef('qual a temperatura ideal do fogo?');
    expect(res).toBeDefined();
    expect(res.answer.toLowerCase()).toContain('fogo médio');
  });

  test('deve retornar conselho amigável padrão quando a pergunta for genérica', async () => {
    const res = await askAiChef('qualquer dúvida geral');
    expect(res).toBeDefined();
    expect(res.answer).toContain('Chef Nano recomenda');
  });
});
