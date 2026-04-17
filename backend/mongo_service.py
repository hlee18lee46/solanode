import os
from fastapi import FastAPI, HTTPException
from pymongo import MongoClient
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

app = FastAPI()

def get_collection():
    client = MongoClient(os.environ["MONGO_URI"])
    db = client["wallet_ai"]
    return db["ai_insights"]

@app.post("/ai/save")
def save_ai_insight(data: dict):
    try:
        collection = get_collection()

        wallet_address = data.get("walletAddress")
        if not wallet_address:
            raise HTTPException(status_code=400, detail="walletAddress is required")

        doc = {
            "walletAddress": wallet_address,
            "modelName": data.get("modelName"),
            "insight": data.get("insight"),
            "sourceMetrics": data.get("sourceMetrics"),  # <- add this
            "fetchedAt": data.get("fetchedAt"),
            "createdAt": datetime.now(timezone.utc),
        }

        collection.update_one(
            {"walletAddress": wallet_address},
            {"$set": doc},
            upsert=True
        )

        return {"ok": True, "walletAddress": wallet_address}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/ai/latest")
def get_latest(wallet_address: str):
    collection = get_collection()

    doc = collection.find_one(
        {"walletAddress": wallet_address},
        {"_id": 0}
    )

    if not doc:
        raise HTTPException(status_code=404, detail="No insight found")

    return doc

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("mongo_service:app", host="0.0.0.0", port=8010, reload=True)