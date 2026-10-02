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

  test('deve bloquear imediatamente perguntas com substâncias químicas ou tóxicas', async () => {
    const resDetergente = await askAiChef('posso colocar um pouco de detergente para dar espuma?');
    expect(resDetergente.topic).toBe('alerta-seguranca');
    expect(resDetergente.answer).toContain('Alerta Crítico de Segurança');
    expect(resDetergente.answer).toContain('tóxica');

    const resCloro = await askAiChef('posso usar cloro na comida?');
    expect(resCloro.topic).toBe('alerta-seguranca');
    expect(resCloro.answer).toContain('imprópria para consumo humano');
  });

  test('deve alertar sobre biossegurança alimentar ao perguntar sobre lavar frango cru', async () => {
    const res = await askAiChef('devo lavar frango na pia antes de cozinhar?');
    expect(res).toBeDefined();
    expect(res.answer).toContain('NUNCA lave frango cru na pia');
    expect(res.answer).toMatch(/salmonella|bactérias/i);
  });

  test('deve sugerir substituição precisa para manteiga', async () => {
    const res = await askAiChef('como substituo a manteiga?');
    expect(res).toBeDefined();
    expect(res.answer.toLowerCase()).toMatch(/azeite|óleo de coco|oleo de coco/);
  });

  test('deve orientar sobre como salvar arroz queimado', async () => {
    const res = await askAiChef('meu arroz queimou o fundo, o que faço?');
    expect(res).toBeDefined();
    expect(res.answer.toLowerCase()).toMatch(/pão|pao|desligue o fogo/);
  });

  test('deve retornar conselho amigável padrão quando a pergunta for genérica', async () => {
    const res = await askAiChef('qualquer dúvida geral');
    expect(res).toBeDefined();
    expect(res.answer).toContain('Chef Nano recomenda');
  });
});
