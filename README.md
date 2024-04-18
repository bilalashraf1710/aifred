# AIfred

## Install AWS CLI 

https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html

## Configure AWS locally

### Setup the config file

Update or create the file config

On linux: ~/.aws/config

On Windows C:\Users\USERNAME\.aws\config

Add this to the file:

```text
[profile aifred-prod]
region = us-east-1
sso_start_url = https://ish-consulting.awsapps.com/start
sso_region = us-east-1
sso_account_id = 654654402662
sso_role_name = AdministratorAccess

[profile aifred-dev]
region = us-east-1
sso_start_url = https://ish-consulting.awsapps.com/start
sso_region = us-east-1
sso_account_id = 767397732506
sso_role_name = AdministratorAccess
```

The `sso_account_id` is the aws account target

This add two profiles: alfred-dev and alfred-prod

If you're getting `ForbiddenAccess` errors, you might not have access to the `AdministratorAccess` role - change it to `PowerUserAccess`.

### Login to the CLI

You can read more here: https://docs.aws.amazon.com/cli/latest/userguide/cli-configure-envvars.html#envvars-set

To specify the AWS profile: `setx AWS_PROFILE aifred-dev`

To authenticate to AWS: `aws sso login`

Should trigger the browser, continue on the browser

### Install ElasticMQ

https://github.com/softwaremill/elasticmq

This tool is used for emulating Amazon SQS queues locally.

Download from [this link](https://s3-eu-west-1.amazonaws.com/softwaremill-public/elasticmq-server-1.4.2.jar), then copy it into repository root folder.

### Install DynamoDb (Locally)

https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.DownloadingAndRunning.html#DynamoDBLocal.DownloadingAndRunning.title

This downloadable dynamodb is used for local development with DynamoDb.

Download from [this link](https://d1ni2b6xgvw0s0.cloudfront.net/v2.x/dynamodb_local_latest.zip), then copy it into repository root folder.

### Install Ollama

https://ollama.com/

Ollama is needed to run some of the local LLM models.

After installation, remember to pull the required models, depending on which local `ModelConfig` you've configured in .env:

`ollama pull llama2`

`ollama pull mistral`

`ollama pull zephyr`

## Use the right profile in the node script

In the file `.env.example` you have two env var related to the CLI `AWS_PROFILE and AWS_REGION`
If you did login properly, this is all you need to work with AWS online with AdministratorAccess.

So copy the file `.env.example` to `.env`

## Start the local server

Remember to do yarn install

Fill in Slack bot .env values from the General settings of the Slack App.
For local connection to Slack, we use [https://ngrok.com/](ngrok) - after registering, create a free static domain and set it up in .env file and as an OAuth Redirect URL in Slack app settings (DOMAIN/slack/oauth_redirect).

To use local file storage instead of DynamoDB, set `IS_OFFLINE` environment variable in .env (set automatically by serverless-offline).

This command start the local server in watch mode, so you edit a file it will reload the server

`node --watch localServer.js`
