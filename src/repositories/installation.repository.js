const { InstallationInput, InstallationKey } = require("../models/installation.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class InstallationRepository {
  constructor() {
    this._tableName = getTableName("AppData")
  }

  /**
   * @param {InstallationKey} key
   * @returns {Promise<InstallationInput>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  /**
   * @param {InstallationKey} key
   * @returns {Promise<InstallationInput[]>}
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {InstallationInput} item
   */
  async put(item) {
    return await dynamoDB.putItem(this._tableName, item)
  }

  /**
   * @param {InstallationKey} key
   * @param {InstallationInput} item
   * @returns {Promise<InstallationInput>}
   */
  async update(key, item) {
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, item)
    return updatedItem.Attributes
  }

  /**
   * @param {InstallationKey} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { installationRepository: new InstallationRepository() }
