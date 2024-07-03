const SentryService = require("./sentry.service")
const Mixpanel = require("./mixpanel.service")
const { ConsoleLogger } = require("@slack/logger")
const { LogLevel } = require("@slack/bolt")

class CustomLogger {
  constructor(level) {
    this.level = level || ""
    this.consoleLogger = new ConsoleLogger()
  }

  debug(...msgs) {
    if (this.level && this.level !== LogLevel.DEBUG) return
    this.log(msgs)
    this.consoleLogger.debug(...msgs)
  }

  info(...msgs) {
    if (this.level && this.level !== LogLevel.DEBUG && this.level !== LogLevel.INFO) return
    this.log(msgs)
    this.consoleLogger.info(...msgs)
  }

  warn(...msgs) {
    if (this.level && this.level !== LogLevel.DEBUG && this.level === LogLevel.ERROR) return
    this.logException(msgs)
  }

  error(...msgs) {
    this.logException(msgs)
  }

  setLevel(level) {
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
    //     Mixpanel.track(message)
  }

  logException(msgs) {
    const [message, error, ...args] = msgs
    SentryService.captureException(message, error)
    Mixpanel.track(`${message} - ${error}`)
    this.consoleLogger.error(...msgs)
  }
}

module.exports = { customLogger: new CustomLogger() }
