const SentryService = require("./services/sentry.service")
SentryService.init("https://70011954355c8f0cb9198bbd1aefefbf@o4507341714751488.ingest.us.sentry.io/4507384394809344", {
  tracesSampleRate: 1.0,
  release: "1.0.0",
})

const { stripeWebhookHandler } = require("./webhooks/stripe.webhook")
const express = require("express")
const router = express.Router()
const app = express()

// app.use(SentryService.requestHandler())

app.get("/health-check", (_req, res) => res.status(200).send("Health check information!"))
app.post("/webhook", express.raw({ type: "*/*" }), stripeWebhookHandler)

SentryService.errorHandler(app)

module.exports = { expressRouter: router, expressApp: app }

// const event = {
//     message: 'Custom Event Message',
//     level: 'error',
//     extra: {
//       customInfo: 'Some additional information',
//     },
//     tags: {
//       section: 'custom-event',
//     },
//     user: {
//       id: '1234',
//       email: 'user@example.com',
//     },
//   };
//   SentryService.captureEvent(event);
