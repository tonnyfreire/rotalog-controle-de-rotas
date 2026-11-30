# RotaLog — Controle de Rotas de Entrega

Aplicação web responsiva (mobile-first e desktop) e geradora de planilha `.xlsx` para controle diário de rotas de entregas de caminhão, cálculo automático de adicionais de domingos e feriados, fechamento quinzenal e exportação pronta para o **Google Planilhas (Google Sheets)**.

## Funcionalidades

- **Controle diário adaptado ao celular e ao computador (`Diário`)**
  - No celular, cada dia abre um painel rápido inferior com seleção em 1 toque para **Rota Completa (R$ 460)**, **Rota Incompleta (R$ 430)**, **Sem rota (R$ 0)**, atalho **2 Rotas Completas (R$ 920)**, valor digitado, rota extra e observações.
  - No computador, edição direta na grade de planilha com botões rápidos por célula e totalização automática.
  - Filtros rápidos: `Todos`, `Hoje+`, `1ª Quinz.`, `2ª Quinz.` e `Dom / Fer`.
- **Destaque visual por status da data**
  - **Dia atual**: destacado em **azul forte** para localização imediata.
  - **Datas passadas**: exibidas em cinza como dias vencidos/encerrados. Continuam editáveis, mas exibem um aviso ao usuário informando que a data já passou (e alertam caso a quinzena já esteja marcada como paga).
- **Domingos e feriados automáticos (+R$ 50)**
  - Identificação automática de domingos e feriados nacionais brasileiros (fixos e móveis), além de marcação manual para feriados municipais/estaduais.
  - Adicional somado automaticamente quando houver rota lançada no dia (configurável por dia trabalhado ou por rota realizada).
- **Fechamento de 15 em 15 dias (`Quinzenas`)**
  - Separação automática entre **1ª Quinzena (dias 01 a 15)** e **2ª Quinzena (dias 16 ao fim do mês)**.
  - Detalhamento de rotas completas, incompletas, adicionais, campo de **Vales / Descontos / Adiantamentos** e marcação de **Quinzena Paga**.
- **Preservação de valores em meses já preenchidos (`Valores`)**
  - Alterações nos valores padrão (rota completa, incompleta, adicional ou modo de cálculo) passam a valer apenas para meses ainda sem preenchimento. Meses que já possuem lançamentos preservam os valores originais da época em que foram preenchidos.
- **Exportação para Google Sheets (`Sheets e Dicas`)**
  - Gera arquivo **`.xlsx`** com 3 abas (`Controle Mensal`, `Resumo Quinzenal` e `Config`), cabeçalho congelado, formatação monetária (`R$`), fórmulas reais (`IF`, `OR`, `WEEKDAY`, `SUM`, `COUNTIF`) e formatação condicional automática (azul para o dia atual e cinza para datas passadas).
  - Também inclui exportação **`.csv`**, fórmulas em português prontas para copiar e dicas de uso no Google Planilhas pelo celular.
- **Persistência local**
  - Lançamentos, configurações, fechamento de quinzenas e taxas preservadas por mês são salvos automaticamente no `localStorage` do navegador.

## Estrutura do Projeto

```text
src/
├── App.tsx                        # Layout principal, navegação desktop e barra inferior mobile
├── index.css                      # Configuração Tailwind CSS e tokens tipográficos
├── main.tsx                       # Ponto de entrada React
├── types/
│   └── routes.ts                  # Tipos de rotas, configurações, quinzenas e resumos
├── hooks/
│   └── useRouteLedger.ts          # Estado persistido no localStorage e preservação de taxas por mês
├── utils/
│   ├── calculations.ts            # Regras de cálculo diário, adicionais e quinzenas
│   ├── holidays.ts                # Calendário de feriados nacionais e formatação PT-BR / BRL
│   └── xlsxExport.ts              # Gerador nativo de .xlsx (com fórmulas e formatação condicional) e .csv
└── components/
    ├── DailyView.tsx              # Lista mobile e grade desktop do controle mensal
    ├── DayEditorSheet.tsx         # Painel inferior (bottom sheet) para lançamento e edição diária
    ├── FortnightView.tsx          # Controle e conferência da 1ª e 2ª quinzena
    ├── SheetsGuideView.tsx        # Exportação, fórmulas em português e dicas para Google Sheets
    └── SettingsView.tsx           # Configuração de valores padrão e identificação do motorista
```

## Tecnologias Utilizadas

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4
- Lucide React
- JSZip (geração client-side de planilhas `.xlsx`)

## Como Executar Localmente

Pré-requisitos: Node.js 20+ e npm.

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento (porta 3000)
npm run dev

# Verificar tipagem TypeScript
npm run lint

# Gerar build de produção
npm run build

# Visualizar build de produção
npm run preview
```
