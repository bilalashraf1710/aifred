const { User, UserKey } = require("../models/user.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class UserRepository {
  constructor() {
    this._tableName = getTableName("Users")
  }

  /**
   * @param {UserKey} key
   */
  get(key) {
    return dynamoDB.getItem(this._tableName, key)
  }

  /**
   * @param {UserKey} key
   */
  query(key) {
    return dynamoDB.query(this._tableName, key)
  }

  /**
   * @param {User} item
   */
  put(item) {
    const newItem = { ...item, createdAt: new Date().toISOString() }
    return dynamoDB.putItem(this._tableName, newItem)
  }

  /**
   * @param {UserKey} key
   * @param {User} item
   */
  update(key, item) {
    const updated = { ...item, updatedAt: new Date().toISOString() }
    return dynamoDB.updateItem(this._tableName, key, updated)
  }

  /**
   * @param {UserKey} key
   */
  delete(key) {
    return dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports.userRepository = new UserRepository()
