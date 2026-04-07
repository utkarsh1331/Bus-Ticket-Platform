import os
import urllib.parse  # <--- Added this missing import
from dotenv import load_dotenv
from pathlib import Path

# 1. Get the directory where this file (config.py) is located
# 2. Go up 2 levels (past 'app' and 'backend') to find the project root
base_dir = Path(__file__).resolve().parent.parent.parent
env_path = base_dir / ".env"

# 3. Explicitly load the .env file from that path
load_dotenv(dotenv_path=env_path)

class Settings:
    DB_USER = os.getenv("DB_USER")
    _raw_password = os.getenv("DB_PASSWORD")
    
    # Encode the password to handle special characters like '@'
    # We use a conditional here to avoid errors if the password is None
    DB_PASS = urllib.parse.quote_plus(_raw_password) if _raw_password else ""
    
    DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
    DB_PORT = os.getenv("DB_PORT", "3306")
    DB_NAME = os.getenv("DB_NAME")

    # Construct the final URL using an async driver
    # We prefer the DATABASE_URL from .env if provided, otherwise construct it
    DATABASE_URL = os.getenv("DATABASE_URL") or f"mysql+aiomysql://{DB_USER}:{DB_PASS}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    
    # Ensure it uses the async driver if constructed manually
    if DATABASE_URL and "mysql+pymysql" in DATABASE_URL:
        DATABASE_URL = DATABASE_URL.replace("mysql+pymysql", "mysql+aiomysql")
    
    # It's also a good idea to load these for FastAPI security
    SECRET_KEY = os.getenv("SECRET_KEY", "fallback_secret_for_dev_only")
    ALGORITHM = os.getenv("ALGORITHM", "HS256")

settings = Settings()

# This will show you exactly what is being loaded in the terminal
print(f"--- CONFIG DEBUG ---")
print(f"Searching for .env at: {env_path}")
print(f"DATABASE_URL: {settings.DATABASE_URL}")
print(f"--------------------")