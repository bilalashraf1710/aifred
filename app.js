const { App, ExpressReceiver, LogLevel } = require("@slack/bolt")
const { DynamoDBInstallationStore } = require("./src/middleware/installationStore")

const { FileInstallationStore } = require("@slack/oauth")

const receiver = new ExpressReceiver({
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  clientId: process.env.SLACK_CLIENT_ID,
  clientSecret: process.env.SLACK_CLIENT_SECRET,
  stateSecret: "aifred-random-secret", // TODO: automatically generate and store on DynamoDB
  scopes: ["channels:history", "chat:write", "commands"],
  installerOptions: {
    userScopes: ["chat:write"],
  },
  installationStore: process.env.ENV_NAME === "dev-local" ? new FileInstallationStore() : new DynamoDBInstallationStore(),
})

const app = new App({
  receiver,
  logLevel: LogLevel.DEBUG,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  processBeforeResponse: true, // Required to avoid latency issues with AWS Lambda
})

// TODO: Event/Action/Message listeners go here, using middleware

// Export the app object. When executing the application local this does nothing. However,
// to port it to AWS Lambda we will create a wrapper around that will load the app from
// this file
module.exports = app
