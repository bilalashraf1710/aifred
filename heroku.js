require("dotenv").config({ path: ".env" })
// const ngrok = require("@ngrok/ngrok")
const app = require("./app")

;(async () => {
  app.start(process.env.PORT || 3000)

  console.log("⚡️ Bolt app is running!")
})()
// ;(async function () {
//   const listener = await ngrok.forward({
//     proto: "http",
//     addr: process.env.PORT || 3000,
//     domain: process.env.DOMAIN,
//     authtoken: process.env.NGROK_AUTHTOKEN,
//   })

//   console.log(`ngrok running at ${listener.url()}`)
// })()
