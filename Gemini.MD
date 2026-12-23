# OpenTACOTable — Especificação e Desenvolvimento da Plataforma

## 1. Contexto e objetivo do projeto

Desenvolva uma aplicação web chamada **OpenTACOTable**, uma plataforma gratuita de consulta, comparação e análise de informações nutricionais baseada na Tabela Brasileira de Composição de Alimentos (TACO), publicada pelo NEPA/UNICAMP.

O objetivo é oferecer uma ferramenta onde qualquer pessoa possa consultar informações nutricionais de alimentos, comparar diferentes opções e criar planos alimentares personalizados, utilizando os dados oficiais da TACO para realizar os cálculos nutricionais.

A aplicação deverá funcionar inteiramente no navegador, sem necessidade de cadastro, autenticação, backend ou banco de dados externo.

O projeto será desenvolvido inicialmente como uma aplicação frontend estática, com persistência local dos dados dos usuários.

**O foco principal é construir um produto funcional, com cálculos confiáveis, boa experiência de utilização e uma interface visual profissional.**

---

# 2. Tecnologias e restrições técnicas

Utilize obrigatoriamente:

- HTML5.
- CSS3.
- JavaScript puro (Vanilla JS).
- JavaScript ES6 Modules.
- JSON para a base de dados da TACO.
- LocalStorage para armazenamento dos planos alimentares.
- jsPDF ou biblioteca equivalente para geração de PDF.
- Papa Parse para leitura de arquivos CSV, caso necessário.

Não utilizar:

- React.
- Vue.
- Angular.
- Next.js.
- Frameworks de frontend.
- Backend.
- Banco de dados externo.
- Serviços externos para armazenar informações pessoais.

Mantenha os arquivos HTML, CSS e JavaScript separados.

Utilize uma arquitetura modular, com cada arquivo JavaScript responsável por uma funcionalidade específica.

Bibliotecas externas podem ser utilizadas quando realmente agregarem valor, mas evite dependências desnecessárias.

---

# 3. Identidade visual e Design System

O nome da plataforma é **OpenTACOTable**.

A identidade visual deve transmitir:

- Saúde e alimentação.
- Confiabilidade.
- Simplicidade.
- Organização.
- Tecnologia.
- Acessibilidade.

## 3.1. Paleta de cores

Utilize verde-claro e branco como cores predominantes.

Paleta sugerida:

| Elemento | Cor | Hexadecimal |
|---|---|---|
| Verde principal | Verde suave | #8BCF9B |
| Verde escuro | Verde institucional | #286B43 |
| Verde secundário | Verde claro | #D8F0DC |
| Fundo principal | Branco | #FFFFFF |
| Fundo secundário | Cinza esverdeado | #F7F9F7 |
| Texto principal | Verde quase preto | #26332A |
| Texto secundário | Cinza | #647067 |
| Bordas | Cinza claro | #E3EBE4 |

O verde principal deve ser utilizado em botões, destaques, indicadores e elementos interativos.

O branco deve predominar nos fundos, cards e áreas de conteúdo.

## 3.2. Tipografia

Utilize:

- **Merriweather:** títulos, cabeçalhos e elementos de identidade visual.
- **Inter:** textos, tabelas, formulários, números e informações nutricionais.

Importe as fontes pelo Google Fonts.

A combinação deve proporcionar uma identidade visual elegante sem comprometer a legibilidade dos dados.

## 3.3. Diretrizes visuais

A interface deverá apresentar:

- Design minimalista e moderno.
- Layout limpo e organizado.
- Cards com bordas suaves.
- Cantos arredondados.
- Sombras discretas.
- Ícones consistentes.
- Botões com feedback visual.
- Animações sutis.
- Boa hierarquia visual.
- Espaçamento confortável.
- Tabelas com excelente legibilidade.

Evite uma aparência genérica de dashboard administrativo.

A plataforma deve parecer um produto digital real, com identidade visual própria.

---

# 4. Estrutura geral da aplicação

A aplicação deverá funcionar como uma SPA (Single Page Application) simples, utilizando HTML, CSS e JavaScript puro.

A página principal será organizada em três grandes funcionalidades:

