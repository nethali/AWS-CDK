import { Stack, StackProps, CfnOutput } from "aws-cdk-lib";
import { Construct } from 'constructs';
import { Code, Function, Runtime } from 'aws-cdk-lib/aws-lambda';
import { LambdaRestApi } from "aws-cdk-lib/aws-apigateway";
import { HitCounter } from "./hitcounter";
import { TableViewer } from "cdk-dynamo-table-viewer";

export class NethaliCdkStack extends Stack {
  // Declare properties to expose outputs
  public readonly hcEndpoint: CfnOutput;
  public readonly hcViewerUrl: CfnOutput;

  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // The code that defines your stack goes here

    // Defines an AWS Lambda resource
    const hello = new Function(this, "HelloHandler", {
      runtime: Runtime.NODEJS_LATEST, // Execution environment
      code: Code.fromAsset("lambda"), // Code loaded from "lambda" directory
      handler: "hello.handler", // File is "hello", function is "handler"
    });

    // Defines a HitCounter construct to count invocations of the "hello" function
    const helloWithCounter = new HitCounter(this, "HelloHitCounter", {
      downstream: hello,
    });

    // Defines an API Gateway REST API resource backed by our "hello" function.
    const apigateway = new LambdaRestApi(this, "Endpoint", {
      handler: helloWithCounter.handler,
    });

    const tv = new TableViewer(this, 'ViewHitCounter', {
      table: helloWithCounter.table,
      title: 'Hello Hits',
    });

    // Assign the actual CfnOutput objects to this class properties
    this.hcEndpoint = new CfnOutput(this, 'GatewayUrl', {
      value: apigateway.url
    });

    this.hcViewerUrl = new CfnOutput(this, 'TableViewerUrl', {
      value: tv.endpoint
    });
  }
}