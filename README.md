# Nethali CDK Project: Serverless HitCounter with Self-Mutating Pipeline

This is a project for CDK development with TypeScript.

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

* `npm run build`   compile typescript to js
* `npm run watch`   watch for changes and compile
* `npm run test`    perform the jest unit tests
* `npx cdk deploy`  deploy this stack to your default AWS account/region
* `npx cdk diff`    compare deployed stack with current state
* `npx cdk synth`   emits the synthesized CloudFormation template

This repository contains an AWS CDK application that deploys a serverless web architecture. It includes a custom HitCounter construct, an API Gateway, and a fully automated CI/CD pipeline built with **CodePipeline V2**.

## 🏗 Architecture

- **S3 Source:** The pipeline is triggered by a zip archive uploaded to a versioned S3 bucket.
- **CDK Pipeline:** A self-mutating pipeline that updates its own structure when you change the infrastructure code.
- **Application Stack:**
  - **Lambda Function:** Core logic for the "Hello World" service.
  - **HitCounter:** A custom construct that increments a DynamoDB count for every hit.
  - **API Gateway:** Provides a RESTful endpoint for the Lambda function.
  - **Table Viewer:** A UI for viewing the DynamoDB hit counts in real-time.

---

## 🚀 Key Features

### **1. Self-Mutation & Automatic Restart**
The pipeline is configured with `restartExecutionOnUpdate: true`. When you modify the pipeline's structure (e.g., adding a new stage), it updates itself and automatically restarts to run the latest version.

### **2. Pipeline Variables (CodePipeline V2)**
This pipeline uses native V2 variables for environment-specific deployments:
- `ENVIRONMENT`: (Default: `dev`)
- `VERSION`: (Default: `1.0.0`)

### **3. Post-Deployment Validation**
The pipeline includes two automated `CodeBuildStep` tests that run after the deployment stage:
- **TestViewer:** Verifies the Table Viewer UI is accessible via `curl`.
- **TestAPI:** Pings the API Gateway endpoints (`/`, `/hello`, `/test`) to ensure backend health.

---