1. Pesquisa de alimentos.
2. Comparação nutricional.
3. Criação e gerenciamento de planos alimentares personalizados.

A navegação deverá ser intuitiva, permitindo que o usuário alterne entre as funcionalidades sem recarregar desnecessariamente a página.

## 4.1. Cabeçalho e navegação

Crie um cabeçalho contendo:

- Logo textual OpenTACOTable.
- Navegação para pesquisa de alimentos.
- Navegação para comparação.
- Navegação para planos alimentares.
- Acesso aos planos salvos.

A interface deve priorizar a pesquisa de alimentos como primeira experiência do usuário.

Não exija login ou cadastro.

---

# 5. Funcionalidade 1 — Pesquisa de alimentos

Esta será a funcionalidade inicial e principal da plataforma.

Ao acessar o site, o usuário deverá encontrar uma área de pesquisa em destaque.

O objetivo é permitir que qualquer pessoa consulte rapidamente a composição nutricional dos alimentos disponíveis na TACO.

## 5.1. Pesquisa

Implemente:

- Campo de busca por nome do alimento.
- Busca dinâmica conforme o usuário digita.
- Pesquisa sem diferenciação entre letras maiúsculas e minúsculas.
- Tratamento de acentos.
- Pesquisa parcial por palavras.
- Filtro por categoria.
- Opção para limpar os filtros.

A pesquisa deverá funcionar exclusivamente sobre a base JSON local da TACO.

Não utilizar APIs externas para buscar alimentos.

## 5.2. Resultados

Exiba os resultados em cards ou tabela.

Cada resultado deverá apresentar:

- Nome do alimento.
- Grupo ou categoria.
- Calorias.
- Carboidratos.
- Proteínas.
- Lipídios.
- Fibras.

Os valores devem ser apresentados por 100 g.

## 5.3. Detalhes nutricionais

Ao selecionar um alimento, o usuário deverá conseguir visualizar uma página, modal ou painel de detalhes.

Apresente todos os nutrientes disponíveis para aquele alimento na TACO, respeitando as unidades originais.

Organize os dados em categorias:

- Composição básica.
- Macronutrientes.
- Minerais.
- Vitaminas.
- Outros componentes disponíveis.

Não invente ou estime informações que não estejam presentes na base.

Identifique claramente que os valores correspondem a 100 g do alimento.

---

# 6. Funcionalidade 2 — Comparação nutricional

Crie uma funcionalidade que permita comparar dois alimentos selecionados pelo usuário.

## 6.1. Seleção de alimentos

O usuário deverá:

1. Selecionar o primeiro alimento.
2. Selecionar o segundo alimento.
3. Visualizar os dois alimentos lado a lado.
4. Alterar a quantidade em gramas de cada um.

A seleção deve utilizar a mesma base JSON da pesquisa de alimentos.

## 6.2. Informações comparadas

Apresente:

- Calorias.
- Carboidratos.
- Proteínas.
- Lipídios.
- Fibras alimentares.
- Minerais.
- Vitaminas.
- Outros nutrientes disponíveis em ambos.

A comparação deve permitir visualizar os valores por 100 g e também os valores correspondentes às quantidades informadas.

## 6.3. Visualização

Utilize:

- Tabela comparativa.
- Cards com valores nutricionais.
- Barras de comparação ou gráficos, quando apropriado.

Destaque as diferenças entre os alimentos.

Não classifique automaticamente um alimento como mais saudável que outro.

Quando determinado nutriente estiver ausente em um dos alimentos, sinalize que a comparação não está disponível para aquele componente.

---

# 7. Funcionalidade 3 — Planos alimentares personalizados

Esta será a funcionalidade mais completa da aplicação.

Crie uma seção chamada **Meus Planos Alimentares**.

O usuário poderá elaborar planos alimentares personalizados, adicionando informações de uma pessoa, refeições, alimentos e respectivas quantidades.

Os cálculos nutricionais serão realizados automaticamente utilizando a base TACO.

## 7.1. Cadastro da pessoa

Ao criar um novo plano, disponibilize os seguintes campos:

- Nome completo.
- Idade.
- Sexo (opcional).
- Peso em quilogramas (opcional).
- Altura em centímetros (opcional).
- Observações (opcional).

Não obrigue o usuário a preencher informações que não sejam necessárias para os cálculos nutricionais.

O nome será obrigatório para identificar o plano.

Não implemente cálculos de necessidade calórica, gasto energético ou recomendações de ingestão diária nesta versão.

O objetivo é calcular a composição nutricional dos alimentos efetivamente adicionados ao plano.

## 7.2. Organização das refeições

O usuário poderá criar refeições personalizadas.

Disponibilize algumas opções iniciais:

- Café da manhã.
- Lanche da manhã.
- Almoço.
- Lanche da tarde.
- Jantar.
- Ceia.

Os nomes deverão ser editáveis.

Permita:

- Adicionar refeições.
- Remover refeições.
- Renomear refeições.
- Reorganizar refeições.
- Adicionar alimentos.
- Remover alimentos.
- Alterar quantidades.
- Reorganizar os alimentos dentro das refeições.

## 7.3. Adição de alimentos

Dentro de cada refeição, o usuário poderá pesquisar e selecionar alimentos da TACO.

Para cada alimento, deverá informar sua quantidade em gramas.

A interface deverá apresentar:

- Nome do alimento.
- Quantidade em gramas.
- Calorias calculadas.
- Carboidratos.
- Proteínas.
- Lipídios.
- Ação para editar ou remover.

Não permita a inserção manual de valores nutricionais.

Todos os alimentos devem ser selecionados da base oficial.

É importante diferenciar alimentos que possuem nomes semelhantes, mas formas de preparo diferentes.

Por exemplo:

- Frango cozido.
- Frango grelhado.
- Frango assado.

Cada um deverá corresponder ao seu registro específico na TACO.

---

# 8. Motor de cálculo nutricional

Crie um módulo independente chamado `nutrition-calculator.js`.

Ele será responsável por todos os cálculos nutricionais da plataforma.

## 8.1. Fórmula principal

A TACO apresenta os valores nutricionais geralmente por 100 g.

Utilize:

`Nutriente calculado = (Valor por 100 g × Quantidade em gramas) / 100`

Exemplo:

Um alimento possui 128 kcal por 100 g.

Se o usuário informar 150 g:

`(128 × 150) / 100 = 192 kcal`

O mesmo princípio deve ser aplicado aos demais nutrientes.

## 8.2. Cálculos por alimento

Para cada alimento adicionado, calcule:

- Calorias.
- Carboidratos.
- Proteínas.
- Lipídios.
- Fibras.
- Outros nutrientes disponíveis.

## 8.3. Cálculos por refeição

Some os valores nutricionais de todos os alimentos pertencentes à mesma refeição.

Apresente:

- Total de calorias.
- Total de carboidratos.
- Total de proteínas.
- Total de lipídios.
- Total de fibras.

## 8.4. Cálculos diários

Some todas as refeições para apresentar o resultado nutricional diário.

Apresente:

- Calorias totais.
- Carboidratos totais.
- Proteínas totais.
- Lipídios totais.
- Fibras totais.

Todos os cálculos deverão ser atualizados automaticamente quando:

- Um alimento for adicionado.
- Um alimento for removido.
- Uma quantidade for alterada.
- Uma refeição for removida.
- Uma refeição for modificada.

Não dependa de atualização manual pelo usuário.

## 8.5. Precisão e tratamento de dados ausentes

Este requisito é extremamente importante.

A TACO possui diferentes representações para dados nutricionais, incluindo:

- Valores numéricos.
- Traços.
- Valores não determinados.
- Dados não aplicáveis.
- Campos vazios.

Não converta automaticamente todos esses valores para zero.

Implemente uma representação consistente para os dados especiais.

Regras:

1. Valores numéricos devem participar dos cálculos.
2. Valores realmente iguais a zero devem ser tratados como zero.
3. Valores ausentes ou não determinados devem ser identificados como indisponíveis.
4. Valores em traços devem preservar a interpretação original da tabela.
5. Quando não houver informação suficiente para um cálculo, não apresente um resultado como se fosse exato.

Diferencie valores nutricionais iguais a zero de valores desconhecidos.

