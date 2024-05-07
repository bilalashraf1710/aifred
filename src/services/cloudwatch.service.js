const { CloudWatchLogsClient, PutLogEventsCommand } = require("@aws-sdk/client-cloudwatch-logs")

class Cloudwatch {
  constructor() {
    this.client = new CloudWatchLogsClient({})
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
      console.error("Error sending log event:", err)
      throw err
    }
  }
}

module.exports = Cloudwatch
