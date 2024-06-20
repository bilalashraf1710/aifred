const { AAAMetaIO, AAAMetaKey } = require("../models/aaa-meta.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class AAAMetaRepository {
  constructor() {
    this._tableName = getTableName("AAAMeta")
  }

  /**
   * @param {AAAMetaKey} key
   * @returns {Promise<AAAMetaIO>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)

    return item?.Item || {}
  }

  /**
   * @param {AAAMetaKey} key
   * @returns {Promise<AAAMetaIO[]>}
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {AAAMetaIO} obj
   */
  async put(obj) {
    const item = {
      ...obj,
      updatedAt: new Date().toISOString(),
      id,
      createdAt: new Date().toISOString(),
    }
    const aaaMetaData = await dynamoDB.putItem(this._tableName, item)
    return { id, aaaMetaData }
  }

  /**
   * @param {AAAMetaKey} key
   * @param {AAAMetaIO} item
   * @returns {Promise<AAAMetaIO>}
   */
  async update(key, item) {
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, item)
    return updatedItem.Attributes
  }

  /**
   * @param {AAAMetaKey} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { aaaMetaRepository: new AAAMetaRepository() }
