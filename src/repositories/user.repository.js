const { User, UserKey, UserInput } = require("../models/user.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class UserRepository {
  constructor() {
    this._tableName = getTableName("Users")
  }

  /**
   * @param {UserKey} key
   * @return {Promise<User>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  /**
   * @param {UserKey} key
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {User} item
   */
  async put(item) {
    const newItem = { ...item, createdAt: new Date().toISOString() }
    return await dynamoDB.putItem(this._tableName, newItem)
  }

  /**
   * @param {UserKey} key
   * @param {UserInput} item
   * @returns {Promise<User>}
   */
  async update(key, item) {
    const updated = { ...item, updatedAt: new Date().toISOString() }
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, updated)
    return updatedItem.Attributes
  }

  /**
   * @param {UserKey} key
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports.userRepository = new UserRepository()