Mantenha a precisão durante os cálculos e arredonde somente na apresentação visual.

---

# 9. Dashboard dos planos alimentares

Após montar um plano alimentar, apresente uma área de resumo nutricional.

## 9.1. Cards informativos

Crie cards contendo:

- Calorias totais.
- Carboidratos.
- Proteínas.
- Lipídios.
- Fibras.

## 9.2. Gráficos

Utilize gráficos para apresentar a distribuição dos macronutrientes.

Apresente também a participação de cada refeição no total diário de calorias.

Os gráficos devem ser atualizados automaticamente.

Não calcule percentuais de distribuição quando houver dados incompletos que comprometam o resultado.

## 9.3. Resumo por refeição

Crie uma tabela contendo:

| Refeição | Calorias | Carboidratos | Proteínas | Lipídios |
|---|---:|---:|---:|---:|

Permita visualizar detalhadamente cada refeição.

A interface deverá facilitar a identificação da contribuição nutricional de cada uma.

---

# 10. Gerenciamento e persistência dos planos

Utilize LocalStorage para armazenar os dados dos planos alimentares.

A aplicação não possuirá backend nesta versão.

## 10.1. Informações armazenadas

Cada plano deverá conter:

- ID único.
- Nome da pessoa.
- Idade.
- Sexo, quando informado.
- Peso, quando informado.
- Altura, quando informada.
- Observações.
- Lista de refeições.
- Alimentos de cada refeição.
- Quantidades em gramas.
- Datas de criação e atualização.

Os resultados nutricionais deverão ser recalculáveis a partir dos alimentos e quantidades salvos.

Evite depender exclusivamente de totais armazenados, pois eles podem ficar inconsistentes caso a base de dados seja atualizada.

## 10.2. Funcionalidades

Implemente:

- Criar plano.
- Salvar automaticamente.
- Listar planos salvos.
- Abrir planos existentes.
- Editar planos.
- Excluir planos.
- Duplicar planos.
- Atualizar cálculos.
- Exportar planos em PDF.

Utilize uma chave organizada no LocalStorage:

`opentacotable_plans`

Implemente tratamento de erros para falhas de leitura e gravação, incluindo limite de armazenamento.

## 10.3. Privacidade

Os planos podem conter informações pessoais.

Portanto:

- Não envie os dados para servidores externos.
- Não utilize serviços de analytics que coletem informações dos planos.
- Não compartilhe os dados com terceiros.
- Informe ao usuário que os dados permanecem no navegador.
- Avise que limpar os dados do navegador pode apagar os planos.
- Disponibilize exportação em PDF para facilitar a preservação dos documentos.

A persistência é local e não oferece sincronização entre dispositivos.

---

# 11. Exportação de planos em PDF

Implemente exportação de qualquer plano alimentar para PDF.

O documento deverá seguir a identidade visual da OpenTACOTable.

## Estrutura do PDF

### Cabeçalho
- Logo OpenTACOTable.
- Título: Plano Alimentar.
- Nome da pessoa.
- Data de geração.

### Dados pessoais
- Nome.
- Idade.
- Sexo, quando informado.
- Peso, quando informado.
- Altura, quando informada.

### Refeições

Para cada refeição, apresentar:

- Nome da refeição.
- Alimentos adicionados.
- Quantidade de cada alimento em gramas.
- Calorias.
- Carboidratos.
- Proteínas.
- Lipídios.
- Total da refeição.

### Resumo diário

Apresentar os totais de:

- Calorias.
- Carboidratos.
- Proteínas.
- Lipídios.
- Fibras.

### Rodapé

Incluir:

- Fonte: Tabela Brasileira de Composição de Alimentos (TACO).
- NEPA/UNICAMP.
- Data de geração.
- Aviso de que os valores são estimativas calculadas a partir da composição dos alimentos e das quantidades informadas.

O PDF deverá possuir boa hierarquia visual, tabelas organizadas, espaçamento adequado e suporte a documentos com várias páginas.

Não exporte informações nutricionais ausentes como se fossem zero.

---

# 12. Base oficial de dados — TACO

A base nutricional deverá estar incluída diretamente no projeto como arquivo JSON.

