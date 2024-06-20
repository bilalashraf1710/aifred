const { Action, ActionKey, ActionInput } = require("../models/action.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")
const { randomUUID } = require("crypto")

class ActionRepository {
  constructor() {
    this._tableName = getTableName("Actions")
  }

  /**
   * @param {ActionKey} key
   * @returns {Promise<Action>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  /**
   * @param {ActionKey} key
   * @returns {Promise<Action[]>}
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {ActionInput} item
   */
  async put(item) {
    const action = { ...item, id: randomUUID(), createdAt: new Date().toISOString() }
    return await dynamoDB.putItem(this._tableName, action)
  }

  /**
   * @param {ActionKey} key
   * @param {ActionInput} item
   * @returns {Promise<Action>}
   */
  async update(key, item) {
    const updated = { ...item, updatedAt: new Date().toISOString() }
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, updated)
    return updatedItem.Attributes
  }

  /**
   * @param {ActionKey} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { actionRepository: new ActionRepository() }
