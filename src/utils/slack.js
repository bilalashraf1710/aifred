/**
 * @typedef {string} SlackTimestamp
 * @pattern /\d+\.\d{6}/
 */

const slackTimestampRegExp = /\d+\.\d{6}/

// /**
//  * @description Offset Slack timestamp by given amount (in seconds).
//  * @param {SlackTimestamp} ts
//  * @param {Number} offset in seconds
//  * @returns {SlackTimestamp}
//  * @throws {TypeError} if `ts` is not a valid Slack timestamp
//  */
// const offsetSlackTimestamp = (ts, offset) => {
//   if (!slackTimestampRegExp.test(ts || "")) {
//     throw TypeError(`${ts} is not a valid Slack Timestamp`)
//   }
//   return (Number(ts) + offset).toFixed(6).toString()
// }

/**
 * @description Offset Slack timestamp by given amount (in seconds).
 * @param {SlackTimestamp} ts
 * @param {Number} offset in seconds
 * @returns {SlackTimestamp}
 * @throws {TypeError} if `ts` is not a valid Slack timestamp
 */
const reverseOffsetSlackTimestamp = (ts, offset) => {
  if (!slackTimestampRegExp.test(ts || "")) {
    throw TypeError(`${ts} is not a valid Slack Timestamp`)
  }
  return (Number(ts) - offset).toFixed(6).toString()
}

/**
 * @description Get the current timestamp in Slack format.
 * @returns {SlackTimestamp}
 */
const getCurrentSlackTimestamp = () => {
  return (Date.now() / 1000.0).toFixed(6).toString()
}

/**
 * @type {SlackTimestamp}
 */
let SlackTimestamp

const slackUserIdRegex = /<@([A-Z0-9]+)>/

const getText = (elements) => {
  if (!elements) return ""
  return elements.reduce((totalText, element) => {
    if (element.text) return totalText + element.text

    if (element.elements) return totalText + getText(element.elements)

    return totalText
  }, "")
}

const getTextFromBlocks = (blocks) => {
  if (!blocks) return ""
  return blocks?.reduce((text, b) => text + (b?.text?.text || getText(b?.elements)), "")
}

const getExternalId = (id) => {
  const milli = new Date().getTime()
  return id + milli
}

module.exports = {
  SlackTimestamp,
  slackUserIdRegex,
  //   offsetSlackTimestamp,
  getCurrentSlackTimestamp,
  reverseOffsetSlackTimestamp,
  getExternalId,
  getTextFromBlocks,
  getText,
}
