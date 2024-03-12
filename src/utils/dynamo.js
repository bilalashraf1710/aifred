const { DynamoDBClient, GetItemCommand, GetItemCommandOutput } = require("@aws-sdk/client-dynamodb")
const {
  DynamoDBDocumentClient,
  PutCommand,
  PutCommandOutput,
  QueryCommand,
  QueryCommandOutput,
  ScanCommand,
  ScanCommandOutput,
  DeleteCommand,
  DeleteCommandOutput,
} = require("@aws-sdk/lib-dynamodb")

const client = new DynamoDBClient({})
// Configure marshalling for the document client
const marshallOptions = {
  convertEmptyValues: false, // Do not convert empty strings, sets, and maps to null
  removeUndefinedValues: true, // Remove attributes with undefined values
  convertClassInstanceToMap: false, // Do not convert objects with custom prototype to plain maps
}
const unmarshallOptions = {
  wrapNumbers: false, // Do not wrap numbers in strings
}
const translateConfig = { marshallOptions, unmarshallOptions }
const docClient = DynamoDBDocumentClient.from(client, translateConfig)

/**
 * @description Put item into DynamoDB table
 * @param {string} TableName
 * @param {Record<string, NativeAttributeValue>} Item
 * @returns {Promise<PutCommandOutput>}
 * @example
 * await putItem("TableName", {
 *    entityType: "USER",
 *    id: "U06M832AP7G",
 *    userToken: {
 *      token: "****",
 *      scopes: ["chat:write"]
 *    }
 * })
 */
async function putItem(TableName = "", Item = {}) {
  const params = {
    TableName,
    Item,
  }
  return await docClient.send(new PutCommand(params))
}

/**
 * @description Query items from DynamoDB table by entity type and id
 * @param {string} TableName
 * @param {object} Key
 * @param {string} Key.entityType
 * @param {string} Key.id
 * @returns {Promise<QueryCommandOutput>}
 * @example
 * await query("TableName", {
 *    entityType: "USER",
 *    id: "U06M832AP7G"
 * })
 */
async function query(TableName = "", Key = {}) {
  const command = new QueryCommand({
    TableName: TableName,
    KeyConditionExpression: "entityType = :entityType AND id = :id",
    ExpressionAttributeValues: {
      ":entityType": Key.entityType,
      ":id": Key.id,
    },
    //ConsistentRead: true,
  })

  return await docClient.send(command)
}

/**
 * @description Get item from DynamoDB table by primary key
 * @param {string} TableName
 * @param {object} Key
 * @param {string} Key.entityType
 * @param {string} Key.id
 * @returns {Promise<GetItemCommandOutput>}
 * @example
 * await getItem("TableName", {
 *    entityType: "USER",
 *    id: "U06M832AP7G"
 * })
 */
async function getItem(TableName = "", Key = {}) {
  const params = {
    TableName,
    Key,
  }
  return await docClient.send(new GetItemCommand(params))
}

/**
 * @description Scan DynamoDB table
 * @param {string} TableName
 * @returns {Promise<ScanCommandOutput>}
 * @example
 * await scanTable("TableName")
 */
async function scanTable(TableName = "") {
  const params = {
    TableName,
  }
  return await client.send(new ScanCommand(params))
}

/**
 * @description Delete item from DynamoDB table by primary key
 * @param {string} TableName
 * @param {object} Key
 * @param {string} Key.entityType
 * @param {string} Key.id
 * @returns {Promise<DeleteCommandOutput>}
 * @example
 * await deleteItem("TableName", {
 *    entityType: "USER",
 *    id: "U06M832AP7G"
 * })
 */
async function deleteItem(TableName = "", Key = {}) {
  const params = {
    TableName,
    Key,
  }
  return await client.send(new DeleteCommand(params))
}

module.exports = { putItem, getItem, scanTable, deleteItem, query }
