const { DynamoDBClient, GetItemCommand } = require("@aws-sdk/client-dynamodb")
const {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
  ScanCommand,
  DeleteCommand,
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

// await putItem("TableName", {
//   id: "djsds",
//   name: "pippo",
// })

async function putItem(TableName = "", Item = {}) {
  const params = {
    TableName,
    Item,
  }
  return docClient.send(new PutCommand(params))
}

// await query("TableName", {
//   name: "id",
//   value: "shsjjs",
// })
async function query(TableName = "", Key = {}) {
  const params = {
    TableName,
    KeyConditionExpression: `${Key.name} = :partitionKey`,
    ExpressionAttributeValues: {
      ":partitionKey": Key.value,
    },
  }
  return docClient.send(new QueryCommand(params))
}
async function query(TableName="", Key={}) {
  const command = new QueryCommand({
    TableName: TableName,
    KeyConditionExpression:
      "entityType = :entityType AND id = :id",
    ExpressionAttributeValues: {
      ":entityType": "USER",
      ":id": "u#12345",
    },
    //ConsistentRead: true,
  });

  return docClient.send(command);
}

// await getItem("tableName", {
//   Id: "44c63b85-b72c-427b-93b7-87c1f970dee2",
// })
async function getItem(TableName = "", Key = {}) {
  const params = {
    TableName,
    Key,
  }
  return docClient.send(new GetItemCommand(params))
}

// await scanTable("tableName")
async function scanTable(TableName = "") {
  const params = {
    TableName,
  }
  return await client.send(new ScanCommand(params))
}

// await deleteItem("tableName", {
//   Id: "44c63b85-b72c-427b-93b7-87c1f970dee2",
// })
async function deleteItem(TableName = "", Key = {}) {
  const params = {
    TableName,
    Key,
  }
  return await client.send(new DeleteCommand(params))
}

module.exports = { putItem, getItem, scanTable, deleteItem, query}
