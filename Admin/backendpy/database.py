import hashlib
from sqlalchemy import create_engine, Column, String
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

DATABASE_URL = "sqlite:///./navyugal.db"

engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class AdminModel(Base):
    __tablename__ = "admins"
    uid = Column(String, primary_key=True, index=True)
    password_hash = Column(String)
    phone = Column(String)

class CustomerModel(Base):
    __tablename__ = "customers"
    id = Column(String, primary_key=True, index=True)
    full_name = Column(String)
    email = Column(String, unique=True, index=True)
    phone = Column(String)
    password_hash = Column(String)
    status = Column(String, default="pending")
    created_at = Column(String)

class VendorModel(Base):
    __tablename__ = "vendors"
    id = Column(String, primary_key=True, index=True)
    full_name = Column(String)
    business_name = Column(String)
    email = Column(String, unique=True, index=True)
    phone = Column(String)
    gst_number = Column(String)
    pan_card = Column(String)
    aadhaar_card = Column(String)
    service_certificate = Column(String)
    password_hash = Column(String)
    status = Column(String, default="pending")
    created_at = Column(String)

def init_db():
    Base.metadata.create_all(bind=engine)

def hash_password(password: str) -> str:
    # Secure hashing using standard library hashlib
    salt = "navyugal_secret_salt_2026"
    return hashlib.sha256((password + salt).encode('utf-8')).hexdigest()

def verify_password(password: str, hashed: str) -> bool:
    return hash_password(password) == hashed
