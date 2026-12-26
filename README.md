# SkillPilot Day 15 — Full-Stack Deployment with AWS Elastic Beanstalk CLI

Full-stack Todo application (Node.js/Express + MongoDB backend, React + Nginx frontend) configured for automated deployment as **two separate AWS Elastic Beanstalk Docker environments** (`skillpilot-api` and `skillpilot-frontend`) with environment variables for `JWT_SECRET` and `MONGO_URI`/`DB_URI`.

## What Was Added in Day 15

- **Separate Elastic Beanstalk Docker configurations** for API and frontend:
  - `backend/.elasticbeanstalk/config.yml`, `backend/Dockerrun.aws.json`, `backend/.ebignore`, `backend/.ebextensions/01-environment.config`
  - `frontend/.elasticbeanstalk/config.yml`, `frontend/Dockerrun.aws.json`, `frontend/.ebignore`, `frontend/.ebextensions/01-environment.config`
- **Runtime API proxy configuration** in `frontend/Dockerfile` and `frontend/nginx.conf`:
  - Uses Nginx template substitution (`BACKEND_URL`) with `NGINX_ENVSUBST_FILTER=BACKEND_URL` so the frontend proxies `/api/` to the separate API EB environment without rebuilding (and defaults to `http://backend:5000` so `docker-compose.yml` still works unchanged).
- **`DB_URI` alias support** in `backend/src/config.js`:
  - Reads `MONGO_URI` or `DB_URI` (`process.env.MONGO_URI || process.env.DB_URI`).
- **Deployment automation script** (`scripts/deploy-eb.ps1`):
  - Supports `-Action create | update | setenv | status | verify`.
  - Auto-generates a strong 256-bit `JWT_SECRET` if one is not supplied.
  - Creates the API environment first, captures its CNAME, deploys the frontend environment pointing `BACKEND_URL` to it, and runs live health checks.

## Prerequisites

1. **AWS CLI v2** installed and configured with valid credentials:
   ```powershell
   aws configure
   aws sts get-caller-identity
   ```
2. **Elastic Beanstalk CLI (`awsebcli`)** installed:
   ```powershell
   pip install --user awsebcli
   eb --version
   ```
   > Note: If `eb` is not on your `PATH`, add your Python `Scripts` folder to `PATH` (for example, `python -c "import site; print(site.USER_BASE + '\\Scripts')"`). `scripts/deploy-eb.ps1` automatically detects `eb.exe` there.

## Quick Start (Automated Script)

### 1. Create both environments and deploy

```powershell
.\scripts\deploy-eb.ps1 -Action create `
  -Region us-east-1 `
  -JwtSecret "<your-strong-secret>" `
  -DbUri "mongodb+srv://<user>:<password>@<cluster>/skillpilot_todos"
```

If you omit `-JwtSecret`, the script generates a random 256-bit hex secret automatically.

### 2. Update environment variables later

```powershell
.\scripts\deploy-eb.ps1 -Action setenv `
  -JwtSecret "<new-secret>" `
  -DbUri "mongodb+srv://<user>:<password>@<cluster>/skillpilot_todos"
```

### 3. Deploy code updates

```powershell
.\scripts\deploy-eb.ps1 -Action update
```

### 4. Check status & verify live endpoints

```powershell
.\scripts\deploy-eb.ps1 -Action status
.\scripts\deploy-eb.ps1 -Action verify
```

## Manual EB CLI Commands

### Backend API (`backend/`)

```powershell
cd backend
eb create skillpilot-api-prod --region us-east-1 --instance_type t3.micro --single `
  --envvars "NODE_ENV=production,PORT=5000,JWT_SECRET=<your-secret>,MONGO_URI=<your-db-uri>,DB_URI=<your-db-uri>,CORS_ORIGIN=*"
eb status skillpilot-api-prod
```

### Frontend (`frontend/`)

```powershell
cd frontend
eb create skillpilot-frontend-prod --region us-east-1 --instance_type t3.micro --single `
  --envvars "BACKEND_URL=http://<api-env-cname>.elasticbeanstalk.com"
eb status skillpilot-frontend-prod
```

## Environment Variables

| Service | Variable | Required | Description |
| --- | --- | --- | --- |
| API | `JWT_SECRET` | Yes | Signing secret for JWT tokens (enforced in production) |
| API | `MONGO_URI` / `DB_URI` | Recommended | MongoDB connection URI (either name is supported) |
| API | `NODE_ENV` | Yes | Set to `production` |
| API | `PORT` | Yes | Express server port (`5000`) |
| API | `CORS_ORIGIN` | No | Allowed frontend origin(s) (defaults to `http://localhost:3000`) |
| API | `JWT_EXPIRES_IN` | No | Token lifetime (defaults to `1h`) |
| API | `DEMO_USERNAME` / `DEMO_PASSWORD` | No | Demo login credentials |
| Frontend | `BACKEND_URL` | Yes | Base URL of the separate API EB environment (used by Nginx `/api/` proxy) |

## Project Structure

```text
SkillPilot_15_Day/
├── backend/
│   ├── .ebextensions/
│   │   └── 01-environment.config
│   ├── .elasticbeanstalk/
│   │   └── config.yml
│   ├── .ebignore
│   ├── Dockerfile
│   ├── Dockerrun.aws.json
│   └── src/
├── frontend/
│   ├── .ebextensions/
│   │   └── 01-environment.config
│   ├── .elasticbeanstalk/
│   │   └── config.yml
│   ├── .ebignore
│   ├── Dockerfile
│   ├── Dockerrun.aws.json
│   ├── nginx.conf
│   └── src/
├── scripts/
│   └── deploy-eb.ps1
├── docker-compose.yml
└── README.md
```
