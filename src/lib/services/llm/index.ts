/**
 * LLM Service Module
 * 
 * Provides access to Large Language Model services with a modular architecture.
 * The abstract LLMService class defines the interface, while concrete implementations
 * (like OpenRouterService) provide actual functionality.
 */

export { LLMService, type LLMResponse } from './llm.service';
export { OpenRouterService, SUPPORTED_MODELS } from './openrouter.service';