Utilize exclusivamente a Tabela Brasileira de Composição de Alimentos (TACO), publicada pelo NEPA/UNICAMP, como fonte de dados nutricionais.

## 12.1. Obtenção da base

Priorize a obtenção do documento oficial da TACO.

Não utilize APIs de terceiros como fonte definitiva dos dados.

Não invente registros, alimentos ou valores nutricionais.

Caso seja necessário converter a planilha ou documento oficial para JSON:

- Preserve os nomes originais.
- Preserve os grupos alimentares.
- Preserve os valores nutricionais.
- Preserve as unidades.
- Preserve os dados especiais.
- Preserve a precisão dos valores.
- Crie identificadores únicos e estáveis para os alimentos.

Não arredonde os valores durante a conversão.

## 12.2. Estrutura JSON

Organize os alimentos em uma estrutura consistente.

Exemplo ilustrativo:

```json
{
  "id": "food_001",
  "name": "Arroz, tipo 1, cozido",
  "category": "Cereais e derivados",
  "reference": "TACO",
  "reference_grams": 100,
  "nutrients": {
    "energy_kcal": 128,
    "carbohydrates_g": 28.1,
    "protein_g": 2.5,
    "lipids_g": 0.2,
    "fiber_g": 1.6
  }
}
```

Este exemplo serve apenas para demonstrar a estrutura. Os dados definitivos deverão ser extraídos da publicação oficial.

Crie também metadados da base contendo:

- Nome da publicação.
- Instituição responsável.
- Edição utilizada.
- Ano da publicação.
- Referência bibliográfica.
- Data de incorporação ao projeto.

Não apresente a base como oficial sem verificar sua procedência e integridade.

## 12.3. Atribuição

Inclua a referência bibliográfica da TACO no README e em uma seção de informações da plataforma.

Verifique as condições de utilização e atribuição da publicação original.

---

# 13. Organização dos arquivos

Utilize a seguinte estrutura como referência:

```text
OpenTACOTable/
│
├── index.html
│
├── assets/
│   ├── images/
│   └── icons/
│
├── css/
│   ├── style.css
│   ├── components.css
│   └── responsive.css
│
├── js/
│   ├── app.js
│   ├── database.js
│   ├── search.js
│   ├── comparison.js
│   ├── meal-plan.js
│   ├── nutrition-calculator.js
│   ├── storage.js
│   ├── pdf-export.js
│   └── utils.js
│
├── data/
│   ├── taco.json
│   └── metadata.json
│
└── README.md
```

### Responsabilidades dos módulos

- `app.js`: inicialização e navegação da aplicação.
- `database.js`: carregamento e acesso à base TACO.
- `search.js`: pesquisa e filtros.
- `comparison.js`: comparação de alimentos.
- `meal-plan.js`: criação e gerenciamento de planos.
- `nutrition-calculator.js`: cálculos nutricionais.
- `storage.js`: persistência no LocalStorage.
- `pdf-export.js`: geração dos PDFs.
- `utils.js`: funções auxiliares reutilizáveis.

Mantenha os módulos independentes e evite concentrar toda a lógica no arquivo principal.

---

# 14. Responsividade e acessibilidade

A aplicação deverá funcionar adequadamente em:

- Desktop.
- Notebook.
- Tablet.
- Smartphone.

Implemente:

- Layout adaptável.
- Navegação apropriada para dispositivos móveis.
- Tabelas com comportamento responsivo.
- Formulários acessíveis.
- Contraste adequado.
- Labels nos campos.
- Navegação por teclado.
- Feedback visual para ações.
- Mensagens claras de erro e sucesso.

---

# 15. Testes e validação

Não considere o projeto finalizado apenas porque a interface está funcionando visualmente.

Implemente testes para validar a lógica de negócio.

## Testes do motor nutricional

Verifique:

- Cálculo de 50 g.
- Cálculo de 100 g.
- Cálculo de 150 g.
- Soma de dois alimentos.
- Soma de uma refeição.
- Soma de várias refeições.
- Tratamento de dados ausentes.
- Tratamento de valores iguais a zero.

## Testes de persistência

Verifique:

