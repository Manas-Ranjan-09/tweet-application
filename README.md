# Antigravity - Production-Ready Social Media Application (Twitter/X Clone)

Antigravity is a high-performance, secure, responsive, and visually stunning social media application inspired by Twitter/X. Built following clean architecture guidelines, it splits responsibilities between a modular Django REST Framework backend and a highly polished React 19 frontend.

---

## Tech Stack

### Backend
* **Python 3.12+** & **Django 5.0+**
* **Django REST Framework (DRF)** for structured REST APIs
* **PostgreSQL** for relational data persistence
* **Redis** for Channels backing store and Celery Broker
* **Celery** & **Celery Beat** for background tasks (e.g. Scheduled Post publishing)
* **Django Channels (Daphne)** for real-time WebSocket communication
* **Simple JWT** for authentication tokens
* **Pytest** for backend testing suites
* **drf-spectacular** for OpenAPI/Swagger documentation

### Frontend
* **React 19** using **Vite** (JavaScript ES6+, strict no-TypeScript)
* **Tailwind CSS v4** for CSS styling
* **React Router DOM** for client routing
* **TanStack Query (React Query)** for server state caching and pagination
* **Axios** for API communication
* **React Hook Form** for form state validation
* **Framer Motion** for premium animations
* **Lucide React** for UI icons
* **React Hot Toast** for notifications alerts

---

## Folder Structure

```
tweet-app/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── entrypoint.sh
│   ├── config/             # Django root configuration
│   ├── apps/               # Modular Django Applications
│   │   ├── users/          # Custom User, Profiles, Follows, Blocks, Mutes
│   │   ├── tweets/         # Tweets, Replies, Likes, Bookmarks, Polls, Media
│   │   ├── notifications/  # Real-time WebSocket notifications
│   │   ├── messages/       # Real-time private direct messages
│   │   └── reports/        # Moderation Content reports & Admin dashboard
│   └── tests/              # Pytest test cases
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        ├── context/        # Global states (AuthContext, SocketContext)
        ├── components/     # UI elements (TweetComposer, TweetCard, Modal)
        ├── pages/          # Layout screens (Home, DM, Explore, Profile, Admin)
        ├── services/       # Network calls (Axios setup)
        └── utils/          # Formatting helpers
```

---

## Database ER Diagram

```mermaid
erDiagram
    User ||--o| Profile : "has"
    User ||--o{ Tweet : "author"
    User ||--o{ Follow : "follower/following"
    User ||--o{ Block : "blocker/blocked"
    User ||--o{ Like : "likes"
    User ||--o{ Bookmark : "bookmarks"
    User ||--o{ Message : "sender"
    User ||--o{ Notification : "recipient/sender"
    
    Tweet ||--o{ Like : "liked_by"
    Tweet ||--o{ Bookmark : "bookmarked_by"
    Tweet ||--o{ Reply : "replies"
    Tweet ||--o{ Media : "attaches"
    Tweet ||--o{ Poll : "contains"
    
    Conversation ||--o{ Message : "contains"
    Conversation ||--o{ User : "participants"
```

---

## Installation & Local Development

### Prerequisites
* Docker & Docker Compose
* Node.js v20+
* Python 3.12+

### Running with Docker Compose (Recommended)
1. Clone the repository and navigate to root directory.
2. Build and start the services:
   ```bash
   docker-compose up --build
   ```
3. Open your browser and navigate to `http://localhost`. The application proxy routes requests automatically:
   * Frontend: `http://localhost`
   * API Documentation (Swagger): `http://localhost/api/docs/`
   * Admin Panel: `http://localhost/admin/`

### Running Locally for Development

#### Backend Setup
1. Create a virtual environment and activate it:
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: .\venv\Scripts\activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Make migrations and migrate:
   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```
4. Start development ASGI server:
   ```bash
   python manage.py runserver
   ```

#### Frontend Setup
1. Navigate to frontend folder and install npm packages:
   ```bash
   cd frontend
   npm install
   ```
2. Start Vite development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:5173`. API and WebSockets requests are automatically proxied to the backend at port 8000.

---

## API Documentation

The Django REST API exposes Swagger interactive endpoints detailing standard parameters, JWT requirements, pagination filters, and response models.
* Swagger Docs Path: `/api/docs/`
* OpenAPI JSON Spec Path: `/api/schema/`

### Primary Endpoints
* **Auth**: `/api/v1/auth/`
  * `POST /register/` - Registration
  * `POST /login/` - Login
  * `POST /token/refresh/` - Refresh Access Token
  * `GET /me/` - Retrieve active user profile
* **Users & Relations**: `/api/v1/users/`
  * `POST /<username>/follow/` - Toggle follow status
  * `POST /<username>/block/` - Toggle block status
  * `POST /<username>/mute/` - Toggle mute status
  * `GET /suggested/` - Sidebar recommended accounts list
* **Tweets Feed**: `/api/v1/tweets/`
  * `GET /feed/` - Personalized Home Feed
  * `GET /explore/` - Trending popular posts feed
  * `POST /<id>/like/` - Toggle like
  * `POST /<id>/bookmark/` - Toggle bookmark
  * `POST /<id>/vote/` - Vote in pollchoice
  * `GET /search/?q=...` - Advanced search (Latest, Media, People)
* **Direct Messages**: `/api/v1/chats/`
  * `POST /` - Initiate chat thread
  * `GET /<id>/messages/` - Retrieve conversation history
* **Moderation Reports**: `/api/v1/reports/`
  * `POST /` - Submit report on a tweet/profile
  * `GET /analytics/` - System metrics card figures (Admin only)
  * `POST /<id>/suspend-user/` - Toggle user suspension status (Admin only)

---

## Deployment Guidelines

The Docker configuration is production-ready. You can deploy it seamlessly to cloud services:
1. **AWS ECS / DigitalOcean**: Deploy PostgreSQL (RDS) and Redis instances, then spin up Docker containers for `tweet_backend` and `tweet_frontend`.
2. **Nginx configuration**: The frontend stage uses Nginx configuration inside `/frontend/nginx.conf` which handles WebSocket headers properly, ensuring no real-time connections drop.

---

## Contributing Guide

1. Fork the repository.
2. Maintain PEP8 standards for python files.
3. Strict requirement: React frontend must only use JavaScript (ES6+), functional components, custom hooks, and Context API. Do **NOT** introduce TypeScript or Redux.
4. Write tests for new endpoints in `backend/tests/` and run `pytest`.
