const { OpenAI, OpenAIInput } = require("@langchain/openai")
const { ChatOllama, ChatOllamaInput } = require("@langchain/community/chat_models/ollama")
const { ChatGoogleGenerativeAI, GoogleGenerativeAIChatInput } = require("@langchain/google-genai")
const { HarmBlockThreshold, HarmCategory } = require("@google/generative-ai")

// TODO: check why there is such a big time discrepancy between local LLMs and OpenAI

/**
 * @description "Enum" containing supported LangChain model configurations.
 */
const ModelConfigs = Object.freeze({
  /**
   * ------------------------------------------------------------
   * OpenAI - ChatGPT 3.5
   * ~ doesn't need any additional resources on AWS, but there is
   *   a cost per token ($0.0002 - $0.0003 for typical 200-400
   *   token prompts)
   * ? pretty fast compared to tests of local LLMs - prompts take
   *   ~1-2 seconds
   *   ? Time to first token: N/A
   *   ? Prompt tokens: ~200 for simple prompts,
   *     ~400 for longer responses
   * + good quality of responses:
   *   + TLDR - looks good
   *   ~ Elaborate - it elaborates mainly on the target message,
   *     not including much information from additional context
   *   ~ Explain to grandma - looks ok, a bit dry in style
   *   + Translate to ... - tested with Polish, looks good
   *   ~ Summarize - it summarizes target message, not including
   *     much information from additional context
   *   + Action item - looks good
   * ------------------------------------------------------------
   * @param {OpenAIInput} config
   */
  "gpt-3.5-turbo": (config = {}) => {
    return new OpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 0.4,
      ...config,
      modelName: "gpt-3.5-turbo",
    })
  },
  /**
   * ------------------------------------------------------------
   * OpenAI - ChatGPT 4o
   * ~ doesn't need any additional resources on AWS, but there is
   *   a cost per token (??? - ??? for typical 200-400 token prompts)
   * ? pretty fast compared to tests of local LLMs - prompts take ~1-2 seconds
   * ? Time to first token: N/A
   * ? Prompt tokens:
   *     ~200 for simple prompts,
   *     ~400 for longer responses
   * + good quality of responses
   * ------------------------------------------------------------
   * @param {OpenAIInput} config
   */
  "gpt-4o": (config = {}) => {
    return new OpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 0.4,
      ...config,
      modelName: "gpt-4o",
    })
  },
  "gpt-4o-mini-2024-07-18": (config = {}) => {
    return new OpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 0.4,
      ...config,
      modelName: "gpt-4o-mini-2024-07-18",
    })
  },
  /**
   *
   * ------------------------------------------------------------
   * OpenAI - ChatGPT 4
   * ~ doesn't need any additional resources on AWS, but there is
   *   a cost per token ($0.009 - $0.018 for typical 200-400
   *   token prompts)
   * ? still fast compared to tests of local LLMs, but not as fast
   *   as gpt-3.5-turbo - prompts take ~2.5-5s
   *   ? Time to first token: N/A
   *   ? Prompt tokens: ~200 for simple prompts,
   *     ~400 for longer responses
   * + very good quality of responses:
   *   + TLDR - looks good
   *   + Elaborate - looks good
   *   + Explain to grandma - looks good
   *   + Translate to ... - tested with Polish, looks good
   *   + Summarize - looks good
   *   + Action item - looks good
   * ------------------------------------------------------------
   * @param {OpenAIInput} config
   */
  "gpt-4": (config = {}) => {
    return new OpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 0.2,
      ...config,
      modelName: "gpt-4",
    })
  },
  /**
   * ------------------------------------------------------------
   * Ollama - Llama2
   * - llama2-7b-chat needs 8GB of RAM - to run it on AWS,
   *   we'd need to assign at least this much to the handler
   * - slow on my PC, even simple prompts take around 10-20s
   *   and longer responses it takes around a 30-40s:
   *   - Time to first token: ~2s
   *   ? Prompt tokens: ~200 for simple prompts,
   *     ~400 for longer responses
   * ~ variable quality of responses:
   *   ~ even with prompt guard, it has a tendency to add
   *     unnecessary text, like "Sure thing!" or "Here is the ..."
   *   + TLDR - looks good
   *   + Elaborate - looks good
   *   ~ Explain to grandma - responses have additions like
   *     *giggles* or *wink*... it's much better when prompting
   *     a similar "Explain like I'm five"
   *   - Translate to ... - tested with Polish, the responses
   *     were mostly illegible, with some English mixed in
   *   + Summarize - looks good
   *   + Action item - looks good
   * ------------------------------------------------------------
   * @param {ChatOllamaInput} config
   */
  llama2: (config = {}) => {
    return new ChatOllama({
      baseUrl: process.env.OLLAMA_BASE_URL,
      temperature: 0.2,
      ...config,
      model: "llama2",
    })
  },
  /**
   * ------------------------------------------------------------
   * Ollama - mistral
   * - mistral-7b-chat needs 8GB of RAM - to run it on AWS,
   *   we'd need to assign at least this much to the handler
   * ~ prompts generally take around 10-20 seconds on my PC:
   *   - Time to first token: ~2s
   *   ? Prompt tokens: ~200 for simple prompts,
   *     ~400 for longer responses
   * + generally good quality of messages:
   *   + generally didn't notice any additional unnecessary text
   *   + TLDR: looks good
   *   + Elaborate: looks good
   *   + Explain to grandma: looks good
   *   - Translate to ... - tested with Polish, the responses
   *     were written in broken Polish, a bit hard to understand.
   *     Sometimes it first outputs rephrased message and then
   *     its translation, which is weird
   *   + Summarize: looks good
   *   + Action item: looks good
   * ------------------------------------------------------------
   * @param {ChatOllamaInput} config
   */
  mistral: (config = {}) => {
    return new ChatOllama({
      baseUrl: process.env.OLLAMA_BASE_URL,
      temperature: 0.2,
      ...config,
      model: "mistral",
    })
  },
  /**
   * ------------------------------------------------------------
   * Ollama - Zephyr (mistral fine-tune)
   * - zephyr-7b-chat needs 8GB of RAM - to run it on AWS,
   *   we'd need to assign at least this much to the handler
   * - slow on my PC, even simple prompts take around 10-20s
   *   and longer responses it takes around a 30-40s:
   *   - Time to first token: ~2s
   *   ? Prompt tokens: ~200 for simple prompts,
   *     ~450 for longer responses
   * - it has a tendency to generate longer responses, even when
   *   instructed to keep them shorter
   * ~ quality of messages:
   *   ~ TLDR: looks mostly good, the summaries are longer than
   *     I'd expect from TLDR
   *   ~ Elaborate: very generic responses, not including too
   *     much relevant info from the context
   *   + Explain to grandma: looks good
   *   ~ Translate to ... - tested with Polish, more or less
   *     legible, has some tendency to add context to the output
   *   + Summarize: looks good, very similar to TLDR
   *   ~ Action item: looks mostly good, has a tendency to add
   *     a target message and instructions to the output
   * ------------------------------------------------------------
   * @param {ChatOllamaInput} config
   */
  zephyr: (config = {}) => {
    return new ChatOllama({
      baseUrl: process.env.OLLAMA_BASE_URL,
      temperature: 0.2,
      ...config,
      model: "zephyr",
    })
  },
  /**
   * ------------------------------------------------------------
   * Google - Gemini
   * NOTE: Gemini API is not available in Poland or Italy.
   * Could still work when we deploy on AWS, but we're not able
   * to test it locally.
   * ------------------------------------------------------------
   * @param {GoogleGenerativeAIChatInput} config
   */
  gemini: (config = {}) => {
    return new ChatGoogleGenerativeAI({
      maxOutputTokens: 2048,
      temperature: 0.2,
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
        },
      ],
      ...config,
      modelName: "gemini-pro",
    })
  },
})

/**
 * @typedef {keyof ModelConfigs} ModelConfig
 */

/**
 * @type {ModelConfig}
 */
let ModelConfig

/**
 * @typedef {OpenAIInput | ChatOllamaInput | GoogleGenerativeAIChatInput} AIConfig
 */

/**
 * @type {AIConfig}
 */
let AIConfig

/**
 * @description Construct an LLM model by known config name
 * @param {ModelConfig} modelConfig
 * @param {AIConfig} config
 * @returns {ChatOllama | ChatGoogleGenerativeAI | OpenAI<OpenAICallOptions>}
 */
const getModel = (modelConfig, config = {}) => {
  return ModelConfigs[modelConfig](config)
}

module.exports = { ModelConfig, AIConfig, getModel }
