const { InstallationInput } = require("../models/input/installationInput.model")
const { InstallationKey } = require("../models/installation.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class InstallationRepository {
  constructor() {
    this._tableName = getTableName("AppData")
  }

  /**
   * @param {InstallationKey} key
   */
  get(key) {
    return dynamoDB.getItem(this._tableName, key)
  }

  /**
   * @param {InstallationKey} key
   */
  query(key) {
    return dynamoDB.query(this._tableName, key)
  }

  /**
   * @param {InstallationInput} item
   */
  put(item) {
    return dynamoDB.putItem(this._tableName, item)
  }

  /**
   * @param {InstallationKey} key
   * @param {InstallationInput} item
   */
  update(key, item) {
    return dynamoDB.updateItem(this._tableName, key, item)
  }

  /**
   * @param {InstallationKey} key
   */
  delete(key) {
    return dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { installationRepository: new InstallationRepository() }
