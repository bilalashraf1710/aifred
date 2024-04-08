require("dotenv").config({ path: ".env" })

const ngrok = require("@ngrok/ngrok")
const { spawn } = require("child_process")
const app = require("./app")

;(async () => {
  // const command = /^win/.test(process.platform) ? "npx.cmd" : "npx"
  // const serverless_offline_process = spawn(command, ["serverless", "offline"])
  // serverless_offline_process.stdout.pipe(process.stdout)
  app.start(process.env.PORT || 3000)
  console.log("⚡️ Bolt app is running!")
})()
;(async function () {
  const listener = await ngrok.forward({
    proto: "http",
    addr: process.env.PORT || 3000,
    domain: process.env.DOMAIN,
    authtoken: process.env.NGROK_AUTHTOKEN,
  })

  console.log(`ngrok running at ${listener.url()}`)
})()
// ;(async function () {
//   const queue_process = spawn("java", ["-Dconfig.file=elasticmq.conf", "-jar", "elasticmq-server-1.4.2.jar"])
//   queue_process.stdout.pipe(process.stdout)

//   console.log("ElasticMQ running on http://localhost:9325")
// })()
;(async function () {
  // const command = /^win/.test(process.platform) ? "npx.cmd" : "npx"
  // const serverless_offline_process = spawn(command, ["sls", "dynamodb", "start", "--migrate"])
  // serverless_offline_process.stdout.pipe(process.stdout)

  const queue_process = spawn("java", [
    "-Djava.library.path=./.dynamodb/DynamoDBLocal_lib",
    "-jar",
    "./.dynamodb/DynamoDBLocal.jar",
    "-sharedDb",
    "-disableTelemetry",
  ])
  queue_process.stdout.pipe(process.stdout)

  console.log("DynamoDB running on http://localhost:8000")
})()
