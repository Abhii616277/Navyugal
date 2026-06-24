import datetime
import os
import shutil
import time
import random
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException, status, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from jose import jwt
from dotenv import load_dotenv

from database import (
    SessionLocal,
    init_db,
    AdminModel,
    CustomerModel,
    VendorModel,
    hash_password,
    verify_password
)

# Load environment variables
load_dotenv()

# Initialize Database
init_db()

# Create Uploads Directory
UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(title="Navyugal Admin Portal API")

# Configure CORS to allow access from local file paths and any port on localhost
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Essential for local files (origin is 'null') or different localhost ports
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount Uploads directory as static files to easily download/view certificates
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

SECRET_KEY = "navyugal_jwt_secret_key_2026_xyz"
ALGORITHM = "HS256"

# In-memory store for OTPs: { key: {"otp": "123456", "expires_at": timestamp, "details": dict} }
otp_store = {}

# Seed Designated Admin on App Startup
@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        admin = db.query(AdminModel).filter(AdminModel.uid == "616277").first()
        if not admin:
            new_admin = AdminModel(
                uid="616277",
                password_hash=hash_password("admin62@navyugal"),
                phone="6232296641"
            )
            db.add(new_admin)
            db.commit()
            print("Designated Admin seeded successfully.")
    finally:
        db.close()

# Dependency to get Database Session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# JWT Token Helpers
def create_token(payload: dict) -> str:
    data = payload.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(hours=12)
    data.update({"exp": expire})
    return jwt.encode(data, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str) -> Optional[dict]:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except Exception:
        return None

# OTP Generation Helper
def generate_otp() -> str:
    return f"{random.randint(100000, 999999)}"

