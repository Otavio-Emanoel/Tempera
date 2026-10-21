#!/usr/bin/env python3
"""
Script para geração automática do documento Word (.docx) contendo a Modelagem Entidade-Relacionamento
e o Dicionário de Dados do Projeto Tempera para o TCC, em estrita conformidade com as normas ABNT.
"""

import sys
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'''
        <w:tcMar {nsdecls("w")}>
            <w:top w:w="{top}" w:type="dxa"/>
            <w:bottom w:w="{bottom}" w:type="dxa"/>
            <w:left w:w="{left}" w:type="dxa"/>
            <w:right w:w="{right}" w:type="dxa"/>
        </w:tcMar>
    ''')
    tcPr.append(tcMar)

def create_table(doc, headers, rows_data, col_widths=None):
    table = doc.add_table(rows=len(rows_data) + 1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False

    # Header Row
    hdr_cells = table.rows[0].cells
    for i, header_text in enumerate(headers):
        hdr_cells[i].text = header_text
        set_cell_background(hdr_cells[i], "1E293B")
        set_cell_margins(hdr_cells[i], top=120, bottom=120, left=140, right=140)
        p = hdr_cells[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        for run in p.runs:
            run.font.bold = True
            run.font.color.rgb = RGBColor(255, 255, 255)
            run.font.size = Pt(9.5)
            run.font.name = "Arial"

    # Data Rows
    for r_idx, row in enumerate(rows_data):
        row_cells = table.rows[r_idx + 1].cells
        bg_color = "F8FAFC" if r_idx % 2 == 0 else "FFFFFF"
        for c_idx, val in enumerate(row):
            row_cells[c_idx].text = str(val)
            set_cell_background(row_cells[c_idx], bg_color)
            set_cell_margins(row_cells[c_idx], top=80, bottom=80, left=120, right=120)
            p = row_cells[c_idx].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER if c_idx in [1, 2, 3] else WD_ALIGN_PARAGRAPH.LEFT
            for run in p.runs:
                run.font.size = Pt(8.5)
                run.font.name = "Arial"

    # Set column widths if provided
    if col_widths:
        for row in table.rows:
            for idx, width in enumerate(col_widths):
                row.cells[idx].width = Inches(width)

    doc.add_paragraph() # Spacing
    return table

def build_docx(output_path):
    doc = Document()

    # Page Margins (ABNT: Superior 3cm, Esquerda 3cm, Inferior 2cm, Direita 2cm)
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1.18)    # ~3.0 cm
        section.left_margin = Inches(1.18)   # ~3.0 cm
        section.bottom_margin = Inches(0.79) # ~2.0 cm
        section.right_margin = Inches(0.79)  # ~2.0 cm

    # Document Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_title = p_title.add_run("PROJETO TEMPERA — TCC ETEC\nMODELAGEM ENTIDADE-RELACIONAMENTO (ER) & DICIONÁRIO DE DADOS")
    run_title.font.name = "Arial"
    run_title.font.size = Pt(16)
    run_title.font.bold = True
    run_title.font.color.rgb = RGBColor(15, 23, 42)

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_sub = p_sub.add_run("Especificação Conceitual, Lógica e Física de Banco de Dados NoSQL no Cloud Firestore\n")
    run_sub.font.name = "Arial"
    run_sub.font.size = Pt(11)
    run_sub.font.italic = True
    run_sub.font.color.rgb = RGBColor(100, 116, 139)

    doc.add_paragraph()

    # Seção 1
    h1 = doc.add_heading("1. Introdução e Justificativa da Modelagem", level=1)
    h1.style.font.name = "Arial"
    p = doc.add_paragraph(
        "O sistema Tempera foi desenvolvido para atender indivíduos com seletividade sensorial, neurodivergências "
        "(TDAH e TEA), alergias alimentares estritas (glúten, lactose, amendoim) e baixo letramento culinário. "
        "A camada de persistência de dados utiliza a tecnologia Google Cloud Firestore, aliando a velocidade "
        "e flexibilidade do modelo orientado a documentos NoSQL à segurança operacional da tipagem estrita "
        "garantida por esquemas Zod e TypeScript em tempo de execução."
    )
    p.paragraph_format.line_spacing = 1.5
    p.paragraph_format.first_line_indent = Inches(0.49) # 1.25 cm ABNT

    # Seção 2
    h2 = doc.add_heading("2. Padrões de Modelagem NoSQL Adotados", level=1)
    h2.style.font.name = "Arial"
    p2 = doc.add_paragraph(
        "A fim de maximizar a performance em dispositivos móveis, permitir funcionamento Local-First resiliente "
        "a quedas de rede e otimizar custos computacionais, foram aplicados os seguintes padrões canônicos:"
    )
    p2.paragraph_format.line_spacing = 1.5
    p2.paragraph_format.first_line_indent = Inches(0.49)

    bullet_points = [
        ("Document Embedding (Embutimento de Documentos): ", "Passos ordenados, ingredientes, tabelas nutricionais e configurações de acessibilidade são armazenados como subdocumentos atômicos dentro da própria entidade pai, eliminando operações dispendiosas de JOIN."),
        ("Subcollections (Subcoleções Hierárquicas): ", "Estruturas de dados de crescimento contínuo (histórico de preparo, favoritos, lista de compras e avaliações) são particionadas como subcoleções isoladas sob o usuário ou sob a receita, mantendo os documentos principais leves (< 1 MB)."),
        ("Strategic Denormalization (Desnormalização Estratégica): ", "Atributos de alta frequência de leitura e baixa volatilidade (como título de receitas e fotos de perfil de autores) são replicados de forma controlada para suprimir o problema de consultas em cascata (N+1)."),
        ("Atomic Write Batches (Lotes Atômicos): ", "Operações múltiplas, como inclusão em massa de ingredientes na lista de compras ou exclusão de itens comprados, são transacionadas em lotes atômicos com limite de segurança de até 500 operações por lote.")
    ]
    for b_title, b_desc in bullet_points:
        bp = doc.add_paragraph(style='List Bullet')
        r_bt = bp.add_run(b_title)
        r_bt.font.bold = True
        r_bt.font.name = "Arial"
        r_bd = bp.add_run(b_desc)
        r_bd.font.name = "Arial"
        bp.paragraph_format.line_spacing = 1.15

    doc.add_paragraph()

    # Seção 3 - Dicionário de Dados
    h3 = doc.add_heading("3. Dicionário de Dados Detalhado (Data Dictionary)", level=1)
    h3.style.font.name = "Arial"

    entities = [
        ("3.1 Entidade USERS (Perfis de Usuários & Auth)",
         "Coleção Raiz: users/{uid}\nDescrição: Perfil completo do usuário contendo restrições alimentares, perfil sensorial de texturas, configurações motoras e plano de assinatura.",
         ["Campo", "Tipo", "Restrição", "Padrão", "Descrição de Negócio"],
         [
             ["uid", "string", "PK", "—", "Identificador único emitido pelo Firebase Auth (RFC 4122)"],
             ["email", "string", "UK, NN", "—", "Endereço eletrônico validado de login"],
             ["displayName", "string", "Nulo", "null", "Nome ou apelido público exibido na plataforma"],
             ["photoURL", "string", "Nulo", "null", "URL pública da imagem de perfil no Firebase Storage"],
             ["birthDate", "string", "Nulo", "null", "Data de nascimento no padrão ISO YYYY-MM-DD"],
             ["role", "enum", "NN", "USER", "Papel RBAC de privilégios: 'USER' ou 'ADMIN'"],
             ["culinaryLiteracyLevel", "enum", "NN", "BEGINNER", "Nível culinário: BEGINNER, INTERMEDIATE ou ADVANCED"],
             ["diseases", "array<str>", "NN", "[]", "Condições crônicas (ex: diabetes, hipertensao, celiaco)"],
             ["diets", "array<str>", "NN", "[]", "Dietas adotadas (ex: vegano, vegetariano, low-carb)"],
             ["dietaryRestrictions", "array<str>", "NN", "[]", "Alergias severas (ex: lactose, gluten, amendoim)"],
             ["textureAversions", "array<str>", "NN", "[]", "Aversões a texturas (ex: pastoso, viscoso, crocante)"],
             ["preferredCookingTime", "string", "Opcional", "30min", "Tempo médio desejado para preparo diário"],
             ["defaultPortions", "integer", "NN", "2", "Rendimento padrão de porções calculado nos pratos"],
             ["favoriteIngredients", "array<str>", "NN", "[]", "Ingredientes favoritos para ranqueamento no ForYou"],
             ["completedRecipesCount", "integer", "NN", "0", "Total acumulado de receitas concluídas com sucesso"],
             ["achievements", "array<str>", "NN", "[]", "Lista com IDs de troféus desbloqueados na gamificação"],
             ["accessibilitySettings", "object", "NN", "Objeto", "Configurações de voz, gestos, alto contraste e fontes"],
             ["subscription", "object", "NN", "Objeto", "Plano (FREE/PREMIUM), expiração e cota diária da IA"],
             ["createdAt", "string", "NN", "ISO", "Data e hora de criação da conta no sistema"],
             ["updatedAt", "string", "NN", "ISO", "Data e hora da última modificação cadastral"]
         ],
         [1.3, 0.9, 0.7, 0.7, 2.7]
        ),

        ("3.2 Entidade RECIPES (Catálogo de Receitas)",
         "Coleção Raiz: recipes/{id}\nDescrição: Catálogo gastronômico com instruções atômicas preparadas para navegação por voz e gestos, tabela nutricional e tags de segurança alimentar.",
         ["Campo", "Tipo", "Restrição", "Padrão", "Descrição de Negócio"],
         [
             ["id", "string", "PK", "UUID", "Identificador único do documento da receita"],
             ["title", "string", "NN", "—", "Título gastronômico oficial da receita"],
             ["titleLower", "string", "NN", "—", "Título normalizado sem acentos para busca por prefixo"],
             ["description", "string", "NN", "—", "Resumo detalhado e contextualização culinária"],
             ["ingredients", "array<obj>", "NN", "—", "Lista atômica de ingredientes e suas medidas"],
             ["steps", "array<obj>", "NN", "—", "Passos ordenados com tempos e vídeos demonstrativos"],
             ["tags", "array<str>", "NN", "[]", "Tags temáticas (vegano, rapido, zero-lactose, etc)"],
             ["allergens", "array<str>", "NN", "[]", "Alérgenos para eliminação em usuários alérgicos"],
             ["textureTags", "array<str>", "NN", "[]", "Tags sensoriais de textura do prato (crocante, macio)"],
             ["difficultyLevel", "enum", "NN", "BEGINNER", "Nível de habilidade exigido: BEGINNER, etc."],
             ["estimatedTimeMinutes", "integer", "NN", "30", "Tempo total médio de cocção em minutos"],
             ["servings", "integer", "NN", "2", "Rendimento padrão de porções adultas"],
             ["imageUrl", "string", "Nulo", "null", "URL da foto de capa principal no Storage"],
             ["images", "array<str>", "NN", "[]", "Galeria de imagens complementares do prato"],
             ["videoUrl", "string", "Nulo", "null", "Vídeo geral ou animação demonstrativa do prato"],
             ["nutrition", "object", "Opcional", "—", "Tabela nutricional: calorias, carbs, proteínas, etc."],
             ["averageRating", "float", "NN", "0.0", "Média ponderada de avaliações da comunidade (1 a 5)"],
             ["totalReviews", "integer", "NN", "0", "Quantidade total de avaliações comunitárias recebidas"],
             ["inclusiveHighlights", "array<str>", "NN", "[]", "Destaques inclusivos e sensoriais mais votados"],
             ["isOfficial", "boolean", "NN", "false", "Selo oficial de validação pela equipe Tempera"],
             ["authorName", "string", "NN", "Tempera", "Nome público do autor ou curador"],
             ["createdBy", "string", "FK", "—", "UID do criador do registro para fins de auditoria"],
             ["createdAt", "string", "NN", "ISO", "Timestamp de publicação no catálogo"],
             ["updatedAt", "string", "NN", "ISO", "Timestamp da última atualização técnica"]
         ],
         [1.3, 0.9, 0.7, 0.7, 2.7]
        ),

        ("3.3 Entidade RECIPE_REVIEWS (Avaliações e Métricas Sensoriais)",
         "Subcoleção: recipes/{recipeId}/reviews/{uid}\nDescrição: Avaliações com notas de 1 a 5 estrelas, feedback sensorial de mastigação/esforço e fotos reais.",
         ["Campo", "Tipo", "Restrição", "Padrão", "Descrição de Negócio"],
         [
             ["id", "string", "PK (UID)", "—", "UID do usuário autor (garante 1 review por usuário/receita)"],
             ["recipeId", "string", "FK", "—", "ID da receita que recebeu a avaliação"],
             ["userId", "string", "FK", "—", "UID do usuário autor da avaliação"],
             ["userDisplayName", "string", "NN", "—", "Nome de exibição do autor desnormalizado"],
             ["userPhotoURL", "string", "Nulo", "null", "Foto de perfil do autor para renderização rápida"],
             ["rating", "integer", "NN", "—", "Nota numérica de 1 a 5 estrelas atribuída"],
             ["comment", "string", "Nulo", "null", "Comentário sobre sabor e adaptações feitas"],
             ["inclusiveTags", "array<enum>", "NN", "[]", "Tags sensoriais votadas (CLEAR_FOR_BEGINNERS, etc)"],
             ["photoUrl", "string", "Nulo", "null", "Foto do prato real preparado pelo usuário"],
             ["createdAt", "string", "NN", "ISO", "Data e hora de envio da avaliação"],
             ["updatedAt", "string", "NN", "ISO", "Data e hora de eventual edição"]
         ],
         [1.3, 0.9, 0.7, 0.7, 2.7]
        ),

        ("3.4 Entidade COOKING_HISTORY (Histórico de Preparo)",
         "Subcoleção: users/{uid}/history/{historyId}\nDescrição: Registro das sessões concluídas na cozinha, integrando fotos, notas e gatilhos de gamificação.",
         ["Campo", "Tipo", "Restrição", "Padrão", "Descrição de Negócio"],
         [
             ["id", "string", "PK", "UUID", "Identificador único do registro de histórico"],
             ["recipeId", "string", "FK", "—", "ID da receita preparada pelo usuário"],
             ["recipeTitle", "string", "NN", "—", "Nome do prato preparado desnormalizado"],
             ["recipeImageUrl", "string", "Nulo", "null", "Foto oficial da receita no catálogo"],
             ["cookedImageUrl", "string", "Nulo", "null", "Foto real do prato feita pelo usuário na cozinha"],
             ["usedHandsFree", "boolean", "NN", "false", "Flag se utilizou controle por voz e gestos"],
             ["notes", "string", "Nulo", "null", "Anotações e adaptações culinárias pessoais"],
             ["timeSpentMinutes", "integer", "Nulo", "null", "Tempo real consumido na sessão de preparo"],
             ["tags", "array<str>", "NN", "[]", "Tags gastronômicas para estatísticas mensais"],
             ["cookedAt", "string", "NN", "ISO", "Data e hora exata da finalização do preparo"]
         ],
         [1.3, 0.9, 0.7, 0.7, 2.7]
        ),

        ("3.5 Entidade MEAL_PLANNER (Planejador Semanal de Refeições)",
         "Subcoleção: users/{uid}/meal_planner/current_week\nDescrição: Agenda semanal com 28 slots de refeições (7 dias x 4 horários).",
         ["Campo", "Tipo", "Restrição", "Padrão", "Descrição de Negócio"],
         [
             ["documentId", "string", "PK", "current_week", "ID da semana ativa de planejamento"],
             ["monday", "object", "NN", "Objeto", "Slots breakfast, lunch, snack, dinner da Segunda"],
             ["tuesday", "object", "NN", "Objeto", "Slots da Terça-feira"],
             ["wednesday", "object", "NN", "Objeto", "Slots da Quarta-feira"],
             ["thursday", "object", "NN", "Objeto", "Slots da Quinta-feira"],
             ["friday", "object", "NN", "Objeto", "Slots da Sexta-feira"],
             ["saturday", "object", "NN", "Objeto", "Slots de Sábado"],
             ["sunday", "object", "NN", "Objeto", "Slots de Domingo"]
         ],
         [1.3, 0.9, 0.7, 0.7, 2.7]
        ),

        ("3.6 Entidade SHOPPING_LIST (Lista de Compras Inteligente)",
         "Subcoleção: users/{uid}/shopping_list/{itemId}\nDescrição: Itens de supermercado organizados por gôndolas e sincronizados em tempo real.",
         ["Campo", "Tipo", "Restrição", "Padrão", "Descrição de Negócio"],
         [
             ["id", "string", "PK", "UUID", "Identificador único do item de compra"],
             ["name", "string", "NN", "—", "Nome do produto ou ingrediente"],
             ["quantity", "string", "NN", "—", "Quantidade e unidade de medida"],
             ["category", "enum", "NN", "other", "Setor da gôndola (produce, butchery, dairy, pantry)"],
             ["checked", "boolean", "NN", "false", "Status de checagem no carrinho do supermercado"],
             ["sourceRecipeId", "string", "FK, Nulo", "null", "ID da receita geradora (se importado em lote)"],
             ["sourceRecipeTitle", "string", "Nulo", "null", "Título da receita geradora"],
             ["createdAt", "string", "NN", "ISO", "Timestamp de adição à lista"],
             ["updatedAt", "string", "NN", "ISO", "Timestamp de atualização"]
         ],
         [1.3, 0.9, 0.7, 0.7, 2.7]
        ),

        ("3.7 Entidade PAYMENTS (Cobranças PIX e Assinaturas)",
         "Coleção Raiz: payments/{paymentId}\nDescrição: Registro transacional de pagamentos PIX para liberação de cotas ilimitadas de IA e assinaturas.",
         ["Campo", "Tipo", "Restrição", "Padrão", "Descrição de Negócio"],
         [
             ["paymentId", "string", "PK", "UUID", "Identificador exclusivo da transação"],
             ["uid", "string", "FK", "—", "UID do usuário comprador"],
             ["planId", "string", "NN", "—", "ID do plano escolhido (monthly_chef, annual_chef)"],
             ["amountBrl", "float", "NN", "—", "Valor nominal cobrado em Reais (R$)"],
             ["status", "enum", "NN", "pending", "Situação: pending, approved ou expired"],
             ["provider", "string", "NN", "mock", "Gateway de processamento (mock, mercadopago)"],
             ["pixQrCodeBase64", "string", "Nulo", "null", "Imagem do QR Code em Base64"],
             ["pixCopiaECola", "string", "NN", "—", "Linha digitável do PIX"],
             ["createdAt", "string", "NN", "ISO", "Data e hora de emissão"],
             ["expiresAt", "string", "NN", "ISO", "Data limite de expiração da cobrança (TTL)"]
         ],
         [1.3, 0.9, 0.7, 0.7, 2.7]
        )
    ]

    for title, subtitle, headers, rows, widths in entities:
        h_ent = doc.add_heading(title, level=2)
        h_ent.style.font.name = "Arial"
        p_sub = doc.add_paragraph(subtitle)
        p_sub.paragraph_format.line_spacing = 1.15
        p_sub.style.font.italic = True
        create_table(doc, headers, rows, widths)

    # Seção 4 - Cardinalidades
    h4 = doc.add_heading("4. Matriz de Relacionamentos e Cardinalidades", level=1)
    h4.style.font.name = "Arial"
    card_headers = ["Origem", "Card.", "Destino", "Tipo", "Integridade e Regra de Negócio"]
    card_rows = [
        ["USERS", "1 : (0..N)", "RECIPES", "FK", "Usuário curador/admin cadastra receitas. Cada receita armazena createdBy."],
        ["USERS", "1 : (0..N)", "RECIPE_REVIEWS", "Subcoleção", "Usuário avalia receitas. UID como ID garante 1 review por usuário."],
        ["RECIPES", "1 : (0..N)", "RECIPE_REVIEWS", "Subcoleção", "Receita recebe avaliações. Exclusão de receita remove reviews em cascata."],
        ["USERS", "1 : (0..N)", "FAVORITES", "Subcoleção", "Usuário favorita receitas. Desnormaliza título para listagens velozes."],
        ["USERS", "1 : (0..N)", "COOKING_HISTORY", "Subcoleção", "Usuário acumula histórico de preparo com fotos reais e tempos gastos."],
        ["USERS", "1 : (0..1)", "MEAL_PLANNER", "Subcoleção", "Cada usuário possui 1 documento current_week com 28 slots de refeição."],
        ["USERS", "1 : (0..N)", "SHOPPING_LIST", "Subcoleção", "Itens de compra gerenciados pelo usuário com agrupamento por gôndolas."],
        ["USERS", "1 : (0..N)", "AI_RECIPES", "Subcoleção", "Receitas sob demanda geradas pela IA a partir de sobras da geladeira."],
        ["USERS", "1 : (0..N)", "PAYMENTS", "Coleção Raiz", "Transações de pagamento PIX e histórico de assinaturas para auditoria."],
        ["ACHIEVEMENTS", "1 : (0..N)", "USERS", "Array Lógico", "Troféus desbloqueados registrados no array users.achievements."]
    ]
    create_table(doc, card_headers, card_rows, [1.1, 0.9, 1.2, 0.9, 2.2])

    # Seção 5 - Conclusão
    h5 = doc.add_heading("5. Considerações Finais da Engenharia de Dados", level=1)
    h5.style.font.name = "Arial"
    p_end = doc.add_paragraph(
        "A modelagem NoSQL adotada no projeto Tempera atende com excelência aos requisitos de alta performance, "
        "acessibilidade e resiliência offline do sistema. A tipagem estrita via Zod no backend e interfaces TypeScript "
        "no frontend e mobile eliminam discrepâncias de dados e garantem a integridade do ecossistema, "
        "comprovando o rigor técnico exigido na elaboração de Trabalhos de Conclusão de Curso (TCC) na área de "
        "Desenvolvimento de Sistemas."
    )
    p_end.paragraph_format.line_spacing = 1.5
    p_end.paragraph_format.first_line_indent = Inches(0.49)

    doc.save(output_path)
    print(f"✅ Documento gerado com sucesso em: {output_path}")

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "docs/DIAGRAMA_ER_TEMPERA.docx"
    build_docx(out)
