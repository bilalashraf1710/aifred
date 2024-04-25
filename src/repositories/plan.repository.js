const { PlanKey, Plan } = require("../models/plan.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class PlanRepository {
  constructor() {
    this._tableName = getTableName("Plans")
  }

  /**
   * @param {PlanKey} key
   */
  get(key) {
    return dynamoDB.getItem(this._tableName, key)
  }

  /**
   * @param {Partial<PlanKey>} key
   */
  query(key) {
    return dynamoDB.query(this._tableName, key)
  }

  /**
   * @param {Omit<Plan, 'createdAt'>} item
   */
  put(item) {
    const plan = { ...item, createdAt: new Date().toISOString() }
    return dynamoDB.putItem(this._tableName, plan)
  }

  /**
   * @param {PlanKey} key
   * @param {Omit<Plan, 'createdAt'>} item
   */
  update(key, item) {
    const updated = { ...item, updatedAt: new Date().toISOString() }
    return dynamoDB.updateItem(this._tableName, key, updated)
  }

  /**
   * @param {PlanKey} key
   */
  delete(key) {
    return dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { planRepository: new PlanRepository() }
