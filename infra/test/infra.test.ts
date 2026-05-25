import { test } from '@jest/globals';
import * as cdk from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { ContadorStack } from '../lib/contador-stack';

test('stack- tabela, Lambda e API Gateway', () => {
  const app = new cdk.App();
  const stack = new ContadorStack(app, 'TestStack');
  const template = Template.fromStack(stack);

  template.hasResourceProperties('AWS::DynamoDB::Table', {
    TableName: 'contador-acessos-dev-table',
    BillingMode: 'PAY_PER_REQUEST',
  });

  template.hasResourceProperties('AWS::Lambda::Function', {
    FunctionName: 'contador-acessos-dev-lambda',
    Runtime: 'python3.12',
    Handler: 'handler.lambda_handler',
  });

  template.resourceCountIs('AWS::ApiGatewayV2::Api', 1);
});
