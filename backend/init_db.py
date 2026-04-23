import os
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
DB_NAME = "sadhanax"

client = AsyncIOMotorClient(MONGO_URI)
db = client[DB_NAME]

async def init_db():
    print("Connecting to MongoDB Atlas...")

    # --- users collection ---
    await db.create_collection("users") if "users" not in await db.list_collection_names() else None
    await db["users"].create_index("email", unique=True)
    print("✅ users collection ready (unique index on email)")

    # --- resumes collection ---
    await db.create_collection("resumes") if "resumes" not in await db.list_collection_names() else None
    await db["resumes"].create_index("user_id", unique=True)
    print("✅ resumes collection ready (unique index on user_id)")

    # --- interviews collection ---
    await db.create_collection("interviews") if "interviews" not in await db.list_collection_names() else None
    await db["interviews"].create_index("interview_id", unique=True)
    await db["interviews"].create_index("user_id")
    print("✅ interviews collection ready (indexes on interview_id, user_id)")

    print("\n🎉 All collections initialized in database:", DB_NAME)
    collections = await db.list_collection_names()
    print("Collections:", collections)

if __name__ == "__main__":
    asyncio.run(init_db())
