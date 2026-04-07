from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Import your local modules
from . import models, database
from .api.auth import router as auth_router
from .api.admin import router as admin_router
from .api.admin_master import router as admin_master_router
from .api.agent_master import router as agent_master_router
from .api.search import router as search_router
from .api.booking import router as booking_router
from .api.finance import router as finance_router
from .api.reports import router as reports_router
from .api.routes import router as routes_router
from .api.storage import router as storage_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create database tables at startup
    async with database.engine.begin() as conn:
        # Note: In production, use Alembic for migrations!
        await conn.run_sync(database.Base.metadata.create_all)
    yield
    # Cleanup logic (if any) could go here
    await database.engine.dispose()

app = FastAPI(title="Bus Ticket Platform", lifespan=lifespan)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include API routers
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(admin_master_router)
app.include_router(agent_master_router)
app.include_router(search_router)
app.include_router(booking_router)
app.include_router(finance_router)
app.include_router(reports_router)
app.include_router(routes_router)
app.include_router(storage_router)

@app.get("/")
async def root():
    return {"message": "Bus Ticket Platform API (Async)", "status": "running"}