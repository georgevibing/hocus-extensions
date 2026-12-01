import { useMemo, useState } from "react";
import { Action, ActionPanel, Color, Icon, List, getPreferenceValues } from "@hocus/api";

interface Preferences {
  defaultRegion?: string;
}

interface AwsService {
  id: string;
  name: string;
  shortName: string;
  category: string;
  description: string;
  path: string;
  cli: string;
  global?: boolean;
  keywords: string[];
}

const REGIONS = [
  { code: "us-east-1", label: "US East (N. Virginia)" },
  { code: "us-east-2", label: "US East (Ohio)" },
  { code: "us-west-1", label: "US West (N. California)" },
  { code: "us-west-2", label: "US West (Oregon)" },
  { code: "eu-west-1", label: "Europe (Ireland)" },
  { code: "eu-west-2", label: "Europe (London)" },
  { code: "eu-central-1", label: "Europe (Frankfurt)" },
  { code: "eu-north-1", label: "Europe (Stockholm)" },
  { code: "ap-southeast-1", label: "Asia Pacific (Singapore)" },
  { code: "ap-southeast-2", label: "Asia Pacific (Sydney)" },
  { code: "ap-northeast-1", label: "Asia Pacific (Tokyo)" },
  { code: "ap-south-1", label: "Asia Pacific (Mumbai)" },
  { code: "ca-central-1", label: "Canada (Central)" },
  { code: "sa-east-1", label: "South America (Sao Paulo)" },
];

const AWS_SERVICES: AwsService[] = [
  // Compute & Containers
  { id: "ec2", name: "EC2", shortName: "Compute", category: "Compute & Containers", description: "Virtual servers, AMIs, EBS volumes, security groups", path: "ec2/home", cli: "ec2", keywords: ["instances", "vm", "ami", "ebs", "autoscaling"] },
  { id: "lambda", name: "AWS Lambda", shortName: "Serverless", category: "Compute & Containers", description: "Run code without provisioning servers", path: "lambda/home", cli: "lambda", keywords: ["functions", "faas", "serverless"] },
  { id: "ecs", name: "Elastic Container Service (ECS)", shortName: "Containers", category: "Compute & Containers", description: "Managed container orchestration and Fargate tasks", path: "ecs/v2/clusters", cli: "ecs", keywords: ["docker", "fargate", "tasks", "clusters"] },
  { id: "eks", name: "Elastic Kubernetes Service (EKS)", shortName: "Kubernetes", category: "Compute & Containers", description: "Managed Kubernetes control plane and node groups", path: "eks/home", cli: "eks", keywords: ["k8s", "kubernetes", "clusters"] },
  { id: "ecr", name: "Elastic Container Registry (ECR)", shortName: "Registry", category: "Compute & Containers", description: "Fully managed OCI and Docker container registry", path: "ecr/repositories", cli: "ecr", keywords: ["docker", "images", "registry"] },
  { id: "apprunner", name: "AWS App Runner", shortName: "Web Apps", category: "Compute & Containers", description: "Build and run containerized web applications and APIs", path: "apprunner/home", cli: "apprunner", keywords: ["paas", "containers", "web"] },
  { id: "lightsail", name: "Amazon Lightsail", shortName: "VPS", category: "Compute & Containers", description: "Simple virtual private servers and bundled plans", path: "ls/webapp/home", cli: "lightsail", keywords: ["vps", "hosting"] },
  { id: "batch", name: "AWS Batch", shortName: "Batch", category: "Compute & Containers", description: "Run batch computing jobs at scale", path: "batch/home", cli: "batch", keywords: ["jobs", "queues"] },
  { id: "elasticbeanstalk", name: "Elastic Beanstalk", shortName: "PaaS", category: "Compute & Containers", description: "Deploy and scale web apps automatically", path: "elasticbeanstalk/home", cli: "elasticbeanstalk", keywords: ["eb", "paas"] },

  // Storage
  { id: "s3", name: "Amazon S3", shortName: "Object Storage", category: "Storage", description: "Scalable object storage buckets and static sites", path: "s3/buckets", cli: "s3", global: true, keywords: ["buckets", "objects", "files", "storage"] },
  { id: "efs", name: "Elastic File System (EFS)", shortName: "NFS", category: "Storage", description: "Serverless elastic NFS file system", path: "efs/home", cli: "efs", keywords: ["nfs", "filesystem"] },
  { id: "fsx", name: "Amazon FSx", shortName: "File Systems", category: "Storage", description: "Lustre, Windows File Server, NetApp ONTAP, OpenZFS", path: "fsx/home", cli: "fsx", keywords: ["zfs", "lustre", "smb"] },
  { id: "backup", name: "AWS Backup", shortName: "Backup", category: "Storage", description: "Centralized backup and recovery across AWS services", path: "backup/home", cli: "backup", keywords: ["snapshots", "vault", "restore"] },
  { id: "storagegateway", name: "AWS Storage Gateway", shortName: "Hybrid", category: "Storage", description: "Hybrid cloud storage bridging on-prem and AWS", path: "storagegateway/home", cli: "storagegateway", keywords: ["hybrid", "tape", "volume"] },

  // Databases
  { id: "rds", name: "Amazon RDS & Aurora", shortName: "Relational DB", category: "Databases", description: "Managed PostgreSQL, MySQL, MariaDB, Aurora clusters", path: "rds/home", cli: "rds", keywords: ["postgres", "mysql", "aurora", "sql"] },
  { id: "dynamodb", name: "Amazon DynamoDB", shortName: "NoSQL", category: "Databases", description: "Fast serverless key-value and document database", path: "dynamodbv2/home", cli: "dynamodb", keywords: ["nosql", "tables", "gsi", "streams"] },
  { id: "elasticache", name: "Amazon ElastiCache", shortName: "Cache", category: "Databases", description: "Managed Redis, Valkey, and Memcached clusters", path: "elasticache/home", cli: "elasticache", keywords: ["redis", "valkey", "memcached"] },
  { id: "redshift", name: "Amazon Redshift", shortName: "Warehouse", category: "Databases", description: "Cloud data warehouse and serverless SQL analytics", path: "redshiftv2/home", cli: "redshift", keywords: ["warehouse", "olap", "sql"] },
  { id: "docdb", name: "Amazon DocumentDB", shortName: "MongoDB", category: "Databases", description: "Managed MongoDB-compatible JSON document database", path: "docdb/home", cli: "docdb", keywords: ["mongodb", "json", "nosql"] },
  { id: "neptune", name: "Amazon Neptune", shortName: "Graph DB", category: "Databases", description: "Managed graph database for Gremlin and Cypher", path: "neptune/home", cli: "neptune", keywords: ["graph", "gremlin", "cypher"] },
  { id: "memorydb", name: "Amazon MemoryDB", shortName: "In-Memory", category: "Databases", description: "Durable Redis/Valkey-compatible in-memory database", path: "memorydb/home", cli: "memorydb", keywords: ["redis", "valkey"] },
  { id: "timestream", name: "Amazon Timestream", shortName: "Time Series", category: "Databases", description: "Fast serverless time-series database", path: "timestream/home", cli: "timestream-write", keywords: ["metrics", "iot", "timeseries"] },

  // Networking & CDN
  { id: "vpc", name: "Amazon VPC", shortName: "Networking", category: "Networking & CDN", description: "Subnets, route tables, NAT gateways, peering, Transit Gateway", path: "vpcconsole/home", cli: "ec2", keywords: ["subnets", "nat", "cidr", "igw", "network"] },
  { id: "route53", name: "Amazon Route 53", shortName: "DNS", category: "Networking & CDN", description: "Hosted zones, DNS records, health checks, domain registration", path: "route53/v2/home", cli: "route53", global: true, keywords: ["dns", "domains", "hosted-zones"] },
  { id: "cloudfront", name: "Amazon CloudFront", shortName: "CDN", category: "Networking & CDN", description: "Global CDN distributions, invalidations, edge functions", path: "cloudfront/v4/home", cli: "cloudfront", global: true, keywords: ["cdn", "edge", "cache", "invalidation"] },
  { id: "apigateway", name: "Amazon API Gateway", shortName: "API", category: "Networking & CDN", description: "REST, HTTP, and WebSocket API management", path: "apigateway/main/apis", cli: "apigateway", keywords: ["rest", "http", "websocket", "endpoints"] },
  { id: "elb", name: "Elastic Load Balancing", shortName: "ALB / NLB", category: "Networking & CDN", description: "Application, Network, and Gateway load balancers", path: "ec2/home#LoadBalancers:", cli: "elbv2", keywords: ["alb", "nlb", "target-groups", "loadbalancer"] },
  { id: "directconnect", name: "AWS Direct Connect", shortName: "Private Link", category: "Networking & CDN", description: "Dedicated network connections to AWS", path: "directconnect/v2/home", cli: "directconnect", keywords: ["dx", "bgp", "on-prem"] },
  { id: "globalaccelerator", name: "AWS Global Accelerator", shortName: "Anycast", category: "Networking & CDN", description: "Static anycast IPs routing traffic over AWS backbone", path: "ec2/home#Accelerators:", cli: "globalaccelerator", global: true, keywords: ["anycast", "latency"] },

  // Security & Identity
  { id: "iam", name: "IAM", shortName: "Identity", category: "Security & Identity", description: "Users, roles, policies, OIDC providers, access keys", path: "iam/home", cli: "iam", global: true, keywords: ["roles", "policies", "users", "permissions", "sts"] },
  { id: "sso", name: "IAM Identity Center (SSO)", shortName: "SSO", category: "Security & Identity", description: "Workforce SSO across AWS accounts and apps", path: "singlesignon/home", cli: "sso-admin", keywords: ["sso", "saml", "permission-sets"] },
  { id: "cognito", name: "Amazon Cognito", shortName: "User Auth", category: "Security & Identity", description: "User pools, identity pools, OAuth2/OIDC auth", path: "cognito/v2/home", cli: "cognito-idp", keywords: ["auth", "oauth", "jwt", "users"] },
  { id: "secretsmanager", name: "AWS Secrets Manager", shortName: "Secrets", category: "Security & Identity", description: "Rotate, manage, and retrieve database and API secrets", path: "secretsmanager/listsecrets", cli: "secretsmanager", keywords: ["passwords", "credentials", "rotation"] },
  { id: "kms", name: "AWS KMS", shortName: "Encryption", category: "Security & Identity", description: "Manage cryptographic keys and envelope encryption", path: "kms/home", cli: "kms", keywords: ["keys", "encryption", "cmk"] },
  { id: "acm", name: "Certificate Manager (ACM)", shortName: "TLS Certs", category: "Security & Identity", description: "Provision and renew free public/private TLS certificates", path: "acm/home", cli: "acm", keywords: ["ssl", "tls", "https", "certs"] },
  { id: "waf", name: "AWS WAF & Shield", shortName: "Firewall", category: "Security & Identity", description: "Web ACLs, rate limiting, DDoS protection", path: "wafv2/homev2", cli: "wafv2", keywords: ["firewall", "ddos", "acl"] },
  { id: "guardduty", name: "Amazon GuardDuty", shortName: "Threat Detection", category: "Security & Identity", description: "Continuous threat detection for AWS accounts", path: "guardduty/home", cli: "guardduty", keywords: ["security", "threats", "findings"] },
  { id: "securityhub", name: "AWS Security Hub", shortName: "Posture", category: "Security & Identity", description: "Unified security posture and compliance standards", path: "securityhub/home", cli: "securityhub", keywords: ["compliance", "cis", "findings"] },
  { id: "inspector", name: "Amazon Inspector", shortName: "Vulnerability", category: "Security & Identity", description: "Automated vulnerability scanning for EC2, ECR, Lambda", path: "inspector/v2/home", cli: "inspector2", keywords: ["cve", "scan", "vulnerabilities"] },

  // Messaging & Integration
  { id: "sqs", name: "Amazon SQS", shortName: "Queues", category: "Messaging & Integration", description: "Standard and FIFO managed message queues", path: "sqs/v3/home", cli: "sqs", keywords: ["queue", "fifo", "dlq", "messages"] },
  { id: "sns", name: "Amazon SNS", shortName: "Pub/Sub", category: "Messaging & Integration", description: "Pub/sub topics, SMS, email, and mobile push notifications", path: "sns/v3/home", cli: "sns", keywords: ["pubsub", "topics", "notifications"] },
  { id: "eventbridge", name: "Amazon EventBridge", shortName: "Event Bus", category: "Messaging & Integration", description: "Serverless event buses, rules, pipes, and schedules", path: "events/home", cli: "events", keywords: ["events", "cron", "scheduler", "pipes"] },
  { id: "stepfunctions", name: "AWS Step Functions", shortName: "Workflows", category: "Messaging & Integration", description: "Visual state machines orchestrating distributed workflows", path: "states/home", cli: "stepfunctions", keywords: ["workflows", "state-machine", "asl"] },
  { id: "ses", name: "Amazon SES", shortName: "Email", category: "Messaging & Integration", description: "Transactional and marketing email sending service", path: "ses/home", cli: "sesv2", keywords: ["email", "smtp", "dkim"] },
  { id: "appsync", name: "AWS AppSync", shortName: "GraphQL", category: "Messaging & Integration", description: "Managed GraphQL and Pub/Sub APIs", path: "appsync/home", cli: "appsync", keywords: ["graphql", "realtime", "subscriptions"] },
  { id: "msk", name: "Amazon MSK", shortName: "Kafka", category: "Messaging & Integration", description: "Managed Streaming for Apache Kafka clusters", path: "msk/home", cli: "kafka", keywords: ["kafka", "streaming", "topics"] },

  // AI & Machine Learning
  { id: "bedrock", name: "Amazon Bedrock", shortName: "GenAI", category: "AI & Machine Learning", description: "Foundation models, knowledge bases, agents, guardrails", path: "bedrock/home", cli: "bedrock", keywords: ["llm", "ai", "claude", "foundation-models", "rag"] },
  { id: "sagemaker", name: "Amazon SageMaker", shortName: "ML Studio", category: "AI & Machine Learning", description: "Build, train, and deploy machine learning models", path: "sagemaker/home", cli: "sagemaker", keywords: ["ml", "notebooks", "training", "endpoints"] },
  { id: "rekognition", name: "Amazon Rekognition", shortName: "Vision", category: "AI & Machine Learning", description: "Image and video analysis APIs", path: "rekognition/home", cli: "rekognition", keywords: ["vision", "ocr", "images"] },
  { id: "textract", name: "Amazon Textract", shortName: "OCR", category: "AI & Machine Learning", description: "Extract text, forms, and tables from documents", path: "textract/home", cli: "textract", keywords: ["pdf", "ocr", "documents"] },
  { id: "transcribe", name: "Amazon Transcribe", shortName: "Speech-to-Text", category: "AI & Machine Learning", description: "Automatic speech recognition for audio streams", path: "transcribe/home", cli: "transcribe", keywords: ["audio", "stt", "speech"] },
  { id: "polly", name: "Amazon Polly", shortName: "Text-to-Speech", category: "AI & Machine Learning", description: "Neural text-to-speech voice synthesis", path: "polly/home", cli: "polly", keywords: ["tts", "voice", "audio"] },

  // Analytics & Data
  { id: "athena", name: "Amazon Athena", shortName: "SQL on S3", category: "Analytics & Data", description: "Serverless interactive SQL queries directly on S3", path: "athena/home", cli: "athena", keywords: ["sql", "trino", "presto", "s3"] },
  { id: "glue", name: "AWS Glue", shortName: "ETL & Catalog", category: "Analytics & Data", description: "Serverless data integration, crawlers, and Data Catalog", path: "glue/home", cli: "glue", keywords: ["etl", "spark", "catalog"] },
  { id: "kinesis", name: "Amazon Kinesis", shortName: "Streams", category: "Analytics & Data", description: "Real-time data streams and Firehose delivery", path: "kinesis/home", cli: "kinesis", keywords: ["streaming", "firehose", "shards"] },
  { id: "opensearch", name: "Amazon OpenSearch Service", shortName: "Search", category: "Analytics & Data", description: "Managed OpenSearch / Elasticsearch domains and serverless", path: "aos/home", cli: "opensearch", keywords: ["elasticsearch", "search", "logs", "vector"] },
  { id: "emr", name: "Amazon EMR", shortName: "Spark / Hadoop", category: "Analytics & Data", description: "Managed big data clusters for Spark, Hive, and Flink", path: "emr/home", cli: "emr", keywords: ["spark", "hadoop", "flink"] },
  { id: "quicksight", name: "Amazon QuickSight", shortName: "BI", category: "Analytics & Data", description: "Serverless business intelligence dashboards", path: "quicksight/home", cli: "quicksight", keywords: ["bi", "charts", "dashboards"] },

  // Developer Tools
  { id: "codepipeline", name: "AWS CodePipeline", shortName: "CI/CD", category: "Developer Tools", description: "Continuous delivery pipelines for release automation", path: "codesuite/codepipeline/pipelines", cli: "codepipeline", keywords: ["cicd", "deploy", "pipeline"] },
  { id: "codebuild", name: "AWS CodeBuild", shortName: "Builds", category: "Developer Tools", description: "Managed build and test runner environments", path: "codesuite/codebuild/projects", cli: "codebuild", keywords: ["ci", "build", "tests"] },
  { id: "codeartifact", name: "AWS CodeArtifact", shortName: "Packages", category: "Developer Tools", description: "Managed npm, PyPI, Maven, and NuGet artifact repos", path: "codesuite/codeartifact/home", cli: "codeartifact", keywords: ["npm", "maven", "pypi", "packages"] },
  { id: "amplify", name: "AWS Amplify", shortName: "Fullstack", category: "Developer Tools", description: "Host frontend web apps and full-stack TypeScript backends", path: "amplify/home", cli: "amplify", keywords: ["hosting", "nextjs", "frontend"] },
  { id: "cloudshell", name: "AWS CloudShell", shortName: "Browser Shell", category: "Developer Tools", description: "Pre-authenticated browser terminal with AWS CLI", path: "cloudshell/home", cli: "cloudshell", keywords: ["terminal", "bash", "cli"] },

  // Management, Observability & Governance
  { id: "cloudwatch", name: "Amazon CloudWatch", shortName: "Monitoring", category: "Management & Observability", description: "Logs, metrics, dashboards, alarms, and Log Insights", path: "cloudwatch/home", cli: "cloudwatch", keywords: ["logs", "metrics", "alarms", "insights"] },
  { id: "cloudtrail", name: "AWS CloudTrail", shortName: "Audit Logs", category: "Management & Observability", description: "Track API activity and governance audit trails", path: "cloudtrailv2/home", cli: "cloudtrail", keywords: ["audit", "events", "compliance"] },
  { id: "cloudformation", name: "AWS CloudFormation", shortName: "IaC", category: "Management & Observability", description: "Infrastructure as Code stacks, drift, and StackSets", path: "cloudformation/home", cli: "cloudformation", keywords: ["iac", "stacks", "cdk", "sam"] },
  { id: "ssm", name: "AWS Systems Manager (SSM)", shortName: "Ops & Params", category: "Management & Observability", description: "Parameter Store, Session Manager, Run Command, Patch", path: "systems-manager/parameters", cli: "ssm", keywords: ["parameter-store", "session-manager", "ops"] },
  { id: "config", name: "AWS Config", shortName: "Compliance", category: "Management & Observability", description: "Resource inventory, change timeline, and compliance rules", path: "config/home", cli: "configservice", keywords: ["inventory", "rules", "drift"] },
  { id: "xray", name: "AWS X-Ray", shortName: "Tracing", category: "Management & Observability", description: "Distributed tracing and service latency maps", path: "xray/home", cli: "xray", keywords: ["traces", "apm", "latency"] },
  { id: "organizations", name: "AWS Organizations", shortName: "Multi-Account", category: "Management & Observability", description: "Manage OUs, SCPs, and consolidated AWS accounts", path: "organizations/v2/home", cli: "organizations", global: true, keywords: ["scp", "accounts", "ou"] },
  { id: "billing", name: "Billing & Cost Explorer", shortName: "FinOps", category: "Management & Observability", description: "Cost Explorer, budgets, invoices, and Savings Plans", path: "costmanagement/home", cli: "ce", global: true, keywords: ["cost", "budgets", "invoices", "finops"] },
  { id: "servicequotas", name: "Service Quotas", shortName: "Limits", category: "Management & Observability", description: "View and request AWS service quota increases", path: "servicequotas/home", cli: "service-quotas", keywords: ["limits", "quotas"] },
  { id: "health", name: "AWS Health Dashboard", shortName: "Status", category: "Management & Observability", description: "Account-specific operational events and outages", path: "health/home", cli: "health", global: true, keywords: ["outages", "status", "incidents"] },
];

