const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class ActionRepository {
  constructor() {
    this._tableName = getTableName("Actions")
  }

  /**
   * @param {object} key
   */
  get(key) {
    return dynamoDB.getItem(this._tableName, key)
  }

  /**
   * @param {object} key
   */
  query(key) {
    return dynamoDB.query(this._tableName, key)
  }

  /**
   * @param {object} item
   */
  put(item) {
    return dynamoDB.putItem(this._tableName, item)
  }

  /**
   * @param {object} key
   * @param {object} item
   */
  update(key, item) {
    return dynamoDB.updateItem(this._tableName, key, item)
  }

  /**
   * @param {object} key
   */
  delete(key) {
    return dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { actionRepository: new ActionRepository() }
