const { CloudWatchLogsClient, PutLogEventsCommand } = require("@aws-sdk/client-cloudwatch-logs")
const { customLogger } = require("./customLogger.service")

class Cloudwatch {
  constructor() {
    const configuration = {
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        ...(process.env.AWS_SESSION_TOKEN ? { sessionToken: process.env.AWS_SESSION_TOKEN } : {}),
      },
    }
    this.client = new CloudWatchLogsClient(configuration)
  }

  /**
   * @param {string} category
   * @param {object} event
   * @returns {Promise<void>}
   * @example
   * const event = {user: "123y", action:"newUsers"} // add custom props to the JSON

   * // this must already exist. If not exist update the cloudformation code in order to create it
   * const logStreamName = "newUsers" // currently available logStreams: "newUsers", "payments", and "commands"

   * const cw = new Cloudwatch()
   * await cw.sendEvent(logStreamName, event)
   *
   * Example sending event for newUsers:
   * await cw.sendEvent("newUsers", {user: "123y", action:"newUsers", extraFields:"extraFields"})
   *
   * Example sending event for payments:
   * await cw.sendEvent("payments", {user: "123y", action:"payments", extraFields:"extraFields"})
   *
   * Example sending event for commands:
   * await cw.sendEvent("commands", {user: "123y", action:"commands", extraFields:"extraFields"})
   */
  async sendEvent(category, event) {
    try {
      const params = {
        logGroupName: process.env.AWS_CW_LOG_GROUP_EVENT_NAME,
        logStreamName: category,
        logEvents: [
          {
            timestamp: new Date().getTime(),
            message: JSON.stringify(event),
          },
        ],
      }
      const command = new PutLogEventsCommand(params)
      await this.client.send(command)
      console.log("Log event sent successfully.")
    } catch (err) {
      customLogger.error("Error sending log event:", err)
      throw err
    }
  }
}

module.exports = { cloudWatch: new Cloudwatch() }
