const Mixpanel = require("mixpanel")

class MixpanelService {
  constructor() {
    if (!MixpanelService.instance) {
      this.mixpanel = Mixpanel.init(process.env.MIXPANEL_PROJECT_TOKEN)
      MixpanelService.instance = this
    }
    return MixpanelService.instance
  }

  track(event, properties = {}) {
    this.mixpanel.track(event, properties)
  }
}

const instance = new MixpanelService()
Object.freeze(instance)

module.exports = instance
