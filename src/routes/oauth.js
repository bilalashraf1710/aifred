const { putItem, getItem, deleteItem, query} = require("../utils/dynamo")
const oauthRouter = express.Router()

oauthRouter.use("/hello", async function(req, res) {
  console.log(`Hello from S`)
  users=await query(process.env.DYNAMO_TABLE_NAME, "")
  console.log(users)

  /*user=await getItem(process.env.DYNAMO_TABLE_NAME, {
    "entityType": "USER",
    "id": "u#12345"})
  console.log(user)*/

  await putItem(process.env.DYNAMO_TABLE_NAME, {
    "entityType": "USER",
    "id": "u#12345",
    "orgId": "org-xyz",
    "orgName": "Acme Corporation",
    "userData": {
      "name": "Jane Smith",
      "email": "jane.smith@example.com",
      "signUpDate": "2023-12-27"
    }
  })

  let ipAddress = ""
  if (req.requestContext && req.requestContext.http && req.requestContext.http.sourceIp) {
    ipAddress=req.requestContext.http.sourceIp
  }
  res.send("Hello 2024-03-01, [" + ipAddress + "] :)")
})

module.exports = oauthRouter
