const serverless = require("serverless-http")
const app = require("./app")

// Handle the Lambda function event
const handler = serverless(app.receiver.app, {
  request: (req, event, context) => {
    console.log(JSON.stringify(event))
    console.log(JSON.stringify(context))
  },
})

module.exports.handler = async (event, context) => {
  return await handler(event, context)
}