- Criação de plano.
- Recuperação após atualizar a página.
- Edição.
- Exclusão.
- Duplicação.
- Tratamento de falhas no LocalStorage.

## Testes de interface

Verifique:

- Pesquisa.
- Filtros.
- Comparação.
- Adição de alimentos.
- Alteração de quantidades.
- Atualização automática dos totais.
- Exportação de PDF.
- Responsividade.

Utilize os valores reais da TACO como referência para validar os resultados.

---

# 16. Deploy na Vercel

Prepare o projeto para publicação na Vercel como site estático.

Não deve existir dependência de backend.

Configure corretamente:

- Caminhos dos arquivos.
- Importação dos módulos JavaScript.
- Carregamento do JSON.
- Arquivos CSS.
- Bibliotecas externas.

O projeto deverá funcionar tanto localmente por um servidor de desenvolvimento quanto em produção na Vercel.

Inclua instruções de deploy no README.

---

# 17. Etapas de desenvolvimento

Desenvolva o projeto em etapas, mantendo a qualidade do código.

### Etapa 1 — Fundação

- Criar estrutura de pastas.
- Configurar identidade visual.
- Criar layout principal.
- Implementar navegação.
- Obter e validar a base TACO.
- Converter a base para JSON.

### Etapa 2 — Pesquisa

- Implementar carregamento do JSON.
- Implementar pesquisa.
- Implementar filtros.
- Criar detalhes nutricionais.

### Etapa 3 — Comparação

- Implementar seleção de alimentos.
- Criar tabela comparativa.
- Implementar ajuste de quantidades.
- Criar visualizações.

### Etapa 4 — Planos alimentares

- Criar formulário de pessoa.
- Implementar gerenciamento de refeições.
- Implementar seleção de alimentos.
- Implementar quantidades.
- Desenvolver motor de cálculo.
- Implementar resumo nutricional.

### Etapa 5 — Persistência

- Implementar LocalStorage.
- Criar gerenciamento de planos.
- Implementar edição, exclusão e duplicação.
- Testar recuperação dos dados.

### Etapa 6 — Exportação

- Criar modelo do PDF.
- Implementar exportação.
- Testar documentos com várias refeições e páginas.

### Etapa 7 — Finalização

- Testar cálculos.
- Revisar integridade dos dados.
- Validar responsividade.
- Corrigir problemas.
- Preparar deploy na Vercel.
- Documentar o projeto.

---

# 18. Regras fundamentais de desenvolvimento

Estas regras devem ser respeitadas durante toda a implementação:

1. Não utilizar dados nutricionais fictícios.
2. Não inventar alimentos para preencher a interface.
3. Não utilizar APIs externas como substitutas da base oficial TACO.
4. Não transformar dados ausentes em zero automaticamente.
5. Não arredondar os valores durante os cálculos internos.
6. Não armazenar informações pessoais em serviços externos.
7. Não utilizar frameworks de frontend.
8. Não misturar HTML, CSS e JavaScript no mesmo arquivo.
9. Não criar botões sem funcionalidades reais.
10. Não implementar recomendações nutricionais automáticas nesta versão.
11. Não calcular necessidades energéticas com base apenas nos dados pessoais.
12. Não apresentar resultados nutricionais como avaliação clínica.

**Priorize a integridade dos dados, a precisão dos cálculos e a experiência do usuário acima de efeitos visuais desnecessários.**

# 19. Resultado esperado

Entregar uma aplicação web completa chamada **OpenTACOTable**, desenvolvida com HTML, CSS e JavaScript puro.

O produto deverá permitir:

- Pesquisar alimentos da TACO.
- Visualizar suas informações nutricionais.
- Comparar dois alimentos.
- Criar planos alimentares personalizados.
- Adicionar refeições, alimentos e quantidades.
- Calcular automaticamente os nutrientes.
- Visualizar resumos nutricionais por refeição e por dia.
- Salvar planos no LocalStorage.
- Editar, excluir e duplicar planos.
- Exportar planos alimentares em PDF.

A aplicação deverá possuir identidade visual própria, ser responsiva, funcional e estar preparada para deploy na Vercel.

O resultado deve ser um produto digital utilizável, e não apenas um protótipo visual.