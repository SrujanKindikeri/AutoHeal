# AWS Deployment Guide & Central Control Dashboard Manual

This guide provides end-to-end instructions for deploying **AutoHeal & MovieFlow** to Amazon Web Services (AWS) and operating the **AutoHeal SRE Central Control Dashboard (`int333_dashboard`)**.

---

## 📋 Table of Contents
1. [AWS Architecture Overview](#1-aws-architecture-overview)
2. [AWS Infrastructure Prerequisites](#2-aws-infrastructure-prerequisites)
3. [One-Click Automated Deployment](#3-one-click-automated-deployment)
4. [Manual Step-by-Step Deployment](#4-manual-step-by-step-deployment)
5. [How to Run & Operate the Central Dashboard](#5-how-to-run--operate-the-central-dashboard)
6. [SSL/TLS Domain Configuration (Let's Encrypt)](#6-ssltls-domain-configuration-lets-encrypt)
7. [Maintenance & Troubleshooting Commands](#7-maintenance--troubleshooting-commands)

---

## 1. AWS Architecture Overview

In production on AWS, all application components, microservices, databases, and monitoring telemetry run within an isolated Docker network behind a hardened Nginx reverse proxy.

```
                          [ Internet / User Browsers ]
                                       │
                      ┌────────────────┴────────────────┐
                      │                                 │
                 Port 80 / 443                      Port 6061
              (MovieFlow Web App)             (AutoHeal SRE Dashboard)
                      │                                 │
                      ▼                                 ▼
             ┌──────────────────────────────────────────────────┐
             │               Nginx Reverse Proxy                │
             │           (SSL Termination & Security)           │
             └──────┬──────────────────────┬────────────────────┘
                    │                      │
        ┌───────────┴──────────┐   ┌───────┴──────────┐
        │                      │   │                  │
        ▼                      ▼   ▼                  ▼
┌──────────────┐     ┌──────────────┐      ┌─────────────────────┐
│   frontend   │     │   backend    │      │      dashboard      │
│  Next.js 14  │     │ Daphne ASGI  │      │  int333_dashboard   │
│  (Port 3000) │     │ (Port 8000)  │      │     (Port 6061)     │
└──────────────┘     └──────┬───────┘      └──────────┬──────────┘
                            │                         │
            ┌───────────────┼──────────────┐          │
            ▼               ▼              ▼          │
     ┌────────────┐  ┌─────────────┐ ┌──────────┐     │
     │  postgres  │  │    redis    │ │ autoheal │◄────┤ (API :5001)
     │ (Port 5432)│  │ (Port 6379) │ │  Daemon  │     │
     └────────────┘  └─────────────┘ └────┬─────┘     │
                                          │           │
                 ┌────────────────────────┴───────────┤
                 ▼                                    ▼
       ┌───────────────────┐               ┌─────────────────────┐
       │   Alertmanager    │◄──────────────┤     Prometheus      │
       │    (Port 9093)    │               │  TSDB (Port 9090)   │
       └───────────────────┘               └──────────┬──────────┘
                                                      │
                                           ┌──────────┴──────────┐
                                           ▼                     ▼
                                    ┌─────────────┐       ┌─────────────┐
                                    │node-exporter│       │  cadvisor   │
                                    │ (Port 9100) │       │ (Port 8080) │
                                    └─────────────┘       └─────────────┘
```

---

## 2. AWS Infrastructure Prerequisites

### 2.1 Recommended EC2 Instance
- **Instance Type:** `t3.medium` (2 vCPU, 4GB RAM) or `t3.large` (2 vCPU, 8GB RAM).
- **Storage:** 25GB+ General Purpose SSD (`gp3`).
- **Operating System:** Ubuntu 22.04 LTS or Ubuntu 24.04 LTS (64-bit x86).
- **Elastic IP:** Recommended so your public IP address remains static across reboots.

### 2.2 AWS Security Group Configuration
In the AWS EC2 Management Console, configure your instance's **Inbound Security Group Rules**:

| Type | Port Range | Protocol | Source | Description |
|:---|:---|:---|:---|:---|
| **SSH** | `22` | TCP | `My IP` (Recommended) | Secure terminal management |
| **HTTP** | `80` | TCP | `0.0.0.0/0` | MovieFlow Web App & API |
| **HTTPS** | `443` | TCP | `0.0.0.0/0` | SSL encrypted traffic |
| **Custom TCP** | `6061` | TCP | `My IP` or `0.0.0.0/0` | **AutoHeal SRE Central Dashboard** |

> [!TIP]
> For production environments, restrict inbound traffic on port `6061` to your team's IP address or corporate VPN CIDR. This prevents unauthorized users from inspecting your server's telemetry.

---

## 3. One-Click Automated Deployment

We have created an automated deployment script that installs Docker, generates secure encryption keys, configures firewall rules, and starts the entire application stack:

```bash
# 1. Connect to your EC2 instance via SSH
ssh -i your-key.pem ubuntu@<YOUR_EC2_PUBLIC_IP>

# 2. Clone the repository
git clone https://github.com/SrujanKindikeri/AutoHeal.git
cd AutoHeal

# 3. Make the deployment script executable and run it
chmod +x deploy/aws-deploy.sh
./deploy/aws-deploy.sh
```

The script will automatically:
1. Update Ubuntu packages and install Docker + Docker Compose.
2. Initialize `.env` with a 50-character random `SECRET_KEY` and PostgreSQL password.
3. Open firewall ports `80`, `443`, and `6061`.
4. Build and start all 10 containers in parallel.
5. Print your live application URLs.

---

## 4. Manual Step-by-Step Deployment

If you prefer to configure and launch services manually:

### Step 1: Install Docker on Ubuntu
```bash
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
```

### Step 2: Configure Environment Variables
```bash
cp deploy/.env.production.example .env
nano .env
```
Ensure you set:
- `SECRET_KEY`: Random 50+ character string.
- `FRONTEND_URL`: `http://<YOUR_EC2_PUBLIC_IP>` (or `https://yourdomain.com`).
- `EMAIL_HOST_USER` & `EMAIL_HOST_PASSWORD`: Your Gmail address and 16-character App Password.
- `POSTGRES_PASSWORD`: A strong database password.

### Step 3: Build & Launch with Docker Compose
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Step 4: Verify Running Services
```bash
docker compose -f docker-compose.prod.yml ps
```
You should see all containers reported as `Up (healthy)`.

---

## 5. How to Run & Operate the Central Dashboard

The **AutoHeal SRE Central Control Dashboard (`int333_dashboard`)** is an observability control plane built with Next.js 14, TypeScript, Tailwind CSS, and Recharts.

### 5.1 Method A: Running via Docker Compose (Recommended)
The dashboard is containerized and managed directly by `docker-compose.prod.yml`:

```bash
# Start or restart only the dashboard container:
docker compose -f docker-compose.prod.yml restart dashboard

# View live dashboard logs in real time:
docker compose -f docker-compose.prod.yml logs -f dashboard

# Check dashboard health and status:
docker compose -f docker-compose.prod.yml ps dashboard
```

### 5.2 Method B: Running Standalone on the Host (via PM2)
If you wish to run the central dashboard as a standalone Node.js process outside Docker:

```bash
# 1. Install Node.js 20 & PM2
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2

# 2. Navigate to dashboard directory
cd int333_dashboard

# 3. Install dependencies and build production assets
npm install
npm run build

# 4. Start the dashboard with environment overrides
AUTOHEAL_URL="http://localhost:5001" \
PROMETHEUS_URL="http://localhost:9090" \
ALERTMANAGER_URL="http://localhost:9093" \
PORT=6061 \
pm2 start npm --name "autoheal-dashboard" -- run start

# 5. Enable auto-start on EC2 system reboot
pm2 startup
pm2 save
```

### 5.3 Accessing the Central Dashboard
Open your web browser and navigate to:
```
http://<YOUR_EC2_PUBLIC_IP>:6061
```
*(or `https://dashboard.yourdomain.com` if using SSL)*

---

### 5.4 Central Dashboard Features & Navigation Guide

When you open the dashboard, you will have access to the following SRE views:

#### 1. Overview Dashboard (`/`)
- **System Health Status**: Real-time connectivity badges for the AutoHeal Daemon, Prometheus TSDB, and Alertmanager.
- **Incident Summary**: Active incidents counter, automated recovery success rate, and mean time to recovery (MTTR).
- **Core Telemetry Sparklines**: Visual graphs of cluster CPU, memory, and API response latencies.

#### 2. Incidents & Remediation Dossiers (`/incidents`)
- **Audit Log**: Chronological timeline of all triggered infrastructure failures.
- **Decision Dossiers**: Detailed breakdown showing incident severity, root-cause detection, and the automated Ansible recovery playbook executed.
- **Incident Status**: Tracks whether each incident was resolved autonomously (`RESOLVED`) or escalated.

#### 3. Live Alerts (`/alerts`)
- **Alertmanager Alarms**: Active firing alerts across the cluster.
- **Prometheus Rule Definitions**: Pre-configured alert rules (e.g. `BackendHighLatency`, `PostgreSQLDown`, `HighContainerMemoryUsage`).

#### 4. Infrastructure Telemetry (`/infrastructure`)
- **Host Metrics**: Real-time CPU, RAM, and disk utilization provided by `node-exporter`.
- **Container Cgroups**: Per-container CPU and memory usage graphs streamed from `cAdvisor` (`movieflow_backend`, `movieflow_frontend`, `movieflow_postgres`, etc.).

#### 5. AutoHeal Safety Gates (`/autoheal`)
- **Execution Mode**: Shows whether AutoHeal is running in `DRY_RUN` or `LIVE` remediation mode.
- **Cooldown Timers**: Active cooldown locks per container preventing cascading restart loops.

#### 6. Prometheus Scrape Targets (`/monitoring`)
- Inspect scrape targets, endpoint health, and scrape latency across all 8 internal monitoring jobs.

---

## 6. SSL/TLS Domain Configuration (Let's Encrypt)

To serve MovieFlow and the Central Dashboard over secure `https://`:

### Step 1: Point Your DNS Records in Route 53 or Cloudflare
Create two `A` records pointing to your EC2 Elastic IP:
- `movieflow.yourdomain.com` ➔ `<YOUR_EC2_PUBLIC_IP>`
- `dashboard.yourdomain.com` ➔ `<YOUR_EC2_PUBLIC_IP>`

### Step 2: Install Certbot
```bash
sudo apt-get install -y certbot python3-certbot-nginx
```

### Step 3: Obtain SSL Certificate
```bash
sudo certbot certonly --standalone -d movieflow.yourdomain.com -d dashboard.yourdomain.com
```

### Step 4: Mount Certificates into Nginx
Add SSL certificates to `docker-compose.prod.yml` under `nginx`:
```yaml
    volumes:
      - /etc/letsencrypt:/etc/letsencrypt:ro
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
```
Reload Nginx:
```bash
docker compose -f docker-compose.prod.yml restart nginx
```

---

## 7. Maintenance & Troubleshooting Commands

### View Logs for Any Service
```bash
# View backend logs (Django & Daphne ASGI)
docker compose -f docker-compose.prod.yml logs -f backend

# View frontend logs (Next.js)
docker compose -f docker-compose.prod.yml logs -f frontend

# View central dashboard logs
docker compose -f docker-compose.prod.yml logs -f dashboard

# View self-healing daemon logs
docker compose -f docker-compose.prod.yml logs -f autoheal
```

### Database Backup & Restore
```bash
# Backup PostgreSQL database
docker exec -t movieflow_postgres pg_dump -U movieflow_user movieflow_db > backup_$(date +%F).sql

# Restore PostgreSQL database
cat backup.sql | docker exec -i movieflow_postgres psql -U movieflow_user -d movieflow_db
```

### Updating to the Latest Code
```bash
git pull origin main
docker compose -f docker-compose.prod.yml up -d --build
```