# Gmail SMTP Email Helper
def send_otp_email(to_email: str, otp: str, subject: str) -> bool:
    smtp_email = os.getenv("SMTP_EMAIL", "")
    smtp_password = os.getenv("SMTP_PASSWORD", "")
    
    if not smtp_email or not smtp_password or "your-gmail" in smtp_email:
        # Fallback to console print if SMTP credentials are placeholders
        print("\n" + "="*50)
        print(f" [MOCK EMAIL OTP] Sent to: {to_email}")
        print(f" Subject: {subject}")
        print(f" Verification Code: {otp}")
        print("="*50 + "\n")
        return True
    
    try:
        msg = MIMEMultipart()
        msg['From'] = smtp_email
        msg['To'] = to_email
        msg['Subject'] = subject
        
        body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; background-color: #0c0c1e; color: #ffffff; padding: 20px; text-align: center;">
            <div style="max-width: 500px; margin: 0 auto; background-color: #17172e; border: 1px solid #333355; border-radius: 12px; padding: 40px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
                <h2 style="color: #6C63FF; margin-bottom: 24px;">Navyugal Verification Code</h2>
                <p style="font-size: 16px; color: #a0a0c0; line-height: 1.6;">Use the following One-Time Password (OTP) to complete your verification request. This code is valid for 5 minutes.</p>
                <div style="font-size: 36px; font-weight: bold; color: #00D4FF; letter-spacing: 6px; margin: 30px 0; padding: 15px; background-color: rgba(255,255,255,0.05); border-radius: 8px;">
                    {otp}
                </div>
                <p style="font-size: 12px; color: #777799;">If you did not make this request, please ignore this email.</p>
            </div>
        </body>
        </html>
        """
        msg.attach(MIMEText(body, 'html'))
        
        server = smtplib.SMTP_SSL("smtp.gmail.com", 465)
        server.login(smtp_email, smtp_password)
        server.sendmail(smtp_email, to_email, msg.as_string())
        server.close()
        
        print(f"[SMTP INFO] Sent OTP email successfully to {to_email}.")
        return True
    except Exception as e:
        print(f"[SMTP ERROR] Failed to send email to {to_email}: {e}")
        print("\n" + "="*50)
        print(f" [FALLBACK OTP] Sent to: {to_email}")
        print(f" Subject: {subject}")
        print(f" Verification Code (due to SMTP failure): {otp}")
        print("="*50 + "\n")
        return False

# Pydantic Schemas
class AdminOTPRequest(BaseModel):
    uid: str
    password: str
    phone: str

class AdminVerifyOTPRequest(BaseModel):
    uid: str
    phone: str
    otp: str

class CustomerOTPRequest(BaseModel):
    fullName: str
    email: EmailStr
    phone: str
    password: str

class CustomerRegisterWithOTP(BaseModel):
    email: EmailStr
    otp: str

class CustomerLoginRequest(BaseModel):
    email: EmailStr
    password: str

class VendorLoginRequest(BaseModel):
    email: EmailStr
    password: str

class StatusUpdateRequest(BaseModel):
    status: str  # pending | verified | rejected


# --- API ENDPOINTS ---

# Health / Welcome
@app.get("/")
def read_root():
    return {"status": "ok", "message": "Navyugal API Backend Running"}


# --- ADMIN ENDPOINTS ---

@app.post("/api/admin/request-otp")
def admin_request_otp(req: AdminOTPRequest, db: Session = Depends(get_db)):
    admin = db.query(AdminModel).filter(AdminModel.uid == req.uid).first()
    if not admin or not verify_password(req.password, admin.password_hash) or admin.phone != req.phone:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Admin UID, password, or verification phone number."
        )
    
    otp = generate_otp()
    target_email = os.getenv("ADMIN_EMAIL", "admin@navyugal.com")
    
    # Store OTP in-memory with 5 minutes expiry
    otp_store[f"admin_{req.uid}"] = {
        "otp": otp,
        "expires_at": time.time() + 300
    }
    
    send_otp_email(target_email, otp, "Navyugal Admin Login Verification Code")
    return {"message": "OTP sent successfully to your configured Admin Email."}

@app.post("/api/admin/verify-login-otp")
def admin_verify_login_otp(req: AdminVerifyOTPRequest, db: Session = Depends(get_db)):
    otp_key = f"admin_{req.uid}"
    otp_data = otp_store.get(otp_key)
    
    if not otp_data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active login session found.")
    
    if time.time() > otp_data["expires_at"]:
        otp_store.pop(otp_key, None)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP verification code expired.")
    
    if otp_data["otp"] != req.otp:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OTP code entered.")
    
    # Fetch admin details to sign token
    admin = db.query(AdminModel).filter(AdminModel.uid == req.uid).first()
    if not admin:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Admin details not found.")
    
    # Clean up OTP
    otp_store.pop(otp_key, None)
    
    token = create_token({"role": "admin", "uid": admin.uid, "phone": admin.phone})
    return {
        "token": token,
        "role": "admin",
        "name": "Administrator",
        "uid": admin.uid,
        "phone": admin.phone
    }

@app.get("/api/admin/vendors")
def admin_get_vendors(token: str, db: Session = Depends(get_db)):
    payload = verify_token(token)
    if not payload or payload.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
    
    vendors = db.query(VendorModel).all()
    return [
        {
            "id": v.id,
            "fullName": v.full_name,
            "businessName": v.business_name,
            "email": v.email,
            "phone": v.phone,
            "gstNumber": v.gst_number,
            "panCard": v.pan_card,
            "aadhaarCard": v.aadhaar_card,
            "serviceCertificate": f"/uploads/{v.service_certificate}" if v.service_certificate else None,
            "status": v.status,
            "createdAt": v.created_at
        }
        for v in vendors
    ]

@app.get("/api/admin/customers")
def admin_get_customers(token: str, db: Session = Depends(get_db)):
    payload = verify_token(token)
    if not payload or payload.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
    
    customers = db.query(CustomerModel).all()
    return [
        {
            "id": c.id,
            "fullName": c.full_name,
            "email": c.email,
            "phone": c.phone,
            "status": c.status,
            "createdAt": c.created_at
        }
        for c in customers
    ]

@app.post("/api/admin/vendors/{vendor_id}/status")
def admin_update_vendor_status(vendor_id: str, req: StatusUpdateRequest, token: str, db: Session = Depends(get_db)):
    payload = verify_token(token)
    if not payload or payload.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
    
    vendor = db.query(VendorModel).filter(VendorModel.id == vendor_id).first()
    if not vendor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found")
    
    if req.status not in ["pending", "verified", "rejected"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
    
    vendor.status = req.status
    db.commit()
    return {"message": f"Vendor status updated to {req.status} successfully."}

@app.post("/api/admin/customers/{customer_id}/status")
def admin_update_customer_status(customer_id: str, req: StatusUpdateRequest, token: str, db: Session = Depends(get_db)):
    payload = verify_token(token)
    if not payload or payload.get("role") != "admin":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
    
    customer = db.query(CustomerModel).filter(CustomerModel.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
    
    if req.status not in ["pending", "verified", "rejected"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid status")
    
    customer.status = req.status
    db.commit()
    return {"message": f"Customer status updated to {req.status} successfully."}


# --- CUSTOMER ENDPOINTS ---

@app.post("/api/customer/request-otp")
def customer_request_otp(req: CustomerOTPRequest, db: Session = Depends(get_db)):
    existing = db.query(CustomerModel).filter(CustomerModel.email == req.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )
    
    otp = generate_otp()
    otp_store[req.email.lower()] = {
        "otp": otp,
        "expires_at": time.time() + 300,  # 5 minutes
        "details": {
            "fullName": req.fullName,
            "phone": req.phone,
            "password": req.password
        }
    }
    
    send_otp_email(req.email.lower(), otp, "Navyugal Customer Registration Code")
    return {"message": "OTP verification code sent to your email address."}

@app.post("/api/customer/register")
def customer_register_verify(req: CustomerRegisterWithOTP, db: Session = Depends(get_db)):
    otp_data = otp_store.get(req.email.lower())
    if not otp_data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No active OTP request found for this email.")
    
    if time.time() > otp_data["expires_at"]:
        otp_store.pop(req.email.lower(), None)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="OTP verification code expired.")
    
    if otp_data["otp"] != req.otp:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid OTP code entered.")
    
    details = otp_data["details"]
    customer_id = "C" + str(int(time.time() * 1000))
    new_customer = CustomerModel(
        id=customer_id,
        full_name=details["fullName"],
        email=req.email.lower(),
        phone=details["phone"],
        password_hash=hash_password(details["password"]),
        status="pending",
        created_at=datetime.datetime.now().isoformat()
    )
    db.add(new_customer)
    db.commit()
    
    # Remove OTP
    otp_store.pop(req.email.lower(), None)
    return {"message": "Customer registered successfully."}

@app.post("/api/customer/login")
def customer_login(req: CustomerLoginRequest, db: Session = Depends(get_db)):
    customer = db.query(CustomerModel).filter(CustomerModel.email == req.email.lower()).first()
    if not customer or not verify_password(req.password, customer.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )
    
    token = create_token({"role": "customer", "id": customer.id, "email": customer.email})
    return {
        "token": token,
        "role": "customer",
        "id": customer.id,
        "name": customer.full_name,
        "email": customer.email,
        "phone": customer.phone,
        "status": customer.status,
        "createdAt": customer.created_at
    }

@app.get("/api/customer/profile")
def customer_profile(token: str, db: Session = Depends(get_db)):
    payload = verify_token(token)
    if not payload or payload.get("role") != "customer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
    
    customer = db.query(CustomerModel).filter(CustomerModel.id == payload.get("id")).first()
    if not customer:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Customer not found")
        
    return {
        "id": customer.id,
        "fullName": customer.full_name,
        "email": customer.email,
        "phone": customer.phone,
        "status": customer.status,
        "createdAt": customer.created_at
    }


# --- VENDOR ENDPOINTS ---

@app.post("/api/vendor/register")
def vendor_register(
    fullName: str = Form(...),
    businessName: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    gstNumber: str = Form(...),
    panCard: str = Form(...),
    aadhaarCard: str = Form(...),
    password: str = Form(...),
    serviceCertificate: UploadFile = File(...)
):
    db = SessionLocal()
    try:
        existing = db.query(VendorModel).filter(VendorModel.email == email.lower()).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email already exists."
            )
        
        filename = f"{int(time.time())}_{serviceCertificate.filename}"
        file_path = os.path.join(UPLOAD_DIR, filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(serviceCertificate.file, buffer)
        
        vendor_id = "V" + str(int(time.time() * 1000))
        new_vendor = VendorModel(
            id=vendor_id,
            full_name=fullName,
            business_name=businessName,
            email=email.lower(),
            phone=phone,
            gst_number=gstNumber.upper(),
            pan_card=panCard.upper(),
            aadhaar_card=aadhaarCard,
            service_certificate=filename,
            password_hash=hash_password(password),
            status="pending",
            created_at=datetime.datetime.now().isoformat()
        )
        db.add(new_vendor)
        db.commit()
        return {"message": "Vendor registered successfully."}
    finally:
        db.close()

@app.post("/api/vendor/login")
def vendor_login(req: VendorLoginRequest, db: Session = Depends(get_db)):
    vendor = db.query(VendorModel).filter(VendorModel.email == req.email.lower()).first()
    if not vendor or not verify_password(req.password, vendor.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )
    
    token = create_token({"role": "vendor", "id": vendor.id, "email": vendor.email})
    return {
        "token": token,
        "role": "vendor",
        "id": vendor.id,
        "name": vendor.full_name,
        "email": vendor.email,
        "phone": vendor.phone,
        "status": vendor.status,
        "createdAt": vendor.created_at
    }

@app.get("/api/vendor/profile")
def vendor_profile(token: str, db: Session = Depends(get_db)):
    payload = verify_token(token)
    if not payload or payload.get("role") != "vendor":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Unauthorized")
    
    vendor = db.query(VendorModel).filter(VendorModel.id == payload.get("id")).first()
    if not vendor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found")
        
    return {
        "id": vendor.id,
        "fullName": vendor.full_name,
        "businessName": vendor.business_name,
        "email": vendor.email,
        "phone": vendor.phone,
        "gstNumber": vendor.gst_number,
        "panCard": vendor.pan_card,
        "aadhaarCard": vendor.aadhaar_card,
        "serviceCertificate": f"/uploads/{vendor.service_certificate}" if vendor.service_certificate else None,
        "status": vendor.status,
        "createdAt": vendor.created_at
    }
