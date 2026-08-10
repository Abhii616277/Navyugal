# Navyugal

> A multi-role management platform connecting **Customers, Vendors, and Administrators** through a centralized web application.

Navyugal is a full-stack management platform designed to provide separate interfaces and authentication flows for **Customers, Vendors, and Administrators**.

The platform allows users to register and authenticate securely, while administrators can manage and verify registered customers and vendors.

🚧 **Status: Under Active Development**

This project is continuously being improved. More features, security enhancements, better architecture, and deployment improvements are planned.

---

## ✨ Features

### 👤 Customer

* Customer registration
* Email OTP verification
* Secure password storage
* Customer login
* JWT-based authentication
* Customer profile
* Account verification status
* Registration status tracking

### 🏢 Vendor

* Vendor registration
* Email OTP verification
* Business information management
* GST/PAN/Aadhaar information
* Service certificate upload
* Vendor login
* JWT-based authentication
* Verification status tracking

### 🛡️ Administrator

* Dedicated administrator authentication
* OTP-based login verification
* View registered customers
* View registered vendors
* Verify or reject customers
* Verify or reject vendors
* View submitted vendor documents
* Centralized management dashboard

---

## 🏗️ Project Structure

```text
Navyugal/
│
├── Admin/
│   │
│   ├── Frontend/
│   │   ├── admin-dashboard.html
│   │   ├── admin-login.html
│   │   ├── customer-dashboard.html
│   │   ├── customer-login.html
│   │   ├── customer-reg.html
│   │   ├── vendor-dashboard.html
│   │   ├── vendor-login.html
│   │   ├── vendor-register.html
│   │   ├── index.html
│   │   │
│   │   ├── css/
│   │   ├── js/
│   │   └── assets/
│   │
│   ├── backend/
│   │   ├── main.py
│   │   └── requirements.txt
│   │
│   └── backendpy/
│       ├── main.py
│       ├── database.py
│       ├── requirements.txt
│       └── run.bat
│
└── README.md
```

---

## 🛠️ Technology Stack

### Frontend

* HTML5
* CSS3
* JavaScript

### Backend

* Python
* FastAPI
* SQLAlchemy
* Pydantic
* JWT Authentication

### Database

* SQLite
* SQLAlchemy ORM

### Authentication & Security

* JWT
* OTP-based verification
* Password hashing
* Environment-based configuration

### Communication

* Gmail SMTP for OTP delivery

---

## 🔄 Application Flow

```text
                    ┌─────────────────┐
                    │     Navyugal    │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
              ▼              ▼              ▼
         Customer         Vendor          Admin
              │              │              │
              ▼              ▼              ▼
          Register        Register       Login
              │              │              │
              ▼              ▼              ▼
          OTP Verify      OTP Verify    OTP Verify
              │              │              │
              ▼              ▼              │
            Login           Login           │
              │              │              │
              └───────┬──────┘              │
                      │                     │
                      ▼                     ▼
                  Dashboard          Management Panel
                                            │
                                  ┌─────────┴─────────┐
                                  ▼                   ▼
                             Customers            Vendors
                                  │                   │
                                  └─────────┬─────────┘
                                            ▼
                                      Verification
```

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Abhii616277/Navyugal.git
cd Navyugal
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

### 3. Install dependencies

```bash
cd Admin/backendpy
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file:

```env
SMTP_EMAIL=your_email@gmail.com
SMTP_PASSWORD=your_app_password
ADMIN_EMAIL=your_admin_email@gmail.com
SECRET_KEY=your_secure_secret_key
```

⚠️ **Never commit `.env` or real credentials to GitHub.**

### 5. Start the FastAPI server

```bash
uvicorn main:app --reload
```

The API will be available at:

```text
http://127.0.0.1:8000
```

FastAPI documentation:

```text
http://127.0.0.1:8000/docs
```

---

## 🔐 Security

Security is an ongoing area of development for Navyugal.

Current/planned security improvements include:

* JWT authentication
* OTP verification
* Secure password hashing
* Environment variable configuration
* Restricted CORS configuration
* Secret-key rotation
* Input validation
* Authentication and authorization middleware
* Secure file-upload validation
* Rate limiting for OTP endpoints
* Protection against brute-force login attempts

> **Important:** This project is currently under development and should not be considered production-ready without additional security hardening.

---

## 🗺️ Roadmap

Navyugal is an evolving project. Planned improvements include:

### 🔐 Security

* [ ] Move all secrets to environment variables
* [ ] Rotate exposed credentials
* [ ] Replace weak password hashing with Argon2/bcrypt
* [ ] Improve JWT implementation
* [ ] Add refresh tokens
* [ ] Add rate limiting
* [ ] Add stronger authorization middleware
* [ ] Restrict CORS
* [ ] Improve file-upload security

### 🏗️ Backend

* [ ] Refactor API into modular routers
* [ ] Improve database architecture
* [ ] Add database migrations
* [ ] Add structured error handling
* [ ] Add logging
* [ ] Add automated tests
* [ ] Add API documentation

### 🎨 Frontend

* [ ] Improve responsive design
* [ ] Improve dashboard UX
* [ ] Add loading states
* [ ] Improve form validation
* [ ] Improve error handling
* [ ] Add notifications
* [ ] Improve accessibility

### ☁️ Deployment

* [ ] Containerize using Docker
* [ ] Deploy backend to a cloud platform
* [ ] Move from SQLite to PostgreSQL
* [ ] Configure production environment
* [ ] Add CI/CD with GitHub Actions
* [ ] Add monitoring and logging

---

## 🧪 Testing

Testing is currently being expanded as the project develops.

Planned testing includes:

```text
Unit Tests
    ↓
API Tests
    ↓
Authentication Tests
    ↓
Database Tests
    ↓
Integration Tests
    ↓
End-to-End Tests
```

---

## 📌 Project Goals

The main goals of Navyugal are to:

* Build a practical full-stack application
* Implement role-based authentication
* Practice REST API development
* Work with databases and ORM
* Implement document verification workflows
* Learn secure authentication practices
* Improve software architecture
* Gain experience with deployment and production practices

---

## 📈 Future Vision

Navyugal is not intended to remain a simple academic project.

The long-term goal is to evolve it into a more robust platform with:

* Scalable backend architecture
* Production-grade authentication
* PostgreSQL database
* Cloud deployment
* Containerization
* Automated CI/CD
* Comprehensive testing
* Better observability
* Improved user experience
* Stronger security

---

## 🤝 Contributing

This project is currently maintained as a personal development project.

As the architecture matures, contribution guidelines will be added for external contributors.

---

## ⚠️ Disclaimer

Navyugal is an actively developing project.

Features, architecture, APIs, and implementation details may change as development continues.

Do not use the current development version for handling real sensitive user information or production workloads.

---

## 👨‍💻 Developer

**Abhinav Raj**

B.Tech CSE
Lovely Professional University

---

⭐ If you find the project interesting, consider starring the repository.
