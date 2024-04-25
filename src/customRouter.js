const express = require("express")
const { stripeWebhookHandler } = require("./webhooks/stripe.webhook")

const router = express.Router()

router.get("/health-check", (_req, res) => {
  res.status(200).send("Health check information displayed here!")
})

router.post("/webhook", express.raw({ type: "application/json" }), stripeWebhookHandler)

module.exports = { expressRouter: router }
