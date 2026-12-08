# PFE Tracker Backend (2025-2026)

This is the Node.js backend for our PFE management app. The goal is to build a REST API to handle projects, sprints, tasks, and reports for students and supervisors.

### Core Tech

- **Runtime:** Node.js & Express.js
- **Database:** MongoDB & Mongoose
- **Auth:** JSON Web Tokens (JWT)
- **Testing:** Postman

---

## How to Run This Project

1.  **Clone the repo:**

    ```bash
    git clone https://github.com/inesCherif/pfe-backend-2026.git
    cd pfe-backend-2026
    ```

2.  **Install packages:**

    ```bash
    npm install
    ```

3.  **Set up your `.env` file:**
    Create a `.env` file in the root folder and add your own MongoDB connection string and a JWT secret.

    ```env
    DATABASE_URL="YOUR_MONGODB_CONNECTION_STRING"
    JWT_SECRET="ANY_RANDOM_SECRET_KEY"
    ```

4.  **Start the server:**
    ```bash
    npm run dev
    ```
    The server will be running on `http://localhost:5000`.

---

## Team Responsibilities

- **Team A:** Projects & Sprints
- **Team B:** User Stories & Reports
- **Team C:** Tasks & Workflow
- **Team D:** Validations & Meetings

---

## Weekly Progress Log

### **Week 1 (Oct 13 - 19)**

**Team:** A

**Update:**
Got the initial project foundation set up this week.

- Created the Node.js project structure, server, and connected it to our MongoDB Atlas database.
- Built the core user authentication (`/signup` and `/signin` endpoints are working with JWTs).
- Set up this GitHub repository and our team workflow.
- The base project is now ready for everyone to clone and start working on their features.

---

## **Week 2 (Oct 20 - 26)**

**Team:** A

**Update:**
Implemented a **central validation system** that all teams will use

Details:
https://www.notion.so/Validation-System-298064ab645280498316f02386fbe796?source=copy_link

#### How It Works

Request → Validate (Zod) → Controller → Global Error Handler → Response

#### What was added

- Added **Zod validation** for clean validation of request data
- Added **centralized error handling** to return consistent error format
- Created **reusable validation pattern** so all teams can easily integrate validation in their routes

---

### How to Add Validation (For All Teams)

1. Create validation schema

```javascript
// validations/projectValidation.js
import { z } from "zod";

export const projectSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().optional(),
});
```

2. Use it in your routes

```javascript
// routes/projects.js
router.post("/", validate(projectSchema), createProject);
```

3. Done
   Errors will automatically be formatted like this:

```javascript
{
  "status": "error",
  "message": "Validation failed: title: Title must be at least 3 characters"
}

```

---

## Project Deadlines

- **By Oct 26th:**
  - Team A: CRUD for Projects & Sprints.
  - Team B: CRUD for User Stories.
- **By Nov 9th:**
  - Team C: CRUD for Tasks & status workflow.
  - Team B: Report uploading feature.
  - Team D: CRUD for Meetings.
- **By Nov 23rd:**
  - Team D: Implement validation logic.
  - Team A: Start dashboard endpoints.
  - All Teams: Start writing Postman tests.
- **By Dec 7th (Final Push):**
  - Finalize all features, complete Postman collections, and fix any remaining bugs.

---

## Run with Docker & Docker Compose (P10)

### Prerequisites
- Docker Engine / Docker Desktop and Docker Compose (`docker compose`).
- A local `.env` file based on `.env.example` (do not commit `.env`).

### Environment Variables (`.env`)
Copy `.env.example` to `.env` and set:
- `NODE_ENV` (e.g. `production`)
- `PORT` and `APP_PORT` (`5000` by default)
- `MONGO_USER`, `MONGO_PASSWORD`, `MONGO_DB`: credentials and database name for the `mongo:7` service
- `DATABASE_URL`: MongoDB connection string pointing to the Compose `mongo` service (`mongodb://<user>:<password>@mongo:27017/<db>?authSource=admin`)
- `JWT_SECRET`: secret key used to sign JWT tokens

### Commandes
```bash
# Construire et démarrer l'application et MongoDB
docker compose up --build

# Arrêter les conteneurs en conservant le volume de données mongo-data
docker compose down

# Redémarrer et vérifier l'API
docker compose up -d
curl http://localhost:5000/