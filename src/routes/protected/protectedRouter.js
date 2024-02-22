const protectedRouter = express.Router()
const { SQSClient, SendMessageCommand } = require("@aws-sdk/client-sqs")
const { hasValidAccessKey } = require("../../middleware/auhtorizer")

// Set up the SQS client
const client = new SQSClient()

// this is a middleware for the protectedRouter
protectedRouter.use(async function(req, res, next) {
  if (hasValidAccessKey(req)) {
    next()

  } else {
    res.status(401).send("Unauthorized.")
  }
})
protectedRouter.get("/hello", async function(req, res) {
  console.log("Hello route")
  console.log("req.query.message", req.query.message)

  const params = {
    QueueUrl: process.env.OFFERS_QUEUE_URL,
    MessageBody: req.query.message,
  }
  try {
    const data = await client.send(new SendMessageCommand(params))
    console.log("Message sent! Message ID:", data.MessageId)
    res.send(`Message sent! Message ID: ${data.MessageId}`)

  } catch (e) {
    console.log(e)
    res.status(500).send("Error. Check the logs.")

  }
})

module.exports = protectedRouter