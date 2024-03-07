const app = require("./app")

// Handle the Lambda function event
module.exports.handler = async (event, context, callback) => {
  const handler = await app.receiver.start()
  return handler(event, context, callback)
}