const CATEGORY_COLORS: Record<string, Color> = {
  "Compute & Containers": Color.Orange,
  Storage: Color.Green,
  Databases: Color.Blue,
  "Networking & CDN": Color.Purple,
  "Security & Identity": Color.Red,
  "Messaging & Integration": Color.Magenta,
  "AI & Machine Learning": Color.Yellow,
  "Analytics & Data": Color.Blue,
  "Developer Tools": Color.Green,
  "Management & Observability": Color.SecondaryText,
};

function buildConsoleUrl(service: AwsService, region: string): string {
  const effectiveRegion = service.global ? "us-east-1" : region;
  const [cleanPath, hash] = service.path.split("#");
  const base = `https://${effectiveRegion}.console.aws.amazon.com/${cleanPath}?region=${effectiveRegion}`;
  return hash ? `${base}#${hash}` : base;
}

export default function Command() {
  const { defaultRegion } = getPreferenceValues<Preferences>();
  const [region, setRegion] = useState(defaultRegion || "us-east-1");

  const grouped = useMemo(() => {
    const map = new Map<string, AwsService[]>();
    for (const svc of AWS_SERVICES) {
      const list = map.get(svc.category) ?? [];
      list.push(svc);
      map.set(svc.category, list);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <List
      searchBarPlaceholder={`Search ${AWS_SERVICES.length} AWS Console services (${region})...`}
      searchBarAccessory={
        <List.Dropdown
          tooltip="AWS Region"
          value={region}
          storeValue
          onChange={setRegion}
        >
          {REGIONS.map((r) => (
            <List.Dropdown.Item
              key={r.code}
              title={`${r.code}: ${r.label}`}
              value={r.code}
            />
          ))}
        </List.Dropdown>
      }
    >
      {grouped.map(([category, services]) => (
        <List.Section key={category} title={category} subtitle={`${services.length}`}>
          {services.map((svc) => {
            const url = buildConsoleUrl(svc, region);
            const tagColor = CATEGORY_COLORS[category] ?? Color.Orange;
            return (
              <List.Item
                key={svc.id}
                id={svc.id}
                icon={{ source: Icon.Cloud, tintColor: tagColor }}
                title={svc.name}
                subtitle={svc.description}
                keywords={[svc.id, svc.shortName, svc.category, svc.cli, ...svc.keywords]}
                accessories={[
                  { tag: { value: svc.shortName, color: tagColor } },
                  {
                    text: svc.global ? "Global" : region,
                  },
                ]}
                actions={
                  <ActionPanel>
                    <Action.OpenInBrowser
                      title={`Open ${svc.name} in AWS Console`}
                      url={url}
                    />
                    <Action.CopyToClipboard
                      title="Copy Console URL"
                      content={url}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                    />
                    <Action.CopyToClipboard
                      title="Copy AWS CLI Help Command"
                      content={`aws ${svc.cli} help --region ${region}`}
                      shortcut={{ modifiers: ["cmd", "shift"], key: "t" }}
                    />
                    <Action.OpenInBrowser
                      title="Open AWS Console Home"
                      url={`https://${region}.console.aws.amazon.com/console/home?region=${region}`}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ))}
    </List>
  );
}
