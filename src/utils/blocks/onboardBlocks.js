const onboardingBlock = [
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Hi :wave:, I'm Alfred, your AI-butler!\n\nI hope you're having a great day. I'm here to make your daily tasks easier. Here's how you can call on me:",
    },
  },
  {
    type: "header",
    text: {
      type: "plain_text",
      text: "Message Shortcut",
      emoji: true,
    },
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Click on a message, then select the 3 dots menu.\nChoose `Ask Alfred Anything` or `Reply with Alfred`",
    },
  },
  {
    type: "image",
    image_url:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTO__SFikXILxWVprkiHnNo7XSyHVuwnTzBxLTZqa_yebRKi1RHvqNzoBrmjDlZV7gfuQ&usqp=CAU",
    alt_text: "Message Shortcut",
  },
  {
    type: "header",
    text: {
      type: "plain_text",
      text: "Global Shortcut & Search",
      emoji: true,
    },
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Click the `Run shortcut` icon or use the `Search` bar.\nType `Ask Alfred Anything` or `Reply with Alfred`",
    },
  },
  {
    type: "image",
    image_url:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTO__SFikXILxWVprkiHnNo7XSyHVuwnTzBxLTZqa_yebRKi1RHvqNzoBrmjDlZV7gfuQ&usqp=CAU",
    alt_text: "Global Shortcut & Search",
  },
  {
    type: "header",
    text: {
      type: "plain_text",
      text: "Command",
      emoji: true,
    },
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Use the command `/ask_alfred_anything` or `/reply_with_alfred <text>`",
    },
  },
  {
    type: "image",
    image_url:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTO__SFikXILxWVprkiHnNo7XSyHVuwnTzBxLTZqa_yebRKi1RHvqNzoBrmjDlZV7gfuQ&usqp=CAU",
    alt_text: "Command",
  },
  {
    type: "header",
    text: {
      type: "plain_text",
      text: "DM",
      emoji: true,
    },
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "Start a direct message with `Alfred` for a more personal 1:1 conversation",
    },
  },
  {
    type: "image",
    image_url:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTO__SFikXILxWVprkiHnNo7XSyHVuwnTzBxLTZqa_yebRKi1RHvqNzoBrmjDlZV7gfuQ&usqp=CAU",
    alt_text: "Direct Message",
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "I'm here, ready to help you. Let's give it a try and see what happens. I'm excited to finally work together! :tada:",
    },
  },
  {
    type: "section",
    text: {
      type: "mrkdwn",
      text: "PS: If you have any questions :ring_buoy:, feel free to drop me an email at <mailto:support@aifred.bot|support@aifred.bot>. I'll discuss it with my team and get back to you. :hugging_face:",
    },
  },
]

module.exports = { onboardingBlock }
