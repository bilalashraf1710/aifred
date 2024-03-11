const {
  CloudWatchLogsClient, PutLogEventsCommand,
} = require("@aws-sdk/client-cloudwatch-logs")

class Cloudwatch {
  constructor() {
    this.client = new CloudWatchLogsClient({})
  }

  /**
   *
   * @param category String
   * @param event Object
   * @returns {Promise<void>}
   */
  async sendEvent(category, event) {
    try {
      const params = {
        logGroupName: process.env.AWS_CW_LOG_GROUP_EVENT_NAME,
        logStreamName: category,
        logEvents: [
          {
            timestamp: (new Date()).getTime(),
            message: JSON.stringify(event),
          },
        ],
      }
      const command = new PutLogEventsCommand(params)
      const data = await this.client.send(command)
      console.log("Log event sent successfully.")
    } catch (err) {
      console.error("Error sending log event:", err)
      throw err
    }
  }
}

module.exports = Cloudwatch


/*
# Example to send an event

// you can add custom props to the JSON
const event = {user: "123y", action:"newUsers"}

// this must already exist. If not exist update the cloudformation code in order to create it
// the logStream available right now are: newUsers, payments, commands
const logStreamName = "newUsers"

// create the object
const cw = new Cloudwatch()

// send the event
await cw.sendEvent(logStreamName, event)

 */
