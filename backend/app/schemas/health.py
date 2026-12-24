from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Schema for the health-check endpoint response."""

    name: str
    status: str
    version: str
    database: str
