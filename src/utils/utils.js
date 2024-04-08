const delay = (time) => {
  return new Promise((resolve, rej) => {
    setTimeout(() => {
      resolve(0)
    }, time)
  })
}

module.exports = { delay }
