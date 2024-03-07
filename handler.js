const serverless = require("serverless-http")
const app = require("./app")

// Handle the Lambda function event
module.exports.handler = serverless(app.receiver.app)
