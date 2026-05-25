#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { ContadorStack } from '../lib/contador-stack';

const app = new cdk.App();
new ContadorStack(app, 'ContadorAcessos-Dev-Stack', {
  env: { 
    account: process.env.CDK_DEFAULT_ACCOUNT, 
    region: process.env.CDK_DEFAULT_REGION 
  },
});
