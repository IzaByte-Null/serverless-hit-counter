import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { Table, AttributeType, BillingMode } from 'aws-cdk-lib/aws-dynamodb';
import { Function, Runtime, Code } from 'aws-cdk-lib/aws-lambda';
import { HttpApi, HttpMethod, CorsHttpMethod } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as path from 'path';

const CONFIG = {
  TABLE_NAME: 'contador-acessos-dev-table',
  PARTITION_KEY: 'id',
  COUNTER_KEY: 'hits',
  ATTRIBUTE_NAME: 'counter',
  LAMBDA_MEMORY_MB: 128,
  LAMBDA_TIMEOUT_SECONDS: 3,
  LAMBDA_RUNTIME: Runtime.PYTHON_3_12,
  API_ROUTE: '/v1/acessos',
  CORS_ORIGINS: ['*'],
  REMOVAL_POLICY: cdk.RemovalPolicy.DESTROY,
};

export class ContadorStack extends cdk.Stack {
  public readonly apiUrl: string;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const table = new Table(this, 'ContadorAcessosTable', {
      tableName: CONFIG.TABLE_NAME,
      partitionKey: { name: CONFIG.PARTITION_KEY, type: AttributeType.STRING },
      billingMode: BillingMode.PAY_PER_REQUEST,
      removalPolicy: CONFIG.REMOVAL_POLICY,
    });

    const counterFn = new Function(this, 'ContadorAcessosLambda', {
      functionName: 'contador-acessos-dev-lambda',
      runtime: CONFIG.LAMBDA_RUNTIME,
      handler: 'handler.lambda_handler',
      code: Code.fromAsset(path.join(__dirname, '../../lambda')),
      memorySize: CONFIG.LAMBDA_MEMORY_MB,
      timeout: cdk.Duration.seconds(CONFIG.LAMBDA_TIMEOUT_SECONDS),
      environment: {
        TABLE_NAME: table.tableName,
        COUNTER_KEY: CONFIG.COUNTER_KEY,
        ATTRIBUTE_NAME: CONFIG.ATTRIBUTE_NAME,
      },
    });

    table.grantReadWriteData(counterFn);

    const api = new HttpApi(this, 'ContadorAcessosGatewayApi', {
      apiName: 'contador-acessos-dev-api',
      description: 'API corporativa serverless para contador de acessos',
      corsPreflight: {
        allowOrigins: CONFIG.CORS_ORIGINS,
        allowMethods: [CorsHttpMethod.GET],
        allowHeaders: ['Content-Type'],
      },
    });

    api.addRoutes({
      path: CONFIG.API_ROUTE,
      methods: [HttpMethod.GET],
      integration: new HttpLambdaIntegration('ContadorAcessosIntegration', counterFn),
    });

    const apiEndpoint = `${api.apiEndpoint}${CONFIG.API_ROUTE}`;
    this.apiUrl = apiEndpoint;

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: apiEndpoint,
      description: 'URL publica do endpoint GET /v1/acessos',
      exportName: 'ContadorApiUrl',
    });

    new cdk.CfnOutput(this, 'TableName', {
      value: table.tableName,
      description: 'Nome da tabela DynamoDB',
      exportName: 'ContadorTableName',
    });

    new cdk.CfnOutput(this, 'LambdaFunctionName', {
      value: counterFn.functionName,
      description: 'Nome da funcao Lambda',
      exportName: 'ContadorLambdaName',
    });
  }
}
