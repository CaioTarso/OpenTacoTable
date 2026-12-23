# <img src="assets/icons/favicon.svg" alt="Logo OpenTACOTable" width="28" height="28" align="middle" style="vertical-align: middle;" /> OpenTACOTable

Plataforma web gratuita para consulta, comparação e montagem de planos alimentares personalizados com base oficial na **Tabela Brasileira de Composição de Alimentos (TACO)**, publicada pelo NEPA/UNICAMP.

A aplicação funciona inteiramente no navegador com **HTML5, CSS3 e JavaScript puro (ES6 Modules)** — sem frameworks, sem cadastro, sem backend e sem envio de dados pessoais para servidores externos.

---

## Funcionalidades

1. **Pesquisa de alimentos**
   - Busca dinâmica sobre os **597 alimentos** oficiais da TACO (4ª edição).
   - Pesquisa sem diferenciação de maiúsculas/minúsculas, sem acentos e por múltiplas palavras parciais (ex.: `frango grelhado`, `feijao carioca`).
   - Filtros por **15 grupos alimentares** e **modo de preparo** (cru, cozido, grelhado, assado, frito, refogado, torrado).
   - Alternância entre visualização em **cards** e **tabela**.
   - Modal de detalhes com todos os nutrientes disponíveis na base (composição básica, macronutrientes, minerais, vitaminas, ácidos graxos e aminoácidos), preservando unidades e marcadores originais (`Tr`, `NA`, `*`, `Indisp.`).

2. **Comparação nutricional**
   - Seleção de dois alimentos da TACO lado a lado, com opção de inverter (`↔`).
   - Comparação por **100 g** ou por **quantidades personalizadas em gramas** para cada alimento.
   - Barras comparativas proporcionais e tabela completa com diferença neutra (`A − B`), sem classificar um alimento como "mais saudável".
   - Sinalização explícita de `"Comparação indisponível"` quando um nutriente não possui valor numérico em ambos os alimentos.

3. **Meus Planos Alimentares & Planos Salvos**
   - Formulário com nome completo obrigatório e campos opcionais (idade, sexo, peso, altura, observações). **Não** calcula necessidade energética, gasto calórico ou recomendações clínicas.
   - Refeições iniciais editáveis (Café da manhã, Lanche da manhã, Almoço, Lanche da tarde, Jantar, Ceia), com adição, renomeação, reordenação e remoção.
   - Pesquisa e seleção de alimentos oficiais da TACO dentro de cada refeição, edição inline de gramas, reordenação e remoção.
   - **Dashboard atualizado automaticamente**: cards diários, gráfico de distribuição de macronutrientes (suprimido automaticamente quando há dados incompletos), gráfico de participação calórica por refeição e tabela de resumo.
   - **Persistência local (`LocalStorage`)** sob a chave `opentacotable_plans`, salvando apenas referências brutas (`foodId`, `grams`, refeições e dados da pessoa) — os totais são sempre recalculados dinamicamente.
   - Gerenciamento completo de planos salvos: abrir, duplicar, excluir e exportar em PDF.

4. **Exportação em PDF**
   - Geração de documento multipágina estilizado via **jsPDF** + **jsPDF-AutoTable**, com cabeçalho da marca, dados pessoais, resumo diário, tabelas por refeição e rodapé com fonte TACO e aviso de estimativa.
   - Valores ausentes ou especiais **nunca** são exportados como zero.

5. **Tour guiado pela plataforma**
   - Botão **Tour** no cabeçalho que guia novos usuários por 10 etapas interativas com destaque visual (*spotlight*), navegando automaticamente por Pesquisa, Filtros, Detalhes, Comparação, Planos Alimentares, Gráficos, Refeições, Exportação em PDF e Planos Salvos.
   - Suporte a navegação por teclado (`←`, `→`, `Esc`) e layout adaptado para dispositivos móveis.

---

## Estrutura do projeto

```text
OpenTacoTable/
├── index.html
├── vercel.json
├── assets/
│   ├── icons/
│   │   ├── favicon.svg
│   │   └── logo.svg
│   └── images/
├── css/
│   ├── style.css
│   ├── components.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── database.js
│   ├── search.js
│   ├── comparison.js
│   ├── meal-plan.js
│   ├── nutrition-calculator.js
│   ├── storage.js
│   ├── pdf-export.js
│   ├── tour.js
│   └── utils.js
├── data/
│   ├── taco.json
│   └── metadata.json
├── tests/
│   └── nutrition-calculator.test.mjs
└── README.md
```

> **Nota sobre Papa Parse:** Como a base oficial da TACO já foi convertida, validada cruzadamente e empacotada diretamente em `data/taco.json`, não há necessidade de carregar Papa Parse em tempo de execução.

---

## Base de dados e atribuição (TACO)

- **Fonte oficial:** NEPA/UNICAMP. *Tabela brasileira de composição de alimentos – TACO*. 4. ed. rev. e ampl. Campinas: NEPA-UNICAMP, 2011. 161 p.
- **URL oficial:** `https://www.nepa.unicamp.br/taco/contar/Taco_4a_edicao_2011.xls?arquivo=1`
- **Cobertura:** 597 alimentos, 15 categorias, 26 nutrientes principais, 22 ácidos graxos (423 alimentos) e 18 aminoácidos (26 alimentos), todos por **100 g de parte comestível**.
- **Validação cruzada:** os valores numéricos foram validados entre duas conversões independentes da planilha oficial da 4ª edição (`brolesi/taco` e `marcelosanto/tabela_taco`), resultando em **0 divergências numéricas** e preservando os marcadores originais:
  - `Tr`: traço (abaixo do limite de quantificação)
  - `NA`: não aplicável ao alimento
  - `*`: valor em reavaliação na publicação original
  - `null` (`Indisp.`): não analisado / não determinado / indisponível

---

## Privacidade

Todos os planos alimentares são salvos exclusivamente no navegador do usuário (`LocalStorage`), sem backend, analytics ou sincronização externa. Limpar os dados do navegador pode apagar os planos salvos — utilize a exportação em PDF para preservar uma cópia.

---

## Como executar localmente

Como a aplicação utiliza **ES6 Modules** e `fetch()` para carregar `data/taco.json`, abra-a por meio de um servidor HTTP local (não diretamente via `file://`):

```bash
# Opção 1: Python 3
python3 -m http.server 8000

# Opção 2: Node.js (npx)
npx serve .
```

Depois acesse `http://localhost:8000` (ou a porta exibida no terminal).

---

## Testes automatizados

O motor nutricional, a persistência em `LocalStorage` (incluindo tratamento de JSON corrompido e erro de cota) e a integridade da base `data/taco.json` são validados com o runner nativo do Node.js (sem dependências externas):

```bash
node --test tests/nutrition-calculator.test.mjs
```

---



## Aviso legal

Os valores nutricionais exibidos são estimativas calculadas a partir da composição média publicada pela Tabela TACO e das quantidades informadas pelo usuário. Esta aplicação tem finalidade informativa e **não substitui avaliação, diagnóstico ou prescrição nutricional clínica**.
