import { RemovalPolicy } from "aws-cdk-lib";
import { AttributeType, Table, TableEncryption } from "aws-cdk-lib/aws-dynamodb";
import { Code, Function, IFunction, Runtime } from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

export interface HitCounterProps {
  /** The function for which we want to count url hits **/
  downstream: IFunction;

  /**
   * The read capacity units for the table
   * Must be greater than 5 and lower than 20
   * @default 5
   */
  readCapacity?: number; // ? Indicates that this property is optional
}

export class HitCounter extends Construct {
  /** Allows accessing the counter function */
  public readonly handler: Function;

  /** Allows accessing the hit counter table */
  public readonly table: Table;

  constructor(scope: Construct, id: string, props: HitCounterProps) {
    if (props.readCapacity !== undefined && (props.readCapacity < 5 || props.readCapacity > 20)) {
      throw new Error("readCapacity must be greater than 5 and less than 20");
    }
    
    super(scope, id);

    // Create the DynamoDB table to store the hits
    this.table = new Table(this, "Hits", {
      partitionKey: { name: "path", type: AttributeType.STRING },
      encryption: TableEncryption.AWS_MANAGED, // Enable server-side encryption
      readCapacity: props.readCapacity ?? 5, // Default to 5 if not provided
      removalPolicy: RemovalPolicy.DESTROY, // NOT recommended for production code
    });

    // Create the Lambda function that will increment the hit counter
    this.handler = new Function(this, "HitCounterHandler", {
      runtime: Runtime.NODEJS_LATEST,
      handler: "hitcounter.handler",
      code: Code.fromAsset("lambda"),
      environment: {
        DOWNSTREAM_FUNCTION_NAME: props.downstream.functionName,
        HITS_TABLE_NAME: this.table.tableName,
      },
    });

    // Grant the Lambda function read/write permissions to the DynamoDB table
    this.table.grantReadWriteData(this.handler);
    
    // Grant the Lambda function permission to invoke the downstream function
    props.downstream.grantInvoke(this.handler);
  }
}