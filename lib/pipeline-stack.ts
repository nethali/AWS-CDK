import { Stack, StackProps, RemovalPolicy, CfnOutput } from "aws-cdk-lib";
import { Bucket, BlockPublicAccess } from "aws-cdk-lib/aws-s3";
import { Construct } from "constructs";
import * as pipelines from "aws-cdk-lib/pipelines";
import * as codepipeline from "aws-cdk-lib/aws-codepipeline";
import { NethaliPipelineStage } from "./pipeline-stage";
import { CodeBuildStep } from "aws-cdk-lib/pipelines";

export class NethaliPipelineStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // Creates an S3 bucket for git remote
    const gitBucket = new Bucket(this, "GitBucket", {
      bucketName: `nethali-git-${this.account}-${this.region}`,
      versioned: true,
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      removalPolicy: RemovalPolicy.DESTROY, // For example we will cleanup, use RETAIN in prod
      autoDeleteObjects: true,
    });

    // Output the bucket name for easy reference
    new CfnOutput(this, "GitBucketName", {
      value: gitBucket.bucketName,
      description: "S3 bucket name for git remote",
    });
    
    // Define the low-level Pipeline (L2) to support Variables
    const internalPipeline = new codepipeline.Pipeline(this, "InternalPipeline", {
      pipelineName: "NethaliSamplePipeline",
      pipelineType: codepipeline.PipelineType.V2, // Required for variables
      restartExecutionOnUpdate: true, // Restart pipeline on stack update
      variables: [
        new codepipeline.Variable({
          variableName: 'ENVIRONMENT',
          description: 'Deployment environment',
          defaultValue: 'dev',
        }),
        new codepipeline.Variable({
          variableName: 'VERSION',
          description: 'Application version',
          defaultValue: '1.0.0',
        }),
      ],
    });

    // Create the high-level CDK Pipeline wrapping the internal one
    const pipeline = new pipelines.CodePipeline(this, "Pipeline", {
      // This links the high-level synth process to your variable-ready pipeline
      codePipeline: internalPipeline, 
      synth: new pipelines.CodeBuildStep("SynthStep", {
        input: pipelines.CodePipelineSource.s3(gitBucket, "nethali-repo/refs/heads/master/repo.zip"),
        commands: [
          "npm ci", 
          "npm run build", 
          "npx cdk synth"
        ],
        // Access variables using the internalPipeline reference
        env: {
          ENVIRONMENT: "#{variables.ENVIRONMENT}",
          VERSION: "#{variables.VERSION}",
        },
      }),
    });

    // Add deployment stage to the pipeline
    const deploy = new NethaliPipelineStage(this, "Deploy");
    const deployStage = pipeline.addStage(deploy);
    
    // Add test actions with variable usage
    deployStage.addPost(
      new CodeBuildStep("TestViewer", {
        projectName: "TestViewer",
        envFromCfnOutputs: {
          ENDPOINT_URL: deploy.hcViewerUrl,
        },
        env: {
          ENVIRONMENT: "#{variables.ENVIRONMENT}",
          VERSION: "#{variables.VERSION}",
        },
        commands: [
          'echo "Testing TableViewer in environment: $ENVIRONMENT, version: $VERSION"',
          'echo "Source: S3 git remote with automatic zip archive"',
          "curl -Ssf $ENDPOINT_URL"
        ],
      }),

      new CodeBuildStep("TestAPI", {
        projectName: "TestAPI",
        envFromCfnOutputs: {
          ENDPOINT_URL: deploy.hcEndpoint,
        },
        env: {
          ENVIRONMENT: "#{variables.ENVIRONMENT}",
          VERSION: "#{variables.VERSION}",
          GIT_BUCKET_NAME: gitBucket.bucketName,
        },
        commands: [
          'echo "Testing API in environment: $ENVIRONMENT, version: $VERSION"',
          'echo "Deployed from S3 bucket: $GIT_BUCKET_NAME"',
          "curl -Ssf $ENDPOINT_URL",
          "curl -Ssf $ENDPOINT_URL/hello",
          "curl -Ssf $ENDPOINT_URL/test"
        ],
      })
    );
  }
}