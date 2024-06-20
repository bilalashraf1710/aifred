const { PlanKey, Plan } = require("../models/plan.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")

class PlanRepository {
  constructor() {
    this._tableName = getTableName("Plans")
  }

  /**
   * @param {PlanKey} key
   * @returns {Promise<Plan>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  /**
   * @param {Partial<PlanKey>} key
   * @returns {Promise<Plan[]>}
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {Omit<Plan, 'createdAt'>} item
   */
  async put(item) {
    const plan = { ...item, createdAt: new Date().toISOString() }
    return await dynamoDB.putItem(this._tableName, plan)
  }

  /**
   * @param {PlanKey} key
   * @param {Omit<Plan, 'createdAt'>} item
   * @returns {Promise<Plan>}
   */
  async update(key, item) {
    const updated = { ...item, updatedAt: new Date().toISOString() }
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, updated)
    return updatedItem.Attributes
  }

  /**
   * @param {PlanKey} key
   * @returns {Promise<Plan>}
   */
  async decrementCredits(key) {
    const InputCommand = {
      UpdateExpression: `SET #il = #il - :dec`,
      ConditionExpression: `#il > :limit and #status <> :status`,
      ExpressionAttributeNames: { "#il": "interactionsLeft", "#status": "status" },
      ExpressionAttributeValues: { ":dec": 1, ":limit": 0, ":status": "inactive" },
      ReturnValues: "UPDATED_NEW",
    }

    const updatedItem = await dynamoDB.updateByCommand(this._tableName, key, InputCommand)
    return updatedItem.Attributes
  }

  /**
   * @param {PlanKey} key
   *  @returns {Promise<void>}
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { planRepository: new PlanRepository() }
