from fastapi import APIRouter, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.sql import text  
from database.postgres import get_db
from database.mongo import mongo_db

router = APIRouter()

@router.get("/", tags=["Health"])
async def health_check():
    """
    Health check endpoint that verifies:
    - PostgreSQL database connection
    - MongoDB connection
    """
    postgres_status = "OK"
    mongo_status = "OK"

    # Check PostgreSQL connection
    try:
        db: Session = next(get_db())  # Get database session
        db.execute(text("SELECT 1"))  # text() for SQL query
    except SQLAlchemyError as e:
        postgres_status = f"PostgreSQL error: {str(e)}"

    # Check MongoDB connection (ASYNC fix)
    try:
        mongo_response = await mongo_db.client.admin.command("ping")  
        if mongo_response["ok"] != 1:
            mongo_status = "MongoDB unreachable"
    except Exception as e:
        mongo_status = f"MongoDB error: {str(e)}"

    # Return status
    if postgres_status == "OK" and mongo_status == "OK":
        return {"status": "OK", "message": "All systems operational"}
    
    # Return failure message
    raise HTTPException(
        status_code=500, 
        detail={"status": "FAIL", "postgres": postgres_status, "mongo": mongo_status}
    )
