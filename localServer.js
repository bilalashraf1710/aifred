require("dotenv").config({ path: ".env" })

const app = require("./app")
const ngrok = require("@ngrok/ngrok")

;(async () => {
  // Start your app
  await app.start(process.env.PORT || 3000)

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
