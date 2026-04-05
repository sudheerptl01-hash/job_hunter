from __future__ import annotations

from typing import Any

from langchain_ollama import ChatOllama, OllamaEmbeddings

from backend.app.config import Settings


class ProviderRegistry:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def build_chat_model(self) -> Any:
        provider = self.settings.llm_provider.lower()
        if provider == "ollama":
            return ChatOllama(
                base_url=self.settings.ollama_base_url,
                model=self.settings.ollama_chat_model,
                temperature=0.15,
                format="json",
            )

        if provider == "openai":
            from langchain_openai import ChatOpenAI

            return ChatOpenAI(
                api_key=self.settings.openai_api_key,
                model=self.settings.openai_chat_model,
                temperature=0.15,
                model_kwargs={"response_format": {"type": "json_object"}},
            )

        if provider == "anthropic":
            from langchain_anthropic import ChatAnthropic

            return ChatAnthropic(
                api_key=self.settings.anthropic_api_key,
                model=self.settings.anthropic_chat_model,
                temperature=0.15,
            )

        if provider == "google":
            from langchain_google_genai import ChatGoogleGenerativeAI

            return ChatGoogleGenerativeAI(
                api_key=self.settings.google_api_key,
                model=self.settings.google_chat_model,
                temperature=0.15,
                response_mime_type="application/json",
            )

        raise ValueError(f"Unsupported llm_provider: {self.settings.llm_provider}")

    def build_embeddings(self) -> Any:
        provider = self.settings.embedding_provider.lower()
        if provider == "ollama":
            return OllamaEmbeddings(
                base_url=self.settings.ollama_base_url,
                model=self.settings.ollama_embedding_model,
            )

        if provider == "openai":
            from langchain_openai import OpenAIEmbeddings

            return OpenAIEmbeddings(
                api_key=self.settings.openai_api_key,
                model=self.settings.openai_embedding_model,
            )

        if provider == "google":
            from langchain_google_genai import GoogleGenerativeAIEmbeddings

            return GoogleGenerativeAIEmbeddings(
                google_api_key=self.settings.google_api_key,
                model=self.settings.google_embedding_model,
            )

        raise ValueError(f"Unsupported embedding_provider: {self.settings.embedding_provider}")
