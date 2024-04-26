const { Instruction, InstructionInput, InstructionKey } = require("../models/instruction.model")
const { dynamoDB } = require("../services/dynamo.service")
const { getTableName } = require("../utils/utils")
const { randomUUID } = require("crypto")

class InstructionRepository {
  constructor() {
    this._tableName = getTableName("Instructions")
  }

  /**
   * @param {InstructionKey} key
   * @returns {Promise<Instruction>}
   */
  async get(key) {
    const item = await dynamoDB.getItem(this._tableName, key)
    return item.Item
  }

  /**
   * @param {InstructionKey} key
   * @returns {Promise<Instruction[]>}
   */
  async query(key) {
    const item = await dynamoDB.query(this._tableName, key)
    return item.Items ?? []
  }

  /**
   * @param {InstructionInput} item
   */
  async put(item) {
    const instruction = { ...item, id: randomUUID(), createdAt: new Date().toISOString() }
    return await dynamoDB.putItem(this._tableName, instruction)
  }

  /**
   * @param {InstructionKey} key
   * @param {Partial<InstructionInput>} item
   * @returns {Promise<Instruction>}
   */
  async update(key, item) {
    const updated = { ...item, updatedAt: new Date().toISOString() }
    const updatedItem = await dynamoDB.updateItem(this._tableName, key, updated)
    return updatedItem.Attributes
  }

  /**
   * @param {InstructionKey} key
   * @returns {Promise<void>}
   */
  async delete(key) {
    await dynamoDB.deleteItem(this._tableName, key)
  }
}

module.exports = { instructionRepository: new InstructionRepository() }
