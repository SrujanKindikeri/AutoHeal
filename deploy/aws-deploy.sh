#!/usr/bin/env bash
# ==============================================================================
# AutoHeal & MovieFlow - Automated AWS EC2 Provisioning & Deployment Script
# Target OS: Ubuntu 22.04 LTS / 24.04 LTS
# ==============================================================================

set -euo pipefail

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}================================================================${NC}"
echo -e "${BLUE}       AutoHeal & MovieFlow AWS Cloud Deployment Script        ${NC}"
echo -e "${BLUE}================================================================${NC}"

# 1. System Updates & Prerequisites
echo -e "\n${YELLOW}[1/6] Updating system packages...${NC}"
sudo apt-get update -y && sudo apt-get upgrade -y
sudo apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    gnupg \
    lsb-release \
    git \
    ufw \
    wget \
    jq

# 2. Install Docker & Docker Compose Plugin (Official Docker Repo)
echo -e "\n${YELLOW}[2/6] Verifying Docker Engine and Docker Compose...${NC}"
if ! command -v docker &> /dev/null; then
    echo "Installing Docker..."
    sudo install -m 0755 -d /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
    sudo chmod a+r /etc/apt/keyrings/docker.gpg
    echo \
      "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
      $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
      sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    sudo apt-get update -y
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    sudo systemctl enable docker
    sudo systemctl start docker
    sudo usermod -aG docker "$USER"
    echo -e "${GREEN}Docker installed successfully.${NC}"
else
    echo -e "${GREEN}Docker already installed.$(docker --version)${NC}"
fi

# 3. Environment Variable Preparation
echo -e "\n${YELLOW}[3/6] Setting up production environment variables...${NC}"
if [ ! -f .env ]; then
    if [ -f deploy/.env.production.example ]; then
        cp deploy/.env.production.example .env
        echo -e "${GREEN}Created .env from deploy/.env.production.example.${NC}"
    else
        echo -e "${RED}Warning: .env file missing. Please create .env before running.${NC}"
    fi

    # Auto-generate a secure random Django SECRET_KEY if default is found
    if grep -q "generate-a-strong-random" .env; then
        RANDOM_KEY=$(openssl rand -base64 36 | tr -dc 'a-zA-Z0-9!@#$%^&*()_+')
        sed -i "s/SECRET_KEY=generate-a-strong-random-50-character-secret-key-here/SECRET_KEY=$RANDOM_KEY/" .env
    fi

    # Auto-generate PostgreSQL password if default is found
    if grep -q "generate-a-secure-db-password-here" .env; then
        RANDOM_DB_PASS=$(openssl rand -hex 16)
        sed -i "s/POSTGRES_PASSWORD=generate-a-secure-db-password-here/POSTGRES_PASSWORD=$RANDOM_DB_PASS/" .env
    fi
fi

# 4. Configure Firewall (UFW)
echo -e "\n${YELLOW}[4/6] Configuring host firewall ports...${NC}"
sudo ufw allow OpenSSH || true
sudo ufw allow 80/tcp || true    # HTTP (MovieFlow web app)
sudo ufw allow 443/tcp || true   # HTTPS (SSL)
sudo ufw allow 6061/tcp || true  # AutoHeal SRE Central Dashboard
sudo ufw --force enable || true

# 5. Build and Launch Containers
echo -e "\n${YELLOW}[5/6] Building and starting all Docker Compose services...${NC}"
docker compose -f docker-compose.prod.yml down --remove-orphans || true
docker compose -f docker-compose.prod.yml build --parallel
docker compose -f docker-compose.prod.yml up -d

# 6. Verify Service Health
echo -e "\n${YELLOW}[6/6] Verifying service readiness...${NC}"
sleep 15
docker compose -f docker-compose.prod.yml ps

PUBLIC_IP=$(curl -s https://ifconfig.me || curl -s https://api.ipify.org || echo "YOUR-SERVER-IP")

echo -e "\n${GREEN}================================================================${NC}"
echo -e "${GREEN}               🎉 AWS DEPLOYMENT SUCCESSFUL!                    ${NC}"
echo -e "${GREEN}================================================================${NC}"
echo -e "1. ${BLUE}MovieFlow Web App:${NC}       http://${PUBLIC_IP}"
echo -e "2. ${BLUE}Central SRE Dashboard:${NC}   http://${PUBLIC_IP}:6061"
echo -e "3. ${BLUE}Backend REST API:${NC}        http://${PUBLIC_IP}/api/core/health/"
echo -e "4. ${BLUE}Prometheus Telemetry:${NC}    (Protected on internal network :9090)"
echo -e "5. ${BLUE}AutoHeal Engine API:${NC}     (Protected on internal network :5001)"
echo -e "\n${YELLOW}To view live logs:${NC}"
echo "  docker compose -f docker-compose.prod.yml logs -f"
echo -e "${GREEN}================================================================${NC}"
