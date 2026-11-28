
from fastapi import FastAPI
from app.api.routes import router

app = FastAPI(
    title="TraceBack AI Matching Service",
    description="AI-powered matching engine for lost and found reports",
    version="1.0.0"
)

app.include_router(router)


@app.get("/")
def root():
    return {
        "message": "Welcome to TraceBack AI Matching Service"
    }
