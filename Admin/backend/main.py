from fastapi import FastAPI
from pydantic import BaseModel
from fastapi import HTTPException

app = FastAPI()

#user model 
class User(BaseModel):
    name: str
    email: str
    password: str
    role: str


@app.get("/")
def home():
    return {"message": "Backend okay"}

@app.get("/vendor")
def vendor():
    return {"role": "vendor"}

@app.get("/vendor/{vendor_id}")
def get_vendor(vendor_id: int):
    return {"vendor_id": vendor_id}

@app.get("/vendors")
def get_vendors(status: str):
    return {"status": status}

@app.get("/customer")
def customer():
    return {"role": "customer"}

@app.get("/admin")
def admin():
    return {"role": "admin"}

users = []

# @app.post("/register")
# def register(user: User):
#     for existing_user in users:
#         if existing_user.email == user.email:
#             return {"message": "Email already exists"}
#         users.append(user)

#     return {
#         "message": "User registered successfully"
#     }
@app.post("/register")
def register(user: User):

    print("Current users:", users)
    print("New email:", user.email)

    for existing_user in users:
        print("Checking:", existing_user.email)

        if existing_user.email == user.email:
            return {"message": "Email already exists"}

    users.append(user)

    return {"message": "User registered successfully"}

@app.get("/users")
def get_users():
    return users


raise HTTPException(
    status_code=409,
    detail="Email already exists"
)
