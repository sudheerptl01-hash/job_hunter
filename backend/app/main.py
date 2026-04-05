from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.router import build_router
from backend.app.config import get_settings
from backend.app.db.models import Base
from backend.app.db.session import build_engine, build_session_factory
from backend.app.db.vector_store import VectorStore
from backend.app.services.auth_service import AuthService
from backend.app.services.billing_service import BillingService
from backend.app.services.embedding_service import EmbeddingService
from backend.app.services.entitlements_service import EntitlementsService
from backend.app.services.llm_service import LLMService
from backend.app.services.market_service import MarketService
from backend.app.services.pdf_parser import PDFParserService
from backend.app.services.provider_registry import ProviderRegistry
from backend.app.services.resume_service import ResumeService
from backend.app.services.usage_service import UsageService
from backend.app.utils.prompt_loader import PromptLoader
from backend.app.utils.runtime import ensure_supported_python

ensure_supported_python()
settings = get_settings()

logging.basicConfig(
    level=settings.log_level.upper(),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)

app = FastAPI(
    title=settings.app_name,
    version="0.2.0",
    description="Production-oriented AI resume analyzer SaaS backend.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup() -> None:
    engine = build_engine(settings)
    Base.metadata.create_all(bind=engine)
    session_factory = build_session_factory(settings)

    providers = ProviderRegistry(settings)
    embedding_service = EmbeddingService(settings, providers)
    vector_store = VectorStore(settings, embedding_service)
    market_service = MarketService(settings.market_data_obj, vector_store, embedding_service)
    market_service.seed_market_data()

    entitlements_service = EntitlementsService(settings.free_monthly_analysis_limit)

    app.state.session_factory = session_factory
    app.state.auth_service = AuthService(settings)
    app.state.billing_service = BillingService(settings)
    app.state.entitlements_service = entitlements_service
    app.state.vector_store = vector_store
    app.state.resume_service = ResumeService(
        settings=settings,
        parser=PDFParserService(),
        vector_store=vector_store,
        llm_service=LLMService(settings, PromptLoader(settings.prompt_dir_obj), providers),
        market_service=market_service,
        usage_service=UsageService(settings.free_monthly_analysis_limit),
        entitlements=entitlements_service,
    )


@app.on_event("shutdown")
def shutdown() -> None:
    vector_store = getattr(app.state, "vector_store", None)
    if vector_store is not None:
        vector_store.close()


app.include_router(build_router(), prefix=settings.api_prefix)
