#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
// import { NethaliCdkStack } from '../lib/nethali-cdk-stack';
import { NethaliPipelineStack } from '../lib/pipeline-stack';

const app = new cdk.App();
// new NethaliCdkStack(app, 'NethaliCdkStack', { });
new NethaliPipelineStack(app, 'CdkNethaliPipelineStack');