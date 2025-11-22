# LLM Service Implementation Plan


## 1. Overview

This document outlines the plan to create a modular and extensible Large Language Model (LLM) service. The goal is to establish a core abstract class, `LLMService`, that defines a standard interface for interacting with LLMs. The initial concrete implementation, `OpenRouterService`, will leverage the OpenRouter platform to provide access to a variety of state-of-the-art models for text and audio processing.


## 2. Core Components


### 2.1. `LLMService` (Abstract Class)

An abstract class will be created to define the contract for all future LLM service implementations. This ensures that any service can be swapped without changing the application code that uses it.

**File Location**: `src/lib/services/llm/llm.service.ts`

**Interface**:

-   `speechToText(audio: Buffer | Blob): Promise<string>`
-   `sendMessages(messages: Message[], model?: string, temperature?: number): AsyncGenerator<string>`
-   `recognizeModel(approx_model_name: string): Promise<string>`


### 2.2. `OpenRouterService` (Concrete Class)

This class will implement the `LLMService` abstract class using the OpenRouter API.

**File Location**: `src/lib/services/llm/openrouter.service.ts`

**Key Responsibilities**:

-   Initialize and configure the OpenRouter client using the official SDK.
-   Handle all API communication with OpenRouter.
-   Implement the logic for speech-to-text, text processing, voice processing, and model recognition as defined by the `LLMService` interface.
-   Manage API key authentication.


## 3. Dependencies

The following package will be added to the project:

-   `@openrouter/sdk`: The official Node.js library for the OpenRouter API.

## 4. Configuration

-   **API Key**: The OpenRouter API key will be stored in the `.env` file under the variable `OPENROUTER_API_KEY`.
-   **Supported Models**: A constant array of supported chat model strings will be defined within the `OpenRouterService`.

## 5. Data Structures

The following shared type will be defined to ensure consistent data handling across the application.

**File Location**: `src/types.ts`

```typescript
export type Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}
```


## 6. Method Implementation Requirements

### 6.1. `speechToText`

-   **Input**: `audio: Buffer | Blob` - The audio data to be transcribed.
-   **Output**: `Promise<string>` - The transcribed text.
-   **Model**: Will use the `openai/whisper-1` model via OpenRouter for high-accuracy transcription.

### 6.2. `sendMessages`

-   **Input**:
    -   `messages: Message[]` - A list of message objects representing the conversation history.
    -   `model?: string` (optional) - The specific model to use for the completion. If not provided, the default model will be used.
    -   `temperature?: number` (optional) - Controls randomness. A value closer to 0 makes the output more deterministic, while a value closer to 1 makes it more creative. The default is usually around 0.7.
-   **Output**: `AsyncGenerator<string>` - A stream of text chunks representing the AI's response.
-   **Behavior**:
    -   Will support streaming responses to enable real-time UI updates.

### 6.3. `recognizeModel`

-   **Input**: `approx_model_name: string` - A user-provided, potentially imprecise model name.
-   **Output**: `Promise<string>` - The recognized model identifier from the `SUPPORTED_MODELS` list.
-   **Behavior**:
    1.  Construct a system prompt that includes the list of `SUPPORTED_MODELS`.
    2.  The prompt will instruct a fast and efficient LLM (e.g., `anthropic/claude-4.5-haiku`) to act as a classifier.
    3.  The LLM will be asked to return only the single best match for `approx_model_name` from the provided list.


## 7. Supported Chat Models

A constant (`SUPPORTED_MODELS`) will be defined in `openrouter.service.ts`. The list will contain the following recommended models, with the first entry serving as the default.

1.  **`anthropic/claude-4.5-sonnet` (Default)**: A state-of-the-art model offering a superior balance of intelligence, speed, and cost. Excellent for complex reasoning, analysis, and content generation.
2.  **`google/gemini-pro-2.5`**: Best-in-class for handling very long contexts (up to 1 million tokens), making it ideal for tasks involving large documents or extensive conversation histories.
3.  **`meta-llama/llama-3-70b-instruct`**: A top-performing open-source model known for its strong instruction-following capabilities and high-quality responses.
4.  **`openai/gpt-4o`**: A powerful model with top-tier reasoning capabilities, proficiency in multiple languages, and native function-calling support.


## 8. Error Handling

-   All interactions with the OpenRouter API will be wrapped in `try...catch` blocks.
-   Any errors that occur during API calls (e.g., network issues, invalid API key, model not available) will be logged to the console for debugging purposes.
-   For streaming operations, errors will be handled within the generator to prevent crashes.
