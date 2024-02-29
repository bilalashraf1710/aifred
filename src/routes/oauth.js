const oauthRouter = express.Router()

oauthRouter.use("/hello", async function(req, res) {
  res.send("Hello, " + req.requestContext.http.sourceIp)
})

module.exports = oauthRouter
