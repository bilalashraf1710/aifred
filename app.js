global.express = require("express")

const bodyParser = require("body-parser")
const protectedRouter = require("./src/routes/protected/protectedRouter")
const oauthRouter = require("./src/routes/oauth")

const app = express()


app.use(bodyParser.json())
app.use(bodyParser.urlencoded({ extended: true }))

app.use(async function(req, res, next) {
  res.header("Access-Control-Allow-Origin", "*")
  res.header("Access-Control-Allow-Headers", "*")

    next()
})

// Use the imported router
app.use("/protected", protectedRouter)
app.use("/oauth", oauthRouter)


// Export the app object. When executing the application local this does nothing. However,
// to port it to AWS Lambda we will create a wrapper around that will load the app from
// this file
module.exports = app
