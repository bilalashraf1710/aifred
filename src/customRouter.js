const express = require("express")
const { stripeWebhookHandler } = require("./webhooks/stripe.webhook")

const router = express.Router()
const app = express()

app.get("/health-check", (_req, res) => res.status(200).send("Health check information!"))
app.post("/webhook", express.raw({ type: "*/*" }), stripeWebhookHandler)

module.exports = { expressRouter: router, expressApp: app }
