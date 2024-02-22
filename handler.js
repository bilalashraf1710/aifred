const serverless = require("serverless-http")
const app = require("./app")

module.exports.handler = serverless(app, {
  request: (req, event, context) => {
    console.log(JSON.stringify(event))
    console.log(JSON.stringify(context))
  },
})
