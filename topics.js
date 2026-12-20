const topicDefinitions = [
  ['iam', 'IAM', /\b(?:IAM|Identity and Access Management|identity-based polic(?:y|ies)|service control polic(?:y|ies)|instance profiles?)\b/i, 'Identity and Access Management'],
  ['sqs', 'Amazon SQS', /\b(?:SQS|Simple Queue Service)\b/i, 'Simple Queue Service'],
  ['s3', 'Amazon S3', /\b(?:S3|Simple Storage Service)\b/i, 'Simple Storage Service'],
  ['ec2', 'Amazon EC2', /\b(?:EC2|Elastic Compute Cloud)\b/i],
  ['vpc', 'Amazon VPC', /\b(?:VPCs?|Virtual Private Cloud|PrivateLink|NAT gateways?|internet gateways?|network ACLs?|subnets?)\b/i],
  ['rds', 'Amazon RDS', /\b(?:RDS|Relational Database Service)\b/i],
  ['aurora', 'Amazon Aurora', /\bAurora\b/i],
  ['dynamodb', 'Amazon DynamoDB', /\bDynamoDB\b/i],
  ['lambda', 'AWS Lambda', /\bLambda\b/i],
  ['cloudfront', 'Amazon CloudFront', /\bCloudFront\b/i],
  ['route53', 'Amazon Route 53', /\bRoute\s*53\b/i],
  ['elb', 'Elastic Load Balancing', /\b(?:load balanc(?:ers?|ing)|ELB|ALB|NLB|GWLB)\b/i, 'ALB NLB GWLB load balancer'],
  ['autoscaling', 'AWS Auto Scaling', /\bauto[ -]?scal(?:ing|ed|es?)\b/i],
  ['ebs', 'Amazon EBS', /\b(?:EBS|Elastic Block Store)\b/i],
  ['efs', 'Amazon EFS', /\b(?:EFS|Elastic File System)\b/i],
  ['fsx', 'Amazon FSx', /\bFSx\b/i],
  ['elasticache', 'Amazon ElastiCache', /\bElastiCache\b/i],
  ['sns', 'Amazon SNS', /\b(?:SNS|Simple Notification Service)\b/i],
  ['eventbridge', 'Amazon EventBridge', /\b(?:EventBridge|CloudWatch Events)\b/i],
  ['kinesis', 'Amazon Kinesis & Data Firehose', /\b(?:Kinesis|(?:Data |Delivery )?Firehose)\b/i],
  ['apigateway', 'Amazon API Gateway', /\bAPI Gateway\b/i],
  ['ecs', 'Amazon ECS & AWS Fargate', /\b(?:ECS|Elastic Container Service|Fargate)\b/i],
  ['eks', 'Amazon EKS', /\b(?:EKS|Elastic Kubernetes Service)\b/i],
  ['ecr', 'Amazon ECR', /\b(?:ECR|Elastic Container Registry)\b/i],
  ['kms', 'AWS KMS', /\b(?:KMS|Key Management Service|SSE-KMS)\b/i],
  ['secrets', 'AWS Secrets Manager', /\bSecrets Manager\b/i],
  ['organizations', 'AWS Organizations', /\b(?:AWS Organizations|service control polic(?:y|ies)|SCPs?)\b/i],
  ['waf', 'AWS WAF & AWS Shield', /\b(?:WAF|AWS Shield|web application firewall)\b/i],
  ['cloudwatch', 'Amazon CloudWatch', /\bCloudWatch\b/i],
  ['cloudtrail', 'AWS CloudTrail', /\bCloudTrail\b/i],
  ['config', 'AWS Config', /\bAWS Config\b/i],
  ['backup', 'AWS Backup', /\bAWS Backup\b/i],
  ['storagegateway', 'AWS Storage Gateway', /\b(?:Storage Gateway|(?:File|Volume|Tape) Gateway)\b/i],
  ['directconnect', 'AWS Direct Connect', /\bDirect Connect\b/i],
  ['vpn', 'AWS VPN', /\b(?:VPNs?|Site-to-Site VPN|Client VPN)\b/i],
  ['dms', 'AWS DMS', /\b(?:DMS|Database Migration Service)\b/i],
  ['datasync', 'AWS DataSync', /\bDataSync\b/i],
  ['snow', 'AWS Snow Family', /\b(?:Snowball|Snowcone|Snowmobile|Snow Family)\b/i],
  ['athena', 'Amazon Athena', /\bAthena\b/i],
  ['glue', 'AWS Glue', /\b(?:AWS Glue|Glue Data Catalog)\b/i],
  ['redshift', 'Amazon Redshift', /\bRedshift\b/i],
  ['emr', 'Amazon EMR', /\b(?:EMR|Elastic MapReduce)\b/i],
  ['opensearch', 'Amazon OpenSearch Service', /\b(?:OpenSearch|Elasticsearch Service)\b/i],
  ['stepfunctions', 'AWS Step Functions', /\bStep Functions\b/i],
  ['cognito', 'Amazon Cognito', /\bCognito\b/i],
  ['cloudformation', 'AWS CloudFormation', /\bCloudFormation\b/i],
  ['elasticbeanstalk', 'AWS Elastic Beanstalk', /\bElastic Beanstalk\b/i],
  ['globalaccelerator', 'AWS Global Accelerator', /\bGlobal Accelerator\b/i],
  ['systemsmanager', 'AWS Systems Manager', /\b(?:Systems Manager|SSM|Parameter Store)\b/i],
  ['cost', 'Chi phí AWS', /\b(?:Cost Explorer|Cost and Usage Report|AWS Budgets|Savings Plans?|cost allocation tags?|Trusted Advisor)\b/i]
];

function topicPlainText(markup) {
  return markup.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ');
}

const topicQuestionText = EXAMS.flatMap(exam => exam.questions).map(question => ({
  id: question.id,
  scenario: topicPlainText(question.prompt),
  solution: topicPlainText(question.correct.map(index => question.options[index]).join(' '))
}));

const topics = topicDefinitions.map(([id, name, matcher, aliases = '']) => {
  // Put questions whose solution uses the service before those that mention it in the scenario.
  const solutions = [];
  const scenarios = [];
  for (const question of topicQuestionText) {
    if (matcher.test(question.solution)) solutions.push(question.id);
    else if (matcher.test(question.scenario)) scenarios.push(question.id);
  }
  return { id, name, searchTerms: [id, name, aliases].join(' '), ids: [...solutions, ...scenarios] };
}).filter(topic => topic.ids.length > 0);
const topicById = Object.fromEntries(topics.map(topic => [topic.id, topic]));
