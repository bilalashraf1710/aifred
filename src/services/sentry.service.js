const Sentry = require("@sentry/node")

class SentryService {
  static init(dsn, options = {}) {
    Sentry.init({
      dsn: dsn,
      tracesSampleRate: options.tracesSampleRate || 1.0,
      environment: process.env.ENV_NAME || "dev",
      release: options.release || "1.0.0",
      ...options,
    })
    console.log("Sentry initialized.")
  }

  static captureMessage(message, level = "info") {
    Sentry.captureMessage(message, level)
    console.log(`Message captured: ${message}`)
  }

  static captureException(message, error) {
    Sentry.captureException(`${message} ${error}`)
    console.log(error?.message ? `Exception captured: ${error.message}` : "\n[ERROR]")
  }

  static captureEventWrapper({ message, level = "info", additionalMessage = "", section, userId }) {
    const event = {
      message,
      level,
      tags: { section },
      user: { id: userId },
    }
    if (additionalMessage) event.extra = { customInfo: additionalMessage }
    this.captureEvent(event)
  }

  static captureEvent(event) {
    Sentry.captureEvent(event)
    console.log(`Event captured: ${event.message}`)
  }

  static requestHandler() {
    return Sentry.Handlers.requestHandler()
  }

  static errorHandler(app) {
    return Sentry.setupExpressErrorHandler(app)
  }
}

module.exports = SentryService
