const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class TeamRepository {
  constructor() {
    this._tableName = getTableName("Teams")
  }

  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  async query(key, indexName = null) {
    const item = await dynamoDB.query(this._tableName, key, indexName)
    return item.Items ?? []
  }

  async put(item) {
    const newItem = { ...item, createdAt: new Date().toISOString() }
    return await dynamoDB.putItem(this._tableName, newItem)
  }

  async update(key, item) {
    const updated = { ...item, updatedAt: new Date().toISOString() }
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, updated)
    return updatedItem.Attributes
  }

  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports.teamRepository = new TeamRepository()
