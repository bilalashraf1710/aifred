const { DynamoDBClient } = require("@aws-sdk/client-dynamodb")
const {
  DynamoDBDocumentClient,
  GetCommand,
  GetCommandOutput,
  PutCommand,
  PutCommandOutput,
  QueryCommand,
  QueryCommandOutput,
  ScanCommand,
  ScanCommandOutput,
  DeleteCommand,
  DeleteCommandOutput,
  TranslateConfig,
  UpdateCommand,
  UpdateCommandInput,
  UpdateCommandOutput,
} = require("@aws-sdk/lib-dynamodb")

class DynamoDB {
  constructor() {
    this.client = this._initializeClient()
  }

  /**
   * @description Get item from DynamoDB table by primary key
   * @param {string} TableName
   * @param {object} Key
   * @returns {Promise<GetCommandOutput>}
   * @example
   * await getItem("TableName", { entityType: "USER", id: "U06M832AP7G" })
   */
  getItem(TableName = "", Key = {}) {
    return this.client.send(new GetCommand({ TableName, Key }))
  }

  /**
   * @description Query items from DynamoDB table by entity type and id
   * @param {string} TableName
   * @param {object} Key
   * @returns {Promise<QueryCommandOutput>}
   * @example
   * await query("TableName", { entityType: "USER", id: "U06M832AP7G" })
   */
  query(TableName = "", Key = {}, indexName = null) {
    const keys = Object.keys(Key)

    const KeyConditionExpression = keys.map((k) => `${k} = :${k}`).join(" AND ")
    const ExpressionAttributeValues = keys.reduce((acc, k) => {
      acc[`:${k}`] = Key[k]
      return acc
    }, {})

    const params = { TableName, KeyConditionExpression, ExpressionAttributeValues }
    if (indexName) {
      params.IndexName = indexName
    }
    return this.client.send(new QueryCommand(params))
  }

  /**
   * @description Scan DynamoDB table
   * @param {string} TableName
   * @returns {Promise<ScanCommandOutput>}
   * @example
   * await scanTable("TableName")
   */
  scanTable(TableName = "") {
    return this.client.send(new ScanCommand({ TableName }))
  }

  /**
   * @description Put item into DynamoDB table
   * @param {string} TableName
   * @param {Record<string, NativeAttributeValue>} Item
   * @param {boolean} createItem default true
   * @returns {Promise<PutCommandOutput>}
   * @example
   * await putItem("TableName", {
   *    entityType: "USER",
   *    id: "U06M832AP7G",
   *    userToken: { token: "****", scopes: ["chat:write"] }
   * })
   */
  putItem(TableName = "", Item = {}, create = true) {
    const ConditionExpression = create ? `attribute_not_exists(Id)` : undefined

    return this.client.send(new PutCommand({ TableName, Item, ConditionExpression }))
  }

  /**
   * @description Update item in DynamoDB table
   * @param {string} TableName
   * @param {object} Key
   * @param {Record<string, NativeAttributeValue>} Item
   * @returns {Promise<UpdateCommandOutput>}
   * @example
   * await updateItem(
   *   "TableName",
   *   { entityType: "USER", id: "U06M832AP7G" },
   *   { userToken: { token: "****", scopes: ["chat:write", "im:history"] } }
   * })
   */
  updateItem(TableName = "", Key = {}, Item = {}) {
    const itemKeys = Object.keys(Item)

    const ExpressionAttributeNames = itemKeys.reduce((acc, k) => {
      acc[`#${k}`] = k
      return acc
    }, {})

    const ExpressionAttributeValues = itemKeys.reduce((acc, k) => {
      acc[`:${k}`] = Item[k]
      return acc
    }, {})

    const UpdateExpression = `SET ${itemKeys.map((k) => `#${k} = :${k}`).join(", ")}`
    const ReturnValues = "ALL_NEW"

    const params = { TableName, Key, UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues, ReturnValues }
    return this.client.send(new UpdateCommand(params))
  }
  /**
   * @description Update item in DynamoDB table
   * @param {string} TableName
   * @param {object} Key
   * @param {UpdateCommandInput} InputCommand
   * @returns {Promise<UpdateCommandOutput>}
   * @example
   * await updateItem(
   *   "TableName",
   *   { entityType: "USER", id: "U06M832AP7G" },
   *   {
   *     ExpressionAttributesName = { "#orgId": 'orgId' },
   *     ExpressionAttributesValue = { ":value": 'ORG' },
   *     UpdateExpression = "SET #orgId = :value"
   *   }
   * })
   */
  updateByCommand(TableName = "", Key = {}, InputCommand = {}) {
    const params = { TableName, Key, ...InputCommand }
    return this.client.send(new UpdateCommand(params))
  }

  /**
   * @description Delete item from DynamoDB table by primary key
   * @param {string} TableName
   * @param {object} Key
   * @returns {Promise<DeleteCommandOutput>}
   * @example
   * await deleteItem("TableName", { entityType: "USER", id: "U06M832AP7G" })
   */
  deleteItem(TableName = "", Key = {}) {
    return this.client.send(new DeleteCommand({ TableName, Key }))
  }

  _initializeClient() {
    const isOffline = process.env.IS_OFFLINE === "true"

    const configuration = isOffline
      ? {
          region: "us-east-1",
          endpoint: "http://localhost:8000",
          credentials: { accessKeyId: "doesntMatter", secretAccessKey: "doesntMatter" },
        }
      : {
          region: process.env.AWS_REGION,
          credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
            ...(process.env.AWS_SESSION_TOKEN ? { sessionToken: process.env.AWS_SESSION_TOKEN } : {}),
          },
        }

    const client = new DynamoDBClient(configuration)

    /**
     * @type {TranslateConfig}
     */
    const translateConfig = {
      marshallOptions: { convertEmptyValues: false, removeUndefinedValues: true, convertClassInstanceToMap: false },
      unmarshallOptions: { wrapNumbers: false },
    }
    return DynamoDBDocumentClient.from(client, translateConfig)
  }
}

module.exports = { dynamoDB: new DynamoDB() }
