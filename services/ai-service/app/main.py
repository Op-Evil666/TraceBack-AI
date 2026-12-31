from fastapi import FastAPI

from app.config import settings
from app.routes.embedding import router as embeddings_router
from app.routes.matching import router as matching_router


app = FastAPI(
    title=settings.app_name,
    description="AI-powered lost and found matching service",
    version=settings.app_version,
)

app.include_router(embeddings_router)
app.include_router(matching_router)


@app.get("/health")
async def health_check():
    return {
        "success": True,
        "service": settings.app_name,
        "status": "UP",
        "environment": settings.environment,
    }