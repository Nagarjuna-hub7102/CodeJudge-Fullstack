# 🚀 CodeJudge

A Full-Stack Online Coding Platform built with **React.js**, **Spring Boot**, **MySQL**, **Docker**, **Judge0 API**, and **OpenAI API**.

---

## 📖 Project Overview

CodeJudge is a full-stack online coding platform designed to help users practice **Data Structures and Algorithms (DSA)** by solving programming problems in an interactive coding environment.

The platform allows users to browse coding problems, write solutions using an integrated code editor, execute code in multiple programming languages through the **Judge0 API**, and submit solutions against predefined test cases.

To provide a secure and scalable experience, the application uses **JWT-based authentication** with **Spring Security** and stores user progress, submissions, and favorite problems in a **MySQL** database.

The project also integrates the **OpenAI API** to assist administrators in generating structured test cases for coding problems, reducing the effort required to create high-quality programming challenges.

The application is fully containerized using **Docker** and **Docker Compose**, allowing the complete stack (React, Spring Boot, and MySQL) to run consistently across different environments.


## ✨ Features

### 🔐 Authentication & Security

* Secure user registration and login
* JWT-based authentication and authorization
* Role-based access control (Admin/User)
* Session expiration handling

### 💻 Online Coding Environment

- Integrated Monaco Code Editor
- Execute and submit code in **Java, Python, C++, and JavaScript**
- Run code with custom inputs
- Submit solutions against predefined test cases
- Real-time code execution using the Judge0 API

### 📚 Problem Management

* Browse coding problems
* Filter problems by category and difficulty
* View detailed problem descriptions
* Mark and manage favorite problems

### 📊 Progress Tracking

* Track solved problems
* View submission history
* Monitor coding progress
* Profile dashboard with coding statistics

### 🤖 AI Integration

* Generate structured test cases using the OpenAI API
* Reduce manual effort in creating coding challenges

### 🐳 Deployment

* Dockerized React frontend
* Dockerized Spring Boot backend
* MySQL database container
* Docker Compose for multi-container orchestration


## 🛠 Tech Stack

| Category                 | Technologies                                     |
| ------------------------ | ------------------------------------------------ |
| **Frontend**             | React.js, HTML5, Tailwind CSS, Monaco Editor     |
| **Backend**              | Spring Boot, REST APIs                           |
| **Programming Language** | Java 17                                          |
| **Security**             | Spring Security, JWT Authentication              |
| **Database**             | MySQL, Spring Data JPA, Hibernate                |
| **Code Execution**       | Judge0 API                                       |
| **AI Integration**       | OpenAI API                                       |
| **Containerization**     | Docker, Docker Compose                           |
| **Build Tools**          | Maven, npm                                       |
| **Version Control**      | Git, GitHub                                      |
| **Development Tools**    | IntelliJ IDEA, VS Code, MySQL Workbench, Postman |

  
## 🏗 Architecture

```text
                     User
                       │
                       ▼
              React.js Frontend
                       │
                 REST API Calls
                       │
                       ▼
            Spring Boot Backend
         ┌──────────┼──────────┐
         │          │          │
         ▼          ▼          ▼
      MySQL      Judge0 API   OpenAI API
```

## 📁 Project Structure

```text
CodeJudge/
├── backend/              # Spring Boot backend application
├── frontend/             # React.js frontend application
├── database/             # Database initialization scripts
│   └── codejudge.sql
├── docker-compose.yml    # Multi-container Docker configuration
├── .gitignore
├── README.md
└── .env.example          # Example environment variables (recommended)
```


## ⚙️ Getting Started

### Prerequisites

Before running the project, ensure the following tools are installed:

* Java 17
* Node.js (v18 or later)
* Docker & Docker Compose
* Git

---

### Clone the Repository

```bash
git clone https://github.com/Nagarjuna-hub7102/CodeJudge-Fullstack.git
cd CodeJudge-Fullstack
```

---

### Configure Environment Variables

Create a `.env` file in the project root and configure the required environment variables.

Example:

```env
MYSQL_ROOT_PASSWORD=your_mysql_password

DB_URL=jdbc:mysql://mysql:3306/code_judge?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
DB_USERNAME=root
DB_PASSWORD=your_mysql_password

JWT_SECRET=your_jwt_secret

JUDGE0_API_KEY=your_judge0_api_key

OPENAI_API_KEY=your_openai_api_key
```

---

### Run the Application

Build and start all services using Docker Compose:

```cmd
docker compose up --build
```

---

### Access the Application

| Service  | URL                   |
| -------- | --------------------- |
| Frontend | http://localhost:3000 |
| Backend  | http://localhost:5000 |
| MySQL    | localhost:3307        |

```
```

