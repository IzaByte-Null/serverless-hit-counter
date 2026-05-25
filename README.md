# Contador de Acessos Serverless

Infraestrutura serverless escalável para contabilizar o interesse de usuários na página **"Em Breve"** de lançamento de produto.

Desenvolvido com AWS CDK (TypeScript) + AWS Lambda (Python 3.12) + Amazon DynamoDB.

---

## Arquitetura

```
Usuário (browser)
      │
      │  HTTP POST /hits
      ▼
Amazon API Gateway  (HTTP API v2)
      │
      │  Invoke
      ▼
AWS Lambda  (Python 3.12 )
      │
      │  UpdateItem — ADD counter 1
      ▼
Amazon DynamoDB  (PAY_PER_REQUEST)
      │
      │  Retorna valor atualizado
      └──────────────────────────► JSON { "hits": N }
```

**Segurança (IAM — princípio do menor privilégio)**

A função Lambda possui apenas a permissão estrita necessária:

| Permissão | Recurso | Justificativa |
|---|---|---|
| `dynamodb:UpdateItem` | ARN da tabela `hits_counter` | Incrementar o contador |
| `logs:CreateLogGroup` | CloudWatch | Criar grupo de logs |
| `logs:CreateLogStream` | CloudWatch | Criar stream de logs |
| `logs:PutLogEvents` | CloudWatch | Registrar execuções |

---

## Contrato da API

> **Método HTTP: `POST`**
>
> A operação `UpdateItem` do DynamoDB muta o estado do servidor (incrementa o contador).
> Na semântica HTTP, operações que alteram estado devem usar `POST'

### Endpoint de produção

```
POST https://{API_ID}.execute-api.{REGIAO}.amazonaws.com/hits
```

> ⚠️ Preencha `{API_ID}` e `{REGIAO}` após o `cdk deploy` — veja o guia abaixo.

### Payload de entrada

Corpo vazio ou `{}` — nenhum dado é necessário.

### Resposta com sucesso — HTTP 200

```json
{
  "hits": 42
}
```

### Resposta com erro interno — HTTP 500

```json
{
  "error": "Variável de ambiente ausente: TABLE_NAME"
}
```

### Exemplo de chamada via JavaScript (frontend)

```javascript
const response = await fetch('https://{API_ID}.execute-api.{REGIAO}.amazonaws.com/hits', {
  method: 'POST'
});
const data = await response.json();
console.log(`Total de acessos: ${data.hits}`);
```

---

## Estrutura do projeto

```
serverless-hit-counter/
├── infra/                      # Infraestrutura como código (AWS | CDK | TypeScript)
│   ├── bin/                    # Ponto de entrada da aplicação CDK
│   ├── lib/
│   │   └── contador-stack.ts   # Definição de todos os recursos AWS
│   ├── package.json
│   └── cdk.json
├── lambda/                     # Código da função Lambda
│   └── index.py                # Handler Python — lógica de negócio
├── tests/
│   └── test_hits.py            # Testes unitários (pytest + moto)
├── requirements.txt            # Dependências
└── README.md
```

---

## Setup e deploy

### Pré-requisitos

- Node.js 20+ e npm
- Python 3.12+ e pip
- AWS CLI configurado (`aws configure`)
- AWS CDK instalado globalmente: `npm install -g aws-cdk`

### 1. Instalar dependências da infraestrutura

```bash
cd infra
npm install
```

### 2. Instalar dependências Python (para testes locais)

```bash
cd ..
python -m venv .venv
source .venv/bin/activate        # Linux/macOS
# .venv\Scripts\activate         # Windows
pip install -r requirements.txt
```

### 3. Executar os testes unitários do backend

```bash
python -m pytest tests/test_hits.py -v --tb=short
```

Todos os testes devem passar antes de qualquer deploy.

### 4. Validar a infraestrutura (sem fazer deploy)

```bash
cd infra
npm run build
npx cdk synth
```

O comando `cdk synth` gera o CloudFormation template e valida a stack.

### 5. Bootstrap da conta AWS (apenas uma vez por região)

```bash
npx cdk bootstrap
```

Só é necessário na primeira vez que o CDK é usado na conta/região.

### 6. Deploy em produção

```bash
npx cdk deploy
```

Ao final do deploy, o terminal exibe o **URL da API** — anote esse valor.

### 7. Destruir o ambiente (quando necessário)

```bash
npx cdk destroy
```

Remove todos os recursos criados e zera o custo.

---

## Previsão de custos — us-east-1

Calculado via [AWS Pricing Calculator](https://calculator.aws) para execuções de 100ms com 128 MB.

| Serviço | Free Tier/mês | 100k req | 1M req | 10M req |
|---|---|---|---|---|
| Amazon API Gateway (HTTP API) | 1M req gratuitas | $0,00 | $0,00 | $10,00 |
| AWS Lambda | 1M invocações gratuitas | $0,00 | $0,00 | $2,00 |
| Amazon DynamoDB | 200M req gratuitas | $0,00 | $0,00 | $1,25 |
| CloudWatch Logs | 5 GB gratuitos | $0,00 | $0,00 | $0,50 |
| **Total estimado** | Free Tier | **$0,00** | **$0,00** | **$13,75** |

> Configure um alerta no **AWS Budgets** com limite de $5 para evitar surpresas.

---

## Limitações conhecidas

**Gargalo de escrita (DynamoDB Hot Key)**

O contador usa uma única chave de partição fixa (`id: 'hits'`). Isso centraliza todas as gravações na mesma partição lógica do DynamoDB. O limite é de aproximadamente **1.000 gravações por segundo** nessa partição.

Se a campanha viralizar acima desse volume, o DynamoDB começa a retornar erros de throttling (`ProvisionedThroughputExceededException`).

**Mitigação futura:** aplicar _Write Sharding_ (sufixo aleatório na chave de partição) ou injetar uma fila assíncrona (Amazon SQS) na frente do DynamoDB.

---

## Melhorias futuras

- **CloudFront** — CDN para cache e latência global reduzida
- **Route 53** — domínio customizado (`api.suaempresa.com`)
- **API Key ou Cognito** — autenticação para endpoints administrativos
- **CloudWatch Alarms** — alertas automáticos para erros e latência alta
- **CI/CD** — GitHub Actions + CDK Pipelines para deploy automatizado
- **AWS WAF** — proteção contra abuso e ataques

---

## Referências

- [AWS Lambda](https://docs.aws.amazon.com/lambda)
- [Amazon DynamoDB](https://docs.aws.amazon.com/dynamodb)
- [Amazon API Gateway](https://docs.aws.amazon.com/apigateway)
- [AWS CDK](https://docs.aws.amazon.com/cdk)
- [AWS Pricing Calculator](https://calculator.aws)