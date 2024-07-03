const SentryService = require("./sentry.service")
const Mixpanel = require("./mixpanel.service")
const { ConsoleLogger } = require("@slack/logger")

class CustomLogger {
  constructor(level) {
    console.log("constructor CustomLogger", level)
    this.level = level || ""
    this.consoleLogger = new ConsoleLogger()
  }

  debug(...msgs) {
    if (this.level && this.level !== "debug") return
    this.log(msgs)
    this.consoleLogger.debug(...msgs)
  }

  info(...msgs) {
    console.log("\n\n in info function")
    if (this.level && this.level !== "debug" && this.level !== "info") return
    console.log("\n\n passed the check")

    this.log(msgs)
    this.consoleLogger.info(...msgs)
  }

  warn(...msgs) {
    if (this.level && this.level !== "debug" && this.level === "error") return
    this.logException(msgs)
  }

  error(...msgs) {
    this.logException(msgs)
  }

  setLevel(level) {
    console.log("setLevel CustomLogger", level)

    this.level = level.trim()
  }

  getLevel() {
    return this.level
  }

  setName() {}

  log(msgs) {
    const data = msgs[1]

    if (data && typeof data === "object") {
      const { section, userId } = data
      if (section && userId) this.logEvent(data)
      else this.logMessage(data)
    }
  }

  logEvent(data) {
    const { message, section, userId } = data
    SentryService.captureEventWrapper({ message, section, userId })
    Mixpanel.track(message, { section, userId })
  }

  logMessage(data) {
    const { message } = data
    SentryService.captureMessage(message)
    Mixpanel.track(message)
  }

  logException(msgs) {
    const [message, error, ...args] = msgs
    SentryService.captureException(message, error)
    Mixpanel.track(`${message} - ${error}`)
    this.consoleLogger.error(...msgs)
  }
}

module.exports = { customLogger: new CustomLogger() }
