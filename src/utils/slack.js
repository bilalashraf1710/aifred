/**
 * @typedef {string} SlackTimestamp
 * @pattern /\d+\.\d{6}/
 */

const slackTimestampRegExp = /\d+\.\d{6}/

/**
 *
 * @param {SlackTimestamp} ts
 * @param {Number} offset in seconds
 * @returns {SlackTimestamp}
 * @throws {TypeError} if `ts` is not a valid Slack timestamp
 */
const offsetSlackTimestamp = (ts, offset) => {
  if (!slackTimestampRegExp.test(ts || "")) {
    throw TypeError(`${ts} is not a valid Slack Timestamp`)
  }
  return (Number(ts) + offset).toFixed(6).toString()
}

/**
 * @type {SlackTimestamp}
 */
let SlackTimestamp

module.exports = { SlackTimestamp, offsetSlackTimestamp }
