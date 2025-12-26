import { Stack } from "aws-cdk-lib";
import { Template, Capture } from "aws-cdk-lib/assertions";
import { Code, Function, Runtime } from "aws-cdk-lib/aws-lambda";
import { HitCounter } from "../lib/hitcounter";

test("DynamoDB Table Created with Encryption", () => {
  const stack = new Stack();
  // WHEN
  new HitCounter(stack, "MyTestConstruct", {
    downstream: new Function(stack, "TestFunction", {
      runtime: Runtime.NODEJS_LATEST,
      handler: "hello.handler",
      code: Code.fromAsset("lambda"),
    }),
  });
  // THEN
  const template = Template.fromStack(stack);
  // template.resourceCountIs("AWS::DynamoDB::Table", 1);
  template.hasResourceProperties("AWS::DynamoDB::Table", {
    SSESpecification: {
      SSEEnabled: true,
    },
  });
});

test("Lambda Has Environment Variables", () => {
  const stack = new Stack();
  // WHEN
  new HitCounter(stack, "MyTestConstruct", {
    downstream: new Function(stack, "TestFunction", {
      runtime: Runtime.NODEJS_LATEST,
      handler: "hello.handler",
      code: Code.fromAsset("lambda"),
    }),
  });
  // THEN
  const template = Template.fromStack(stack);
  const envCapture = new Capture();
  template.hasResourceProperties("AWS::Lambda::Function", {
    Environment: envCapture,
  });

  expect(envCapture.asObject()).toEqual({
    Variables: {
      DOWNSTREAM_FUNCTION_NAME: {
        // Ref: "TestFunction22AD90FC",
        Ref: expect.stringMatching(/TestFunction/),
      },
      HITS_TABLE_NAME: {
        // Ref: "MyTestConstructHits24A357F0",
        Ref: expect.stringMatching(/MyTestConstructHits/),
      },
    },
  });
});

test("Read capacity can be configured", () => {
  const stack = new Stack();

  expect(() => {
    new HitCounter(stack, "MyTestConstruct", {
      downstream: new Function(stack, "TestFunction", {
        runtime: Runtime.NODEJS_LATEST,
        handler: "hello.handler",
        code: Code.fromAsset("lambda"),
      }),
      readCapacity: 3,
    });
  }).toThrowError(/readCapacity must be greater than 5 and less than 20/);
});