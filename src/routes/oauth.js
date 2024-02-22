const oauthRouter = express.Router()

oauthRouter.use("/hello", async function(req, res) {
  res.send("Hello! oauth/hello")
})

module.exports = oauthRouter
