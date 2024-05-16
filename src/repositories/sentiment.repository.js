const { SentimentKey, SentimentInput, SentimentOutput } = require("../models/sentiment.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")
const { randomUUID } = require("node:crypto")

class SentimentRepository {
  constructor() {
    this._tableName = getTableName("AskSentiments")
  }

  /**
   * @param {SentimentKey} key
   * @returns {Promise<SentimentOutput>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  /**
   * @param {SentimentKey} key
   * @returns {Promise<SentimentOutput[]>}
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {SentimentInput} obj
   */
  async put(obj) {
    const id = randomUUID()
    const item = {
      ...obj,
      updatedAt: new Date().toISOString(),
      id,
      createdAt: new Date().toISOString(),
    }
    const sentimentData = await dynamoDB.putItem(this._tableName, item)
    return { id, sentimentData }
  }

  /**
   * @param {SentimentKey} key
   * @param {SentimentOutput} item
   * @returns {Promise<SentimentOutput>}
   */
  async update(key, item) {
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, item)
    return updatedItem.Attributes
  }

  /**
   * @param {SentimentKey} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { sentimentRepository: new SentimentRepository() }
