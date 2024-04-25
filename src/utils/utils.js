const delay = (time) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(0)
    }, time)
  })
}

/**
 *
 * @param {string} name
 * @param {string}
 */
function getTableName(name) {
  const environment = process.env.ENV_NAME
  return `${name}-${environment}`
}

module.exports = { delay, getTableName }
