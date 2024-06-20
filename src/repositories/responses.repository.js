const { ResponsesKey, ResponsesOutput, ResponsesInput } = require("../models/responses.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class ResponsesRepository {
  constructor() {
    this._tableName = getTableName("Responses")
  }

  /**
   * @param {ResponsesKey} key
   * @returns {Promise<ResponsesOutput>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  /**
   * @param {ResponsesKey} key
   * @returns {Promise<ResponsesOutput[]>}
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {ResponsesInput} obj
   */
  async put(obj) {
    const responseData = await dynamoDB.putItem(this._tableName, obj)
    return responseData
  }

  /**
   * @param {ResponsesKey} key
   * @param {ResponsesOutput} item
   * @returns {Promise<ResponsesOutput>}
   */
  async update(key, item) {
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, item)
    return updatedItem.Attributes
  }

  /**
   * @param {ResponsesKey} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { responsesRepository: new ResponsesRepository() }
