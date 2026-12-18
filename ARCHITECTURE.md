email :- admin@remoteconnect.local
pass :- Admin@123
Role :- super_admin
 admin@remoteconnect.local / Admin@123

 For Windows Users                                                                                           
   
  After cloning the project on Windows, run:                                                                  
                                                            
  # Backend
  cd backend  
  npm install
  copy .env.example 
  env 
  npm start                                                 

  # Frontend
  cd frontend
  npm install
  npm start

  # Desktop (optional)                                                                                        
  cd desktop
  npm install
  npm run dev  

# RemoteDesk Pro -- System Architecture Blueprint

**Version:** 2.0.0
**Last Updated:** 2026-04-07
**Status:** Developer Reference -- Production Architecture
**Authors:** Platform Architecture Team

---

## Table of Contents

1. [System Architecture Overview](#1-system-architecture-overview)
2. [Technology Stack Details](#2-technology-stack-details)
3. [Database Schema](#3-database-schema)
4. [WebRTC Architecture](#4-webrtc-architecture)
5. [Remote Control System](#5-remote-control-system)
6. [Meeting System](#6-meeting-system)
7. [Security Architecture](#7-security-architecture)
8. [File Transfer System](#8-file-transfer-system)
9. [AI/ML Features](#9-aiml-features)
10. [API Design](#10-api-design)
11. [Performance Optimization](#11-performance-optimization)
12. [Development Roadmap](#12-development-roadmap)
13. [Known Challenges & Solutions](#13-known-challenges--solutions)
14. [Quick Start -- How to Run](#14-quick-start----how-to-run)

---

## 14. Quick Start -- How to Run

### Project Directory Structure

```
/var/www/Shopify/pro/tool/
├── ARCHITECTURE.md              # This file -- full system blueprint
├── docker-compose.yml           # Docker Compose for all services
├── .gitignore
│
├── backend/                     # Node.js + Express.js API server
│   ├── package.json
│   ├── Dockerfile
│   ├── .env.example             # Environment config template
│   ├── db/migrations/
│   │   └── 001_initial_schema.sql
│   └── src/
│       ├── server.js            # Main entry point
│       ├── config/
│       │   ├── database.js      # MySQL connection pool
│       │   └── redis.js         # Redis client + cache helpers
│       ├── middleware/
│       │   ├── auth.js          # JWT + MFA authentication
│       │   └── rbac.js          # Role-based access control
│       ├── routes/
│       │   ├── auth.routes.js   # /api/auth/*
│       │   ├── session.routes.js # /api/sessions/*
│       │   ├── meeting.routes.js # /api/meetings/*
│       │   └── file.routes.js   # /api/files/*
│       ├── services/
│       │   ├── signaling.service.js    # WebRTC signaling (Socket.IO)
│       │   ├── encryption.service.js   # AES-256-GCM + X25519 ECDH
│       │   └── file-transfer.service.js # Chunked upload with resume
│       └── models/
│           ├── user.model.js
│           ├── session.model.js
│           └── meeting.model.js
│
├── frontend/                    # React.js SPA
│   ├── package.json
│   ├── Dockerfile
│   ├── tailwind.config.js
│   └── src/
│       ├── index.js             # Entry point
│       ├── index.css            # Tailwind + custom styles
│       ├── App.jsx              # Router + protected routes
│       ├── config/api.js        # Axios with token auto-refresh
│       ├── store/
│       │   ├── authStore.js     # Auth state (Zustand)
│       │   ├── sessionStore.js  # Remote session state
│       │   └── meetingStore.js  # Meeting state
│       ├── pages/
│       │   ├── Dashboard.jsx    # Main dashboard
│       │   ├── Login.jsx        # Login + MFA
│       │   ├── Register.jsx     # Registration
│       │   ├── RemoteSession.jsx # Remote desktop viewer
│       │   ├── Meeting.jsx      # Video conferencing room
│       │   └── FileManager.jsx  # File upload/download
│       ├── components/
│       │   ├── Layout/Header.jsx
│       │   ├── Layout/Sidebar.jsx
│       │   ├── Meeting/VideoGrid.jsx    # Video tile grid
│       │   ├── Meeting/ChatPanel.jsx    # Real-time chat
│       │   ├── Meeting/Whiteboard.jsx   # Collaborative drawing
│       │   ├── Remote/RemoteCanvas.jsx  # Remote desktop display
│       │   └── Remote/Toolbar.jsx       # Session controls
│       ├── hooks/
│       │   ├── useSocket.js     # Socket.IO hook
│       │   └── useWebRTC.js     # WebRTC peer connection hook
│       └── services/
│           ├── remoteControl.js # Remote control client logic
│           └── encryption.js    # Client-side E2E encryption
│
├── desktop/                     # Electron desktop app
│   ├── package.json             # electron-builder (Win/Mac/Linux)
│   └── src/
│       ├── main.js              # Main process + IPC + system tray
│       ├── preload.js           # Secure context bridge
│       └── screen-capture.js    # Screen capture service
│
└── infrastructure/
    ├── nginx.conf               # Reverse proxy + SSL + WebSocket
    └── turnserver.conf          # coturn TURN server config
```

### Option 1: Run Everything with Docker (Recommended)

```bash
# Navigate to project root
cd /var/www/Shopify/pro/tool

# Start all services (MySQL, Redis, TURN server, Nginx, Backend, Frontend)
docker-compose up -d

# Check status
docker-compose ps

# View backend logs
docker-compose logs -f backend

# View frontend logs
docker-compose logs -f frontend

# Stop all services
docker-compose down

# Stop and remove volumes (reset database)
docker-compose down -v
```

**Services will be available at:**

| Service    | URL                          | Description                     |
|------------|------------------------------|---------------------------------|
| Frontend   | http://localhost:3000        | React web app                   |
| Backend    | http://localhost:3001        | API + WebSocket server          |
| MySQL      | localhost:3306               | Database (user: root)         |
| Redis      | localhost:6379               | Cache + session store           |
| TURN       | localhost:3478               | WebRTC relay server             |
| Nginx      | http://localhost:80          | Reverse proxy (prod)            |

### Option 2: Run Services Manually (Development)

#### Step 1: Setup MySQL Database

```bash
# Login to MySQL
mysql -u root -p''

# Create database
CREATE DATABASE remoteconnect CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# Run migration
mysql -u root -p'' remoteconnect < /var/www/Shopify/pro/tool/backend/db/migrations/001_initial_schema.sql

# Verify tables
mysql -u root -p'' remoteconnect -e "SHOW TABLES;"
```

#### Step 2: Start Redis

```bash
# If Redis is installed locally
redis-server

# Or with Docker only
docker run -d --name remoteconnect-redis -p 6379:6379 redis:7-alpine
```

#### Step 3: Start Backend

```bash
cd /var/www/Shopify/pro/tool/backend

# Install dependencies
npm install

# Copy and configure environment file
cp .env.example .env
# Edit .env if needed -- defaults are pre-configured with your credentials:
#   DB_USER=root
#   DB_PASSWORD=

# Start in development mode (with auto-reload)
npm run dev

# Or start in production mode
npm start
```

**Backend will run at:** http://localhost:3001
**Health check:** http://localhost:3001/health

#### Step 4: Start Frontend

```bash
cd /var/www/Shopify/pro/tool/frontend

# Install dependencies
npm install

# Start development server
npm start
```

**Frontend will run at:** http://localhost:3000

#### Step 5: Start Electron Desktop App (Optional)

```bash
cd /var/www/Shopify/pro/tool/desktop

# Install dependencies (includes native modules)
npm install

# Start in development mode
npm run dev

# Build for distribution
npm run build          # Current platform
npm run build:win      # Windows (.exe)
npm run build:mac      # macOS (.dmg)
npm run build:linux    # Linux (.AppImage, .deb)
```

### Option 3: Start TURN Server (for WebRTC NAT traversal)

```bash
# With Docker
docker run -d \
  --name remoteconnect-turn \
  -p 3478:3478 \
  -p 3478:3478/udp \
  -p 5349:5349 \
  -v /var/www/Shopify/pro/tool/infrastructure/turnserver.conf:/etc/coturn/turnserver.conf \
  coturn/coturn:latest

# Or install coturn locally
sudo apt install coturn
sudo cp /var/www/Shopify/pro/tool/infrastructure/turnserver.conf /etc/turnserver.conf
sudo systemctl start coturn
```

### API Endpoints Quick Reference

```
POST   /api/auth/register       # Create account
POST   /api/auth/login          # Login (returns JWT)
POST   /api/auth/mfa/setup      # Setup MFA (returns QR code)
POST   /api/auth/mfa/verify     # Verify MFA code
POST   /api/auth/refresh        # Refresh access token
POST   /api/auth/logout         # Logout + blacklist token

POST   /api/sessions            # Create remote session
POST   /api/sessions/join       # Join via access code
GET    /api/sessions             # List sessions
GET    /api/sessions/:id         # Session details
POST   /api/sessions/:id/end    # End session

POST   /api/meetings            # Create meeting
POST   /api/meetings/join       # Join meeting
GET    /api/meetings             # List meetings
GET    /api/meetings/:id         # Meeting details
POST   /api/meetings/:id/end    # End meeting
POST   /api/meetings/:id/recording  # Start/stop recording

POST   /api/files/upload        # Upload file
POST   /api/files/upload/chunk  # Upload chunk (resumable)
GET    /api/files/:id/download  # Download file (supports Range)
GET    /api/files               # List files
DELETE /api/files/:id           # Delete file
```

### WebSocket Events (Socket.IO)

```
Connect:   ws://localhost:3001 with auth: { token: "JWT" }

# Remote Control
session:create          # Host creates session
session:join            # Client joins session
session:offer/answer    # WebRTC signaling
session:ice-candidate   # ICE candidate exchange
session:input           # Keyboard/mouse events
session:clipboard       # Clipboard sync
session:quality         # Quality change
session:end             # End session

# Meetings
meeting:join            # Join meeting room
meeting:offer/answer    # WebRTC signaling
meeting:ice-candidate   # ICE exchange
meeting:media-state     # Mute/camera toggle
meeting:screen-share    # Screen share start/stop
meeting:leave           # Leave meeting

# Chat & Whiteboard
chat:message            # Send/receive chat
whiteboard:draw         # Drawing data
whiteboard:clear        # Clear canvas
```

### Environment Variables

All configuration is in `backend/.env.example`. Key variables:

```env
# Server
PORT=3001

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=remoteconnect

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=<your-secret-min-32-chars>
JWT_REFRESH_SECRET=<your-refresh-secret>

# TURN Server
TURN_SERVER_URL=turn:localhost:3478
TURN_USERNAME=remoteconnect
TURN_PASSWORD=turnpassword

# Frontend (in frontend/.env or REACT_APP_ prefix)
REACT_APP_API_URL=http://localhost:3001
REACT_APP_WS_URL=ws://localhost:3001
```

---

## 1. System Architecture Overview

### 1.1 High-Level Architecture Diagram

```
+=============================================================================================+
|                                     CLIENT TIER                                             |
|                                                                                             |
|  +-------------------+   +--------------------+   +---------------------+                   |
|  |   Electron App    |   |   React Web App    |   |  React Native App   |                   |
|  |  (Win/Mac/Linux)  |   |  (Browser Client)  |   |   (iOS / Android)   |                   |
|  |                   |   |                    |   |                     |                   |
|  | +---------------+ |   | +----------------+ |   | +-----------------+ |                   |
|  | | React UI      | |   | | React UI       | |   | | React Native UI| |                   |
|  | +---------------+ |   | +----------------+ |   | +-----------------+ |                   |
|  | | WebRTC Engine | |   | | WebRTC Engine  | |   | | WebRTC Engine  | |                   |
|  | +---------------+ |   | +----------------+ |   | +-----------------+ |                   |
|  | | Native Bridge | |   |                    |   | | Native Bridge  | |                   |
|  | | (Screen Cap,  | |   |                    |   | |                | |                   |
|  | |  Input Inject)| |   |                    |   | |                | |                   |
|  | +---------------+ |   +--------------------+   +---------------------+                   |
|  +-------------------+                                                                      |
+=============================================================================================+
            |  HTTPS/WSS           |  HTTPS/WSS              |  HTTPS/WSS
            v                      v                          v
+=============================================================================================+
|                                  EDGE / GATEWAY TIER                                        |
|                                                                                             |
|  +-------------------+   +--------------------+   +---------------------+                   |
|  |   CloudFlare CDN  |   |  AWS CloudFront    |   |   Nginx Ingress     |                   |
|  |   (Static Assets) |   |  (Media/Record.)   |   |   (API Gateway)     |                   |
|  +-------------------+   +--------------------+   +---------------------+                   |
|                                                          |                                  |
|                                     +--------------------+--------------------+              |
|                                     |         Kong API Gateway               |              |
|                                     |  - Rate Limiting  - Auth Validation    |              |
|                                     |  - Request Routing - Load Balancing    |              |
|                                     +--------------------+--------------------+              |
+=============================================================================================+
            |                          |                          |
            v                          v                          v
+=============================================================================================+
|                                 APPLICATION TIER                                            |
|                                                                                             |
|  +------------------+ +------------------+ +------------------+ +------------------+        |
|  |   Auth Service   | | Session Service  | | Meeting Service  | | Device Service   |        |
|  |   (Port 3001)    | | (Port 3002)      | | (Port 3003)      | | (Port 3004)      |        |
|  |                  | |                  | |                  | |                  |        |
|  | - JWT Issue/Val  | | - Session CRUD   | | - Room Mgmt     | | - Device Reg     |        |
|  | - MFA/TOTP       | | - State Machine  | | - Participant   | | - Health Check   |        |
|  | - SSO/SAML       | | - Reconnection   | | - Recording Ctl | | - Wake-on-LAN    |        |
|  | - OAuth2 Flows   | | - Timeout Mgmt   | | - Chat Relay    | | - Config Sync    |        |
|  +------------------+ +------------------+ +------------------+ +------------------+        |
|                                                                                             |
|  +------------------+ +------------------+ +------------------+ +------------------+        |
|  | File Transfer Svc| | Recording Svc    | | Notification Svc | | Analytics Svc    |        |
|  | (Port 3005)      | | (Port 3006)      | | (Port 3007)      | | (Port 3008)      |        |
|  |                  | |                  | |                  | |                  |        |
|  | - Chunked Upload | | - FFmpeg Pipeline| | - Push Notifs    | | - Usage Metrics  |        |
|  | - Resume Logic   | | - S3 Storage     | | - Email (SES)    | | - Conn Quality   |        |
|  | - Integrity Chk  | | - Transcoding    | | - In-App Alerts  | | - User Behavior  |        |
|  | - Encryption     | | - Thumbnail Gen  | | - WebSocket Push | | - Billing Data   |        |
|  +------------------+ +------------------+ +------------------+ +------------------+        |
|                                                                                             |
|  +------------------+ +------------------+ +------------------+                             |
|  | Signaling Server | | AI/ML Service    | | Billing Service  |                             |
|  | (Port 3009)      | | (Port 3010)      | | (Port 3011)      |                             |
|  |                  | |                  | |                  |                             |
|  | - WebSocket Hub  | | - Transcription  | | - Stripe Integr  |                             |
|  | - SDP Exchange   | | - Summaries      | | - Usage Tracking |                             |
|  | - ICE Candidate  | | - Latency Pred   | | - Invoice Gen    |                             |
|  | - Room Routing   | | - Anomaly Detect | | - Plan Mgmt      |                             |
|  +------------------+ +------------------+ +------------------+                             |
+=============================================================================================+
            |                          |                          |
            v                          v                          v
+=============================================================================================+
|                                  MEDIA TIER                                                 |
|                                                                                             |
|  +--------------------------------------+   +--------------------------------------+        |
|  |       SFU Cluster (mediasoup)        |   |      TURN Server Cluster (coturn)    |        |
|  |                                      |   |                                      |        |
|  | +----------+ +----------+ +--------+ |   | +----------+ +----------+ +--------+ |        |
|  | | Worker 1 | | Worker 2 | | Wrk N  | |   | | Region 1 | | Region 2 | | Rgn N  | |        |
|  | | (Router) | | (Router) | |(Router)| |   | | us-east  | | eu-west  | | ap-se  | |        |
|  | +----------+ +----------+ +--------+ |   | +----------+ +----------+ +--------+ |        |
|  +--------------------------------------+   +--------------------------------------+        |
|                                                                                             |
|  +--------------------------------------+                                                   |
|  |       STUN Servers (coturn)          |                                                   |
|  |  stun1.remotedesk.io:3478           |                                                   |
|  |  stun2.remotedesk.io:3478           |                                                   |
|  +--------------------------------------+                                                   |
+=============================================================================================+
            |                          |                          |
            v                          v                          v
+=============================================================================================+
|                                   DATA TIER                                                 |
|                                                                                             |
|  +------------------+ +------------------+ +------------------+ +------------------+        |
|  | MySQL Cluster    | | Redis Cluster    | | S3 / MinIO       | | Elasticsearch    |        |
|  | (Primary + Read  | | (Sentinel HA)    | | (Object Storage) | | (Logs & Search)  |        |
|  |  Replicas)       | |                  | |                  | |                  |        |
|  |                  | | - Session Cache  | | - Recordings     | | - Audit Logs     |        |
|  | - User Data      | | - Presence       | | - File Transfers | | - Full-Text Srch |        |
|  | - Sessions       | | - Rate Limits    | | - Thumbnails     | | - Analytics      |        |
|  | - Audit Logs     | | - Pub/Sub        | | - Backups        | | - Metrics        |        |
|  | - Subscriptions  | | - Token Blacklst | |                  | |                  |        |
|  +------------------+ +------------------+ +------------------+ +------------------+        |
|                                                                                             |
|  +------------------+ +------------------+                                                  |
|  | RabbitMQ         | | InfluxDB         |                                                  |
|  | (Message Queue)  | | (Time-Series)    |                                                  |
|  |                  | |                  |                                                  |
|  | - Task Queues    | | - Conn Metrics   |                                                  |
|  | - Event Bus      | | - Bandwidth      |                                                  |
|  | - Dead Letters   | | - Latency        |                                                  |
|  +------------------+ +------------------+                                                  |
+=============================================================================================+
```

### 1.2 Microservices Breakdown

Each service is independently deployable, owns its data, and communicates via REST/gRPC internally and WebSocket/HTTP externally.

| Service | Responsibility | Port | Protocol | Scaling |
|---------|---------------|------|----------|---------|
| `auth-service` | Authentication, authorization, token management | 3001 | HTTP/gRPC | Horizontal (stateless) |
| `session-service` | Remote control and meeting session lifecycle | 3002 | HTTP/WS | Horizontal with sticky sessions |
| `meeting-service` | Meeting room management, participant tracking | 3003 | HTTP/WS | Horizontal |
| `device-service` | Device registration, health monitoring | 3004 | HTTP/gRPC | Horizontal |
| `file-transfer-service` | Chunked file upload/download | 3005 | HTTP/WS | Horizontal |
| `recording-service` | Recording pipeline, transcoding | 3006 | HTTP/gRPC | Vertical (CPU-bound) |
| `notification-service` | Push, email, in-app notifications | 3007 | HTTP/gRPC | Horizontal |
| `analytics-service` | Usage metrics, connection quality | 3008 | HTTP/gRPC | Horizontal |
| `signaling-service` | WebRTC signaling, SDP/ICE exchange | 3009 | WS | Horizontal with Redis Pub/Sub |
| `ai-ml-service` | Transcription, summaries, predictions | 3010 | HTTP/gRPC | GPU-accelerated vertical |
| `billing-service` | Stripe integration, usage-based billing | 3011 | HTTP | Horizontal |

### 1.3 Frontend-Backend Communication Patterns

```
Pattern 1: REST API (CRUD operations)
  Client --HTTPS--> Kong Gateway --HTTP--> Microservice --MySQL/Redis--> Response
  Used for: User management, device registration, session history

Pattern 2: WebSocket (Real-time bidirectional)
  Client --WSS--> Kong Gateway --WS--> Signaling/Session Service
  Used for: Chat, presence, signaling, notifications, session state

Pattern 3: WebRTC (Media streams)
  Client --DTLS/SRTP--> SFU (mediasoup) or TURN Server
  Used for: Video/audio, screen share, remote control frames

Pattern 4: Server-Sent Events (One-way real-time)
  Client --HTTPS--> Service --SSE--> Client
  Used for: Progress updates, file transfer status, analytics dashboards

Pattern 5: gRPC (Inter-service)
  Service A --gRPC--> Service B
  Used for: Internal service-to-service communication
```

### 1.4 WebRTC Topology Decision Matrix

```
+------------------+---------------------------+-------------------------------+
|    Scenario      |     Topology              |     Rationale                 |
+------------------+---------------------------+-------------------------------+
| Remote Control   | P2P (Direct)              | Lowest latency, 1:1 only     |
| 1:1 Call         | P2P (Direct)              | No server overhead needed    |
| 2-5 Participants | SFU (mediasoup)           | Balanced CPU/bandwidth       |
| 6-49 Participants| SFU (mediasoup)           | Server-side bandwidth mgmt   |
| 50-500 Viewers   | SFU + Simulcast           | Adaptive quality per viewer  |
| 500+ Viewers     | SFU -> RTMP -> CDN        | HLS/DASH for massive scale   |
| P2P Fails (NAT)  | TURN Relay Fallback       | Guaranteed connectivity      |
+------------------+---------------------------+-------------------------------+
```

```
P2P Topology (Remote Control):

  +----------+                    +----------+
  | Client A | <-- DTLS/SRTP --> | Client B |
  | (Viewer) |    Direct P2P     | (Host)   |
  +----------+                    +----------+
       |                               |
       +---- Signaling via WSS --------+
                    |
            +---------------+
            |  Signaling    |
            |  Server       |
            +---------------+

SFU Topology (Meetings):

  +----------+       +----------+       +----------+
  | Client A |       | Client B |       | Client C |
  +-----+----+       +-----+----+       +-----+----+
        |                   |                   |
        |   DTLS/SRTP       |   DTLS/SRTP       |   DTLS/SRTP
        |                   |                   |
        v                   v                   v
  +---------------------------------------------------+
  |               SFU (mediasoup)                      |
  |                                                    |
  |  +-----------+  +-----------+  +-----------+       |
  |  | Router 1  |  | Router 2  |  | Router N  |       |
  |  | (Room X)  |  | (Room Y)  |  | (Room Z)  |       |
  |  +-----------+  +-----------+  +-----------+       |
  +---------------------------------------------------+
```

---

## 2. Technology Stack Details

### 2.1 Frontend Stack

#### Electron Desktop Application (Windows/macOS/Linux)

```javascript
// electron/main.js -- Main process entry point
const { app, BrowserWindow, desktopCapturer, ipcMain, screen } = require('electron');
const path = require('path');
const { NativeInputInjector } = require('./native/input-injector');
const { ScreenCaptureEngine } = require('./native/screen-capture');

class RemoteDeskApp {
  constructor() {
    this.mainWindow = null;
    this.captureEngine = null;
    this.inputInjector = null;
    this.tray = null;
  }

  async initialize() {
    await app.whenReady();
    this.createMainWindow();
    this.registerIpcHandlers();
    this.initializeNativeModules();
    this.createSystemTray();
  }

  createMainWindow() {
    this.mainWindow = new BrowserWindow({
      width: 1280,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false, // Required for native module access
      },
      titleBarStyle: 'hiddenInset',
      frame: process.platform !== 'darwin',
    });

    const startUrl = process.env.ELECTRON_DEV_URL || `file://${path.join(__dirname, '../build/index.html')}`;
    this.mainWindow.loadURL(startUrl);
  }

  registerIpcHandlers() {
    // Screen capture source enumeration
    ipcMain.handle('get-capture-sources', async () => {
      const sources = await desktopCapturer.getSources({
        types: ['screen', 'window'],
        thumbnailSize: { width: 320, height: 180 },
        fetchWindowIcons: true,
      });
      return sources.map(source => ({
        id: source.id,
        name: source.name,
        thumbnail: source.thumbnail.toDataURL(),
        icon: source.appIcon?.toDataURL() || null,
        display_id: source.display_id,
      }));
    });

    // Multi-monitor enumeration
    ipcMain.handle('get-displays', () => {
      return screen.getAllDisplays().map(display => ({
        id: display.id,
        bounds: display.bounds,
        workArea: display.workArea,
        scaleFactor: display.scaleFactor,
        rotation: display.rotation,
        isPrimary: display.id === screen.getPrimaryDisplay().id,
      }));
    });

    // Native input injection (remote control)
    ipcMain.handle('inject-input', async (event, inputEvent) => {
      if (!this.inputInjector) return { success: false, error: 'Input injector not initialized' };
      return this.inputInjector.inject(inputEvent);
    });

    // Clipboard sync
    ipcMain.handle('clipboard-read', () => {
      const { clipboard } = require('electron');
      return {
        text: clipboard.readText(),
        html: clipboard.readHTML(),
        image: clipboard.readImage().isEmpty() ? null : clipboard.readImage().toDataURL(),
      };
    });

    ipcMain.handle('clipboard-write', (event, data) => {
      const { clipboard } = require('electron');
      if (data.text) clipboard.writeText(data.text);
      if (data.html) clipboard.writeHTML(data.html);
      return { success: true };
    });
  }

  initializeNativeModules() {
    this.captureEngine = new ScreenCaptureEngine({
      maxFps: 60,
      encoder: 'h264_nvenc', // Falls back to libx264
      adaptiveQuality: true,
    });

    this.inputInjector = new NativeInputInjector({
      platform: process.platform,
    });
  }
}

const remoteDesk = new RemoteDeskApp();
remoteDesk.initialize();
```

#### React.js Web Application

```javascript
// src/App.tsx -- Root application component
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WebSocketProvider } from './providers/WebSocketProvider';
import { AuthProvider, useAuth } from './providers/AuthProvider';
import { ThemeProvider } from './providers/ThemeProvider';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoadingScreen } from './components/LoadingScreen';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const RemoteControl = lazy(() => import('./pages/RemoteControl'));
const MeetingRoom = lazy(() => import('./pages/MeetingRoom'));
const DeviceManager = lazy(() => import('./pages/DeviceManager'));
const FileTransfer = lazy(() => import('./pages/FileTransfer'));
const Settings = lazy(() => import('./pages/Settings'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 3,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children, requiredRole }: { children: React.ReactNode; requiredRole?: string }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (requiredRole && !user.roles.includes(requiredRole)) return <Navigate to="/unauthorized" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <WebSocketProvider>
              <BrowserRouter>
                <Suspense fallback={<LoadingScreen />}>
                  <Routes>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/oauth/callback" element={<OAuthCallback />} />
                    <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                    <Route path="/remote/:sessionId" element={<ProtectedRoute><RemoteControl /></ProtectedRoute>} />
                    <Route path="/meeting/:roomId" element={<ProtectedRoute><MeetingRoom /></ProtectedRoute>} />
                    <Route path="/devices" element={<ProtectedRoute><DeviceManager /></ProtectedRoute>} />
                    <Route path="/files" element={<ProtectedRoute><FileTransfer /></ProtectedRoute>} />
                    <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
                    <Route path="/admin/*" element={<ProtectedRoute requiredRole="admin"><AdminPanel /></ProtectedRoute>} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </WebSocketProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
```

#### React Native Mobile Application

```javascript
// src/screens/RemoteViewScreen.tsx
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Dimensions, PanResponder, StatusBar } from 'react-native';
import { RTCView, mediaDevices } from 'react-native-webrtc';
import { GestureHandlerRootView, PinchGestureHandler, State } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useRemoteSession } from '../hooks/useRemoteSession';
import { TouchOverlay } from '../components/TouchOverlay';
import { RemoteToolbar } from '../components/RemoteToolbar';
import { VirtualKeyboard } from '../components/VirtualKeyboard';

export function RemoteViewScreen({ route }) {
  const { sessionId } = route.params;
  const { stream, sendInput, connectionState, stats } = useRemoteSession(sessionId);
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [showToolbar, setShowToolbar] = useState(true);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  const onPinchGestureEvent = useCallback((event) => {
    scale.value = Math.max(0.5, Math.min(event.nativeEvent.scale, 5));
  }, []);

  const handleTouch = useCallback((x, y, type) => {
    const normalizedX = x / Dimensions.get('window').width;
    const normalizedY = y / Dimensions.get('window').height;
    sendInput({
      type: type,
      x: normalizedX,
      y: normalizedY,
      timestamp: Date.now(),
    });
  }, [sendInput]);

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar hidden />
      <PinchGestureHandler onGestureEvent={onPinchGestureEvent}>
        <Animated.View style={[styles.streamContainer, animatedStyle]}>
          {stream && (
            <RTCView
              streamURL={stream.toURL()}
              style={styles.stream}
              objectFit="contain"
              zOrder={0}
            />
          )}
          <TouchOverlay onTouch={handleTouch} />
        </Animated.View>
      </PinchGestureHandler>
      {showToolbar && (
        <RemoteToolbar
          connectionState={connectionState}
          stats={stats}
          onToggleKeyboard={() => setShowKeyboard(!showKeyboard)}
          onDisconnect={() => navigation.goBack()}
        />
      )}
      {showKeyboard && <VirtualKeyboard onKeyPress={(key) => sendInput({ type: 'keypress', key })} />}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  streamContainer: { flex: 1 },
  stream: { flex: 1 },
});
```

### 2.2 Backend Stack

#### Express.js Service Template

```javascript
// services/shared/BaseService.js
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { createServer } = require('http');
const { Server: SocketServer } = require('socket.io');
const { createAdapter } = require('@socket.io/redis-adapter');
const { createClient } = require('redis');
const pino = require('pino');
const pinoHttp = require('pino-http');
const { registry, collectDefaultMetrics } = require('prom-client');

class BaseService {
  constructor(serviceName, port) {
    this.serviceName = serviceName;
    this.port = port;
    this.app = express();
    this.server = createServer(this.app);
    this.logger = pino({
      name: serviceName,
      level: process.env.LOG_LEVEL || 'info',
      transport: process.env.NODE_ENV === 'development'
        ? { target: 'pino-pretty' }
        : undefined,
    });

    this.configureMiddleware();
    this.configureHealthCheck();
    this.configureMetrics();
  }

  configureMiddleware() {
    this.app.use(helmet());
    this.app.use(cors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID', 'X-Device-ID'],
    }));
    this.app.use(compression());
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));
    this.app.use(pinoHttp({ logger: this.logger }));

    // Global rate limiter
    this.app.use(rateLimit({
      windowMs: 60 * 1000,
      max: 200,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => req.headers['x-forwarded-for'] || req.ip,
    }));

    // Request ID propagation
    this.app.use((req, res, next) => {
      req.requestId = req.headers['x-request-id'] || crypto.randomUUID();
      res.setHeader('X-Request-ID', req.requestId);
      next();
    });
  }

  configureHealthCheck() {
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        service: this.serviceName,
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        version: process.env.APP_VERSION || '1.0.0',
      });
    });

    this.app.get('/ready', async (req, res) => {
      try {
        await this.checkDependencies();
        res.json({ status: 'ready' });
      } catch (err) {
        res.status(503).json({ status: 'not_ready', error: err.message });
      }
    });
  }

  configureMetrics() {
    collectDefaultMetrics({ register: registry, prefix: `${this.serviceName}_` });
    this.app.get('/metrics', async (req, res) => {
      res.set('Content-Type', registry.contentType);
      res.end(await registry.metrics());
    });
  }

  async setupWebSocket(redisUrl) {
    const pubClient = createClient({ url: redisUrl });
    const subClient = pubClient.duplicate();
    await Promise.all([pubClient.connect(), subClient.connect()]);

    this.io = new SocketServer(this.server, {
      cors: { origin: process.env.ALLOWED_ORIGINS?.split(',') || '*', credentials: true },
      transports: ['websocket', 'polling'],
      pingInterval: 10000,
      pingTimeout: 5000,
      maxHttpBufferSize: 1e6,
    });

    this.io.adapter(createAdapter(pubClient, subClient));
    return this.io;
  }

  async checkDependencies() {
    // Override in subclasses
  }

  async start() {
    return new Promise((resolve) => {
      this.server.listen(this.port, () => {
        this.logger.info(`${this.serviceName} listening on port ${this.port}`);
        resolve();
      });
    });
  }
}

module.exports = { BaseService };
```

#### WebSocket Connection Manager

```javascript
// services/shared/WebSocketManager.js
const { EventEmitter } = require('events');
const jwt = require('jsonwebtoken');

class WebSocketManager extends EventEmitter {
  constructor(io, redisClient, logger) {
    super();
    this.io = io;
    this.redis = redisClient;
    this.logger = logger;
    this.connectionMap = new Map(); // userId -> Set<socketId>
    this.setupMiddleware();
  }

  setupMiddleware() {
    // Authentication middleware
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
        if (!token) return next(new Error('Authentication required'));

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Check token blacklist
        const isBlacklisted = await this.redis.get(`token:blacklist:${decoded.jti}`);
        if (isBlacklisted) return next(new Error('Token revoked'));

        socket.userId = decoded.sub;
        socket.orgId = decoded.org;
        socket.roles = decoded.roles;
        socket.deviceId = socket.handshake.auth?.deviceId;

        next();
      } catch (err) {
        next(new Error('Invalid token'));
      }
    });

    this.io.on('connection', (socket) => {
      this.handleConnection(socket);
    });
  }

  async handleConnection(socket) {
    const userId = socket.userId;

    // Track connection
    if (!this.connectionMap.has(userId)) {
      this.connectionMap.set(userId, new Set());
    }
    this.connectionMap.get(userId).add(socket.id);

    // Update presence in Redis
    await this.redis.hSet(`presence:${userId}`, {
      socketId: socket.id,
      status: 'online',
      lastSeen: Date.now().toString(),
      deviceId: socket.deviceId || 'unknown',
    });
    await this.redis.expire(`presence:${userId}`, 300);

    // Publish presence update
    await this.redis.publish('presence:update', JSON.stringify({
      userId,
      status: 'online',
      timestamp: Date.now(),
    }));

    this.logger.info({ userId, socketId: socket.id }, 'Client connected');

    socket.on('disconnect', () => this.handleDisconnect(socket));
    socket.on('error', (err) => this.logger.error({ userId, error: err.message }, 'Socket error'));

    this.emit('connection', socket);
  }

  async handleDisconnect(socket) {
    const userId = socket.userId;
    const connections = this.connectionMap.get(userId);

    if (connections) {
      connections.delete(socket.id);
      if (connections.size === 0) {
        this.connectionMap.delete(userId);
        await this.redis.hSet(`presence:${userId}`, {
          status: 'offline',
          lastSeen: Date.now().toString(),
        });
        await this.redis.publish('presence:update', JSON.stringify({
          userId,
          status: 'offline',
          timestamp: Date.now(),
        }));
      }
    }

    this.logger.info({ userId, socketId: socket.id }, 'Client disconnected');
    this.emit('disconnect', socket);
  }

  async sendToUser(userId, event, data) {
    const connections = this.connectionMap.get(userId);
    if (connections) {
      for (const socketId of connections) {
        this.io.to(socketId).emit(event, data);
      }
    }
  }

  async broadcastToRoom(roomId, event, data, excludeSocketId = null) {
    if (excludeSocketId) {
      this.io.to(roomId).except(excludeSocketId).emit(event, data);
    } else {
      this.io.to(roomId).emit(event, data);
    }
  }
}

module.exports = { WebSocketManager };
```

### 2.3 Redis Caching Strategy

```javascript
// services/shared/RedisManager.js
const Redis = require('ioredis');

class RedisManager {
  constructor(config) {
    // Cluster mode for production
    if (config.cluster) {
      this.client = new Redis.Cluster(config.nodes, {
        redisOptions: {
          password: config.password,
          tls: config.tls ? {} : undefined,
        },
        scaleReads: 'slave', // Read from replicas
      });
    } else {
      this.client = new Redis({
        host: config.host || 'localhost',
        port: config.port || 6379,
        password: config.password,
        db: config.db || 0,
        retryStrategy: (times) => Math.min(times * 50, 2000),
        maxRetriesPerRequest: 3,
      });
    }
  }

  // =========================================================================
  // Session Cache -- TTL 30min, refreshed on access
  // =========================================================================
  async cacheSession(sessionId, sessionData) {
    const key = `session:${sessionId}`;
    await this.client.setex(key, 1800, JSON.stringify(sessionData));
  }

  async getSession(sessionId) {
    const key = `session:${sessionId}`;
    const data = await this.client.get(key);
    if (data) {
      await this.client.expire(key, 1800); // Refresh TTL on access
      return JSON.parse(data);
    }
    return null;
  }

  // =========================================================================
  // Presence Tracking -- Sorted set by last-seen timestamp
  // =========================================================================
  async updatePresence(userId, status, metadata = {}) {
    const pipeline = this.client.pipeline();
    pipeline.zadd('presence:online', Date.now(), userId);
    pipeline.hset(`presence:${userId}`, {
      status,
      lastSeen: Date.now(),
      ...metadata,
    });
    pipeline.expire(`presence:${userId}`, 300);
    await pipeline.exec();
  }

  async getOnlineUsers(orgId) {
    const cutoff = Date.now() - 300_000; // 5 minutes
    const userIds = await this.client.zrangebyscore('presence:online', cutoff, '+inf');
    const pipeline = this.client.pipeline();
    userIds.forEach(id => pipeline.hgetall(`presence:${id}`));
    const results = await pipeline.exec();
    return userIds.map((id, i) => ({ userId: id, ...results[i][1] }));
  }

  // =========================================================================
  // Rate Limiting -- Sliding window counter
  // =========================================================================
  async checkRateLimit(key, maxRequests, windowSeconds) {
    const now = Date.now();
    const windowStart = now - (windowSeconds * 1000);
    const redisKey = `ratelimit:${key}`;

    const pipeline = this.client.pipeline();
    pipeline.zremrangebyscore(redisKey, 0, windowStart);
    pipeline.zadd(redisKey, now, `${now}:${Math.random()}`);
    pipeline.zcard(redisKey);
    pipeline.expire(redisKey, windowSeconds);

    const results = await pipeline.exec();
    const count = results[2][1];

    return {
      allowed: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      resetAt: now + (windowSeconds * 1000),
    };
  }

  // =========================================================================
  // Token Blacklist -- For JWT revocation
  // =========================================================================
  async blacklistToken(jti, expiresIn) {
    await this.client.setex(`token:blacklist:${jti}`, expiresIn, '1');
  }

  async isTokenBlacklisted(jti) {
    return await this.client.exists(`token:blacklist:${jti}`);
  }

  // =========================================================================
  // Device Discovery Cache -- TTL 60s
  // =========================================================================
  async cacheDeviceList(orgId, devices) {
    await this.client.setex(`devices:org:${orgId}`, 60, JSON.stringify(devices));
  }

  // =========================================================================
  // Pub/Sub for cross-instance communication
  // =========================================================================
  async publish(channel, message) {
    await this.client.publish(channel, JSON.stringify(message));
  }

  subscribe(channel, callback) {
    const subscriber = this.client.duplicate();
    subscriber.subscribe(channel);
    subscriber.on('message', (ch, message) => {
      if (ch === channel) callback(JSON.parse(message));
    });
    return subscriber;
  }
}

module.exports = { RedisManager };
```

**Redis keyspace layout:**

```
session:{sessionId}              -> JSON   (TTL 30m)  Session data cache
presence:{userId}                -> Hash              Status, lastSeen, deviceId
presence:online                  -> SortedSet         userId scored by timestamp
ratelimit:{ip}:{endpoint}       -> SortedSet         Sliding window counters
token:blacklist:{jti}           -> String  (TTL=exp)  Revoked JWTs
device:{deviceId}               -> Hash              Device state, last heartbeat
devices:org:{orgId}             -> JSON    (TTL 60s)  Cached device list
room:{roomId}:participants      -> Set               Active participant userIds
room:{roomId}:state             -> Hash              Room configuration
meeting:{meetingId}:chat        -> List               Chat message buffer (last 100)
file:transfer:{transferId}      -> Hash              Transfer progress/metadata
lock:{resource}:{id}            -> String  (TTL 30s)  Distributed lock (Redlock)
```

---

## 3. Database Schema

### 3.1 Full MySQL Schema

```sql
-- ============================================================================
-- RemoteDesk Pro -- MySQL Schema
-- Engine: InnoDB | Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================================
-- ORGANIZATIONS
-- ============================================================================
CREATE TABLE organizations (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()) COMMENT 'UUIDv4 primary key',
    name            VARCHAR(255)    NOT NULL,
    slug            VARCHAR(100)    NOT NULL COMMENT 'URL-safe unique identifier',
    plan_id         CHAR(36)        NULL COMMENT 'FK to subscriptions',
    owner_id        CHAR(36)        NULL COMMENT 'FK to users (set after user creation)',
    logo_url        VARCHAR(512)    NULL,
    domain          VARCHAR(255)    NULL COMMENT 'Custom domain for SSO verification',
    settings        JSON            NOT NULL DEFAULT ('{}') COMMENT 'Org-level settings (JSON)',
    max_seats       INT UNSIGNED    NOT NULL DEFAULT 5,
    sso_enabled     TINYINT(1)      NOT NULL DEFAULT 0,
    sso_provider    ENUM('saml', 'oidc', 'azure_ad', 'okta', 'google') NULL,
    sso_metadata    JSON            NULL COMMENT 'IdP metadata (endpoints, certificates)',
    status          ENUM('active', 'suspended', 'trial', 'cancelled') NOT NULL DEFAULT 'trial',
    trial_ends_at   TIMESTAMP       NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at      TIMESTAMP       NULL COMMENT 'Soft delete',

    PRIMARY KEY (id),
    UNIQUE KEY idx_org_slug (slug),
    UNIQUE KEY idx_org_domain (domain),
    KEY idx_org_status (status),
    KEY idx_org_owner (owner_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- USERS
-- ============================================================================
CREATE TABLE users (
    id                  CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id              CHAR(36)        NOT NULL,
    email               VARCHAR(320)    NOT NULL COMMENT 'RFC 5321 max length',
    email_verified      TINYINT(1)      NOT NULL DEFAULT 0,
    password_hash       VARCHAR(255)    NULL COMMENT 'NULL for SSO-only users (bcrypt/argon2)',
    display_name        VARCHAR(100)    NOT NULL,
    avatar_url          VARCHAR(512)    NULL,
    phone               VARCHAR(20)     NULL,
    phone_verified      TINYINT(1)      NOT NULL DEFAULT 0,
    timezone            VARCHAR(50)     NOT NULL DEFAULT 'UTC',
    locale              VARCHAR(10)     NOT NULL DEFAULT 'en',
    mfa_enabled         TINYINT(1)      NOT NULL DEFAULT 0,
    mfa_secret          VARCHAR(255)    NULL COMMENT 'Encrypted TOTP secret',
    mfa_backup_codes    JSON            NULL COMMENT 'Encrypted backup codes array',
    last_login_at       TIMESTAMP       NULL,
    last_login_ip       VARCHAR(45)     NULL COMMENT 'IPv4 or IPv6',
    failed_login_count  INT UNSIGNED    NOT NULL DEFAULT 0,
    locked_until        TIMESTAMP       NULL COMMENT 'Account lockout after failed attempts',
    status              ENUM('active', 'inactive', 'suspended', 'pending_verification') NOT NULL DEFAULT 'pending_verification',
    preferences         JSON            NOT NULL DEFAULT ('{}') COMMENT 'UI preferences, notification settings',
    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at          TIMESTAMP       NULL,

    PRIMARY KEY (id),
    UNIQUE KEY idx_user_email (email),
    KEY idx_user_org (org_id),
    KEY idx_user_status (status),
    KEY idx_user_last_login (last_login_at),

    CONSTRAINT fk_user_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Back-reference for organization owner
ALTER TABLE organizations ADD CONSTRAINT fk_org_owner
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL;

-- ============================================================================
-- ROLES & PERMISSIONS (RBAC)
-- ============================================================================
CREATE TABLE roles (
    id          CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id      CHAR(36)        NULL COMMENT 'NULL = system role, non-NULL = org-custom role',
    name        VARCHAR(50)     NOT NULL,
    description VARCHAR(255)    NULL,
    is_system   TINYINT(1)      NOT NULL DEFAULT 0 COMMENT 'System roles cannot be deleted',
    created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY idx_role_org_name (org_id, name),
    CONSTRAINT fk_role_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE permissions (
    id          CHAR(36)        NOT NULL DEFAULT (UUID()),
    resource    VARCHAR(50)     NOT NULL COMMENT 'e.g. device, session, meeting, user, org',
    action      VARCHAR(50)     NOT NULL COMMENT 'e.g. create, read, update, delete, control',
    description VARCHAR(255)    NULL,

    PRIMARY KEY (id),
    UNIQUE KEY idx_perm_resource_action (resource, action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE role_permissions (
    role_id         CHAR(36) NOT NULL,
    permission_id   CHAR(36) NOT NULL,

    PRIMARY KEY (role_id, permission_id),
    CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    CONSTRAINT fk_rp_perm FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_roles (
    user_id     CHAR(36) NOT NULL,
    role_id     CHAR(36) NOT NULL,
    granted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    granted_by  CHAR(36) NULL,

    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_ur_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ur_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    CONSTRAINT fk_ur_granter FOREIGN KEY (granted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed system roles
INSERT INTO roles (id, org_id, name, description, is_system) VALUES
    ('00000000-0000-0000-0000-000000000001', NULL, 'super_admin', 'Platform super administrator', 1),
    ('00000000-0000-0000-0000-000000000002', NULL, 'org_admin', 'Organization administrator', 1),
    ('00000000-0000-0000-0000-000000000003', NULL, 'org_member', 'Standard organization member', 1),
    ('00000000-0000-0000-0000-000000000004', NULL, 'org_viewer', 'Read-only organization member', 1);

-- Seed permissions
INSERT INTO permissions (id, resource, action, description) VALUES
    (UUID(), 'device', 'create', 'Register new devices'),
    (UUID(), 'device', 'read', 'View device list and status'),
    (UUID(), 'device', 'update', 'Update device configuration'),
    (UUID(), 'device', 'delete', 'Remove devices'),
    (UUID(), 'device', 'control', 'Initiate remote control sessions'),
    (UUID(), 'session', 'create', 'Start remote/meeting sessions'),
    (UUID(), 'session', 'read', 'View session history'),
    (UUID(), 'session', 'terminate', 'Force-end sessions'),
    (UUID(), 'meeting', 'create', 'Schedule and start meetings'),
    (UUID(), 'meeting', 'record', 'Record meetings'),
    (UUID(), 'meeting', 'manage', 'Manage meeting settings and participants'),
    (UUID(), 'file', 'transfer', 'Transfer files to/from devices'),
    (UUID(), 'file', 'read', 'Browse remote file systems'),
    (UUID(), 'user', 'create', 'Invite users to organization'),
    (UUID(), 'user', 'read', 'View user list'),
    (UUID(), 'user', 'update', 'Edit user profiles and roles'),
    (UUID(), 'user', 'delete', 'Remove users from organization'),
    (UUID(), 'org', 'manage', 'Manage organization settings'),
    (UUID(), 'org', 'billing', 'Manage billing and subscriptions'),
    (UUID(), 'audit', 'read', 'View audit logs');

-- ============================================================================
-- DEVICES
-- ============================================================================
CREATE TABLE devices (
    id                  CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id              CHAR(36)        NOT NULL,
    owner_id            CHAR(36)        NOT NULL COMMENT 'User who registered this device',
    device_name         VARCHAR(100)    NOT NULL,
    alias               VARCHAR(100)    NULL COMMENT 'User-friendly name',
    platform            ENUM('windows', 'macos', 'linux', 'android', 'ios') NOT NULL,
    os_version          VARCHAR(100)    NULL,
    architecture        ENUM('x64', 'x86', 'arm64', 'arm') NOT NULL DEFAULT 'x64',
    agent_version       VARCHAR(20)     NULL COMMENT 'Installed RemoteDesk agent version',
    hostname            VARCHAR(255)    NULL,
    local_ip            VARCHAR(45)     NULL,
    public_ip           VARCHAR(45)     NULL,
    mac_address         VARCHAR(17)     NULL,
    hardware_id         VARCHAR(255)    NOT NULL COMMENT 'Unique hardware fingerprint',
    cpu_info            VARCHAR(255)    NULL,
    ram_total_mb        INT UNSIGNED    NULL,
    display_count       TINYINT UNSIGNED NOT NULL DEFAULT 1,
    display_config      JSON            NULL COMMENT 'Array of {width, height, scaleFactor, primary}',
    connection_status   ENUM('online', 'offline', 'busy', 'away') NOT NULL DEFAULT 'offline',
    last_heartbeat_at   TIMESTAMP       NULL,
    last_connected_ip   VARCHAR(45)     NULL,
    wake_on_lan_mac     VARCHAR(17)     NULL,
    wake_on_lan_ip      VARCHAR(45)     NULL,
    unattended_access   TINYINT(1)      NOT NULL DEFAULT 0,
    unattended_password_hash VARCHAR(255) NULL COMMENT 'Separate password for unattended access',
    settings            JSON            NOT NULL DEFAULT ('{}'),
    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at          TIMESTAMP       NULL,

    PRIMARY KEY (id),
    UNIQUE KEY idx_device_hardware (hardware_id),
    KEY idx_device_org (org_id),
    KEY idx_device_owner (owner_id),
    KEY idx_device_status (connection_status),
    KEY idx_device_heartbeat (last_heartbeat_at),
    KEY idx_device_platform (platform),

    CONSTRAINT fk_device_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_device_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DEVICE ACCESS GROUPS
-- ============================================================================
CREATE TABLE device_groups (
    id          CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id      CHAR(36)        NOT NULL,
    name        VARCHAR(100)    NOT NULL,
    description VARCHAR(255)    NULL,
    color       VARCHAR(7)      NULL COMMENT 'Hex color for UI display',
    created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY idx_dg_org_name (org_id, name),
    CONSTRAINT fk_dg_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE device_group_members (
    device_id   CHAR(36) NOT NULL,
    group_id    CHAR(36) NOT NULL,

    PRIMARY KEY (device_id, group_id),
    CONSTRAINT fk_dgm_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
    CONSTRAINT fk_dgm_group FOREIGN KEY (group_id) REFERENCES device_groups(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- REMOTE CONTROL SESSIONS
-- ============================================================================
CREATE TABLE remote_sessions (
    id                  CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id              CHAR(36)        NOT NULL,
    device_id           CHAR(36)        NOT NULL COMMENT 'Target device being controlled',
    initiator_id        CHAR(36)        NOT NULL COMMENT 'User who started the session',
    session_type        ENUM('remote_control', 'remote_view', 'file_transfer', 'terminal') NOT NULL DEFAULT 'remote_control',
    session_code        VARCHAR(12)     NULL COMMENT 'Temporary access code for ad-hoc sessions',
    status              ENUM('pending', 'connecting', 'active', 'paused', 'disconnected', 'terminated', 'failed') NOT NULL DEFAULT 'pending',
    connection_type     ENUM('p2p_direct', 'p2p_stun', 'relay_turn') NULL COMMENT 'Actual connection method used',
    started_at          TIMESTAMP       NULL,
    ended_at            TIMESTAMP       NULL,
    duration_seconds    INT UNSIGNED    NULL COMMENT 'Computed on session end',
    quality_score       DECIMAL(3,2)    NULL COMMENT '0.00 to 5.00 quality rating',
    avg_latency_ms      INT UNSIGNED    NULL,
    avg_fps             DECIMAL(5,2)    NULL,
    peak_bandwidth_kbps INT UNSIGNED    NULL,
    total_bytes_sent    BIGINT UNSIGNED NULL,
    total_bytes_received BIGINT UNSIGNED NULL,
    resolution          VARCHAR(20)     NULL COMMENT 'e.g. 1920x1080',
    codec               ENUM('h264', 'vp8', 'vp9', 'av1') NULL,
    disconnect_reason   VARCHAR(255)    NULL,
    recording_id        CHAR(36)        NULL,
    metadata            JSON            NULL COMMENT 'Additional session metadata',
    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_rs_org (org_id),
    KEY idx_rs_device (device_id),
    KEY idx_rs_initiator (initiator_id),
    KEY idx_rs_status (status),
    KEY idx_rs_started (started_at),
    KEY idx_rs_code (session_code),

    CONSTRAINT fk_rs_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_rs_device FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
    CONSTRAINT fk_rs_initiator FOREIGN KEY (initiator_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MEETING SESSIONS
-- ============================================================================
CREATE TABLE meeting_sessions (
    id                  CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id              CHAR(36)        NOT NULL,
    host_id             CHAR(36)        NOT NULL,
    title               VARCHAR(255)    NOT NULL,
    description         TEXT            NULL,
    meeting_code        VARCHAR(12)     NOT NULL COMMENT 'Human-readable join code',
    meeting_password    VARCHAR(255)    NULL COMMENT 'Optional meeting password (hashed)',
    meeting_type        ENUM('instant', 'scheduled', 'recurring', 'webinar') NOT NULL DEFAULT 'instant',
    status              ENUM('scheduled', 'lobby', 'active', 'ended', 'cancelled') NOT NULL DEFAULT 'scheduled',
    scheduled_start     TIMESTAMP       NULL,
    scheduled_end       TIMESTAMP       NULL,
    actual_start        TIMESTAMP       NULL,
    actual_end          TIMESTAMP       NULL,
    duration_seconds    INT UNSIGNED    NULL,
    max_participants    INT UNSIGNED    NOT NULL DEFAULT 100,
    waiting_room_enabled TINYINT(1)     NOT NULL DEFAULT 1,
    recording_auto_start TINYINT(1)     NOT NULL DEFAULT 0,
    chat_enabled        TINYINT(1)      NOT NULL DEFAULT 1,
    screen_share_enabled TINYINT(1)     NOT NULL DEFAULT 1,
    annotation_enabled  TINYINT(1)      NOT NULL DEFAULT 1,
    e2e_encryption      TINYINT(1)      NOT NULL DEFAULT 0 COMMENT 'End-to-end encryption mode',
    recurrence_rule     VARCHAR(255)    NULL COMMENT 'iCal RRULE format',
    recording_id        CHAR(36)        NULL,
    settings            JSON            NOT NULL DEFAULT ('{}'),
    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY idx_ms_code (meeting_code),
    KEY idx_ms_org (org_id),
    KEY idx_ms_host (host_id),
    KEY idx_ms_status (status),
    KEY idx_ms_scheduled (scheduled_start),

    CONSTRAINT fk_ms_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_ms_host FOREIGN KEY (host_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- MEETING PARTICIPANTS
-- ============================================================================
CREATE TABLE meeting_participants (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    meeting_id      CHAR(36)        NOT NULL,
    user_id         CHAR(36)        NULL COMMENT 'NULL for guest participants',
    display_name    VARCHAR(100)    NOT NULL,
    email           VARCHAR(320)    NULL,
    role            ENUM('host', 'co_host', 'presenter', 'attendee', 'viewer') NOT NULL DEFAULT 'attendee',
    status          ENUM('invited', 'waiting', 'joined', 'left', 'removed', 'declined') NOT NULL DEFAULT 'invited',
    joined_at       TIMESTAMP       NULL,
    left_at         TIMESTAMP       NULL,
    duration_seconds INT UNSIGNED   NULL,
    audio_enabled   TINYINT(1)      NOT NULL DEFAULT 1,
    video_enabled   TINYINT(1)      NOT NULL DEFAULT 1,
    screen_sharing  TINYINT(1)      NOT NULL DEFAULT 0,
    connection_quality ENUM('excellent', 'good', 'fair', 'poor') NULL,
    device_info     JSON            NULL COMMENT '{platform, browser, version}',
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY idx_mp_meeting_user (meeting_id, user_id),
    KEY idx_mp_user (user_id),
    KEY idx_mp_status (status),

    CONSTRAINT fk_mp_meeting FOREIGN KEY (meeting_id) REFERENCES meeting_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_mp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- RECORDINGS
-- ============================================================================
CREATE TABLE recordings (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id          CHAR(36)        NOT NULL,
    session_type    ENUM('remote', 'meeting') NOT NULL,
    session_id      CHAR(36)        NOT NULL COMMENT 'FK to remote_sessions or meeting_sessions',
    recorded_by     CHAR(36)        NOT NULL,
    title           VARCHAR(255)    NULL,
    status          ENUM('recording', 'processing', 'ready', 'failed', 'deleted') NOT NULL DEFAULT 'recording',
    storage_provider ENUM('s3', 'gcs', 'azure_blob', 'local') NOT NULL DEFAULT 's3',
    storage_bucket  VARCHAR(100)    NOT NULL,
    storage_key     VARCHAR(512)    NOT NULL COMMENT 'Object key / file path',
    file_size_bytes BIGINT UNSIGNED NULL,
    duration_seconds INT UNSIGNED   NULL,
    resolution      VARCHAR(20)     NULL,
    format          ENUM('mp4', 'webm', 'mkv') NOT NULL DEFAULT 'mp4',
    codec           VARCHAR(20)     NOT NULL DEFAULT 'h264',
    thumbnail_url   VARCHAR(512)    NULL,
    transcription_status ENUM('pending', 'processing', 'completed', 'failed', 'none') NOT NULL DEFAULT 'none',
    transcription_url VARCHAR(512)  NULL,
    encryption_key_id VARCHAR(255)  NULL COMMENT 'KMS key ID for at-rest encryption',
    retention_days  INT UNSIGNED    NOT NULL DEFAULT 90,
    expires_at      TIMESTAMP       NULL,
    metadata        JSON            NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_rec_org (org_id),
    KEY idx_rec_session (session_type, session_id),
    KEY idx_rec_status (status),
    KEY idx_rec_expires (expires_at),
    KEY idx_rec_recorded_by (recorded_by),

    CONSTRAINT fk_rec_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_rec_user FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- FILE TRANSFERS
-- ============================================================================
CREATE TABLE file_transfers (
    id                  CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id              CHAR(36)        NOT NULL,
    session_id          CHAR(36)        NULL COMMENT 'Associated remote session (if any)',
    sender_id           CHAR(36)        NOT NULL,
    receiver_device_id  CHAR(36)        NOT NULL,
    file_name           VARCHAR(255)    NOT NULL,
    file_path           VARCHAR(1024)   NULL COMMENT 'Source path on sender',
    dest_path           VARCHAR(1024)   NULL COMMENT 'Destination path on receiver',
    file_size_bytes     BIGINT UNSIGNED NOT NULL,
    mime_type           VARCHAR(100)    NULL,
    checksum_sha256     VARCHAR(64)     NULL,
    status              ENUM('queued', 'transferring', 'paused', 'completed', 'failed', 'cancelled') NOT NULL DEFAULT 'queued',
    direction           ENUM('upload', 'download') NOT NULL,
    bytes_transferred   BIGINT UNSIGNED NOT NULL DEFAULT 0,
    chunk_size          INT UNSIGNED    NOT NULL DEFAULT 65536 COMMENT 'Chunk size in bytes',
    total_chunks        INT UNSIGNED    NOT NULL,
    chunks_completed    INT UNSIGNED    NOT NULL DEFAULT 0,
    transfer_speed_bps  BIGINT UNSIGNED NULL COMMENT 'Average transfer speed',
    encrypted           TINYINT(1)      NOT NULL DEFAULT 1,
    encryption_iv       VARCHAR(32)     NULL,
    error_message       VARCHAR(512)    NULL,
    started_at          TIMESTAMP       NULL,
    completed_at        TIMESTAMP       NULL,
    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_ft_org (org_id),
    KEY idx_ft_session (session_id),
    KEY idx_ft_sender (sender_id),
    KEY idx_ft_status (status),
    KEY idx_ft_created (created_at),

    CONSTRAINT fk_ft_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_ft_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ft_device FOREIGN KEY (receiver_device_id) REFERENCES devices(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- AUDIT LOGS
-- ============================================================================
CREATE TABLE audit_logs (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    org_id          CHAR(36)        NOT NULL,
    user_id         CHAR(36)        NULL COMMENT 'NULL for system-generated events',
    action          VARCHAR(100)    NOT NULL COMMENT 'e.g. user.login, session.start, device.register',
    resource_type   VARCHAR(50)     NOT NULL COMMENT 'e.g. user, device, session, meeting',
    resource_id     CHAR(36)        NULL,
    ip_address      VARCHAR(45)     NULL,
    user_agent      VARCHAR(512)    NULL,
    status          ENUM('success', 'failure', 'error') NOT NULL DEFAULT 'success',
    details         JSON            NULL COMMENT 'Event-specific details',
    severity        ENUM('info', 'warning', 'critical') NOT NULL DEFAULT 'info',
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_al_org (org_id),
    KEY idx_al_user (user_id),
    KEY idx_al_action (action),
    KEY idx_al_resource (resource_type, resource_id),
    KEY idx_al_created (created_at),
    KEY idx_al_severity (severity),

    CONSTRAINT fk_al_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Partition audit_logs by month for performance (retention cleanup)
-- In production, implement via pt-online-schema-change or native partitioning:
-- ALTER TABLE audit_logs PARTITION BY RANGE (UNIX_TIMESTAMP(created_at)) (
--     PARTITION p2026_01 VALUES LESS THAN (UNIX_TIMESTAMP('2026-02-01')),
--     PARTITION p2026_02 VALUES LESS THAN (UNIX_TIMESTAMP('2026-03-01')),
--     ...
-- );

-- ============================================================================
-- SUBSCRIPTIONS & BILLING
-- ============================================================================
CREATE TABLE subscription_plans (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    name            VARCHAR(100)    NOT NULL,
    slug            VARCHAR(50)     NOT NULL,
    tier            ENUM('free', 'starter', 'professional', 'enterprise') NOT NULL,
    price_monthly_cents INT UNSIGNED NOT NULL DEFAULT 0,
    price_yearly_cents  INT UNSIGNED NOT NULL DEFAULT 0,
    max_devices     INT UNSIGNED    NOT NULL DEFAULT 3,
    max_seats       INT UNSIGNED    NOT NULL DEFAULT 1,
    max_concurrent_sessions INT UNSIGNED NOT NULL DEFAULT 1,
    max_meeting_participants INT UNSIGNED NOT NULL DEFAULT 5,
    max_meeting_duration_minutes INT UNSIGNED NOT NULL DEFAULT 40,
    recording_enabled       TINYINT(1) NOT NULL DEFAULT 0,
    recording_storage_gb    INT UNSIGNED NOT NULL DEFAULT 0,
    file_transfer_enabled   TINYINT(1) NOT NULL DEFAULT 1,
    file_transfer_max_size_mb INT UNSIGNED NOT NULL DEFAULT 100,
    unattended_access       TINYINT(1) NOT NULL DEFAULT 0,
    sso_enabled             TINYINT(1) NOT NULL DEFAULT 0,
    audit_log_retention_days INT UNSIGNED NOT NULL DEFAULT 30,
    priority_support        TINYINT(1) NOT NULL DEFAULT 0,
    custom_branding         TINYINT(1) NOT NULL DEFAULT 0,
    api_access              TINYINT(1) NOT NULL DEFAULT 0,
    features                JSON       NOT NULL DEFAULT ('{}') COMMENT 'Feature flags JSON',
    stripe_price_id_monthly VARCHAR(100) NULL,
    stripe_price_id_yearly  VARCHAR(100) NULL,
    is_active               TINYINT(1) NOT NULL DEFAULT 1,
    created_at              TIMESTAMP  NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY idx_sp_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE subscriptions (
    id                  CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id              CHAR(36)        NOT NULL,
    plan_id             CHAR(36)        NOT NULL,
    stripe_subscription_id VARCHAR(100) NULL,
    stripe_customer_id  VARCHAR(100)    NULL,
    status              ENUM('active', 'past_due', 'cancelled', 'trialing', 'paused', 'incomplete') NOT NULL DEFAULT 'trialing',
    billing_cycle       ENUM('monthly', 'yearly') NOT NULL DEFAULT 'monthly',
    current_period_start TIMESTAMP      NULL,
    current_period_end  TIMESTAMP       NULL,
    cancel_at           TIMESTAMP       NULL,
    cancelled_at        TIMESTAMP       NULL,
    trial_start         TIMESTAMP       NULL,
    trial_end           TIMESTAMP       NULL,
    quantity            INT UNSIGNED    NOT NULL DEFAULT 1 COMMENT 'Number of seats',
    metadata            JSON            NULL,
    created_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_sub_org (org_id),
    KEY idx_sub_status (status),
    KEY idx_sub_stripe (stripe_subscription_id),

    CONSTRAINT fk_sub_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_sub_plan FOREIGN KEY (plan_id) REFERENCES subscription_plans(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed subscription plans
INSERT INTO subscription_plans (id, name, slug, tier, price_monthly_cents, price_yearly_cents, max_devices, max_seats, max_concurrent_sessions, max_meeting_participants, max_meeting_duration_minutes, recording_enabled, recording_storage_gb, unattended_access, sso_enabled) VALUES
    (UUID(), 'Free',         'free',         'free',         0,     0,      3,   1,   1,  5,    40,  0, 0,   0, 0),
    (UUID(), 'Starter',      'starter',      'starter',      1499,  14388,  10,  5,   3,  25,   120, 1, 10,  1, 0),
    (UUID(), 'Professional', 'professional', 'professional', 3999,  38388,  50,  25,  10, 100,  480, 1, 100, 1, 0),
    (UUID(), 'Enterprise',   'enterprise',   'enterprise',   9999,  95988,  999, 999, 50, 500,  0,   1, 1000,1, 1);

-- ============================================================================
-- USAGE TRACKING
-- ============================================================================
CREATE TABLE usage_records (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    org_id          CHAR(36)        NOT NULL,
    user_id         CHAR(36)        NULL,
    metric_type     ENUM('remote_session_minutes', 'meeting_minutes', 'recording_minutes', 'storage_bytes', 'file_transfer_bytes', 'api_calls') NOT NULL,
    quantity        BIGINT UNSIGNED NOT NULL,
    period_start    DATE            NOT NULL,
    period_end      DATE            NOT NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    KEY idx_ur_org_period (org_id, period_start, period_end),
    KEY idx_ur_metric (metric_type),

    CONSTRAINT fk_ur_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- OAUTH / SSO TOKENS
-- ============================================================================
CREATE TABLE oauth_tokens (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    user_id         CHAR(36)        NOT NULL,
    provider        ENUM('google', 'microsoft', 'github', 'apple', 'saml') NOT NULL,
    provider_user_id VARCHAR(255)   NOT NULL,
    access_token    TEXT            NOT NULL COMMENT 'Encrypted',
    refresh_token   TEXT            NULL COMMENT 'Encrypted',
    token_type      VARCHAR(50)     NOT NULL DEFAULT 'Bearer',
    scope           VARCHAR(512)    NULL,
    expires_at      TIMESTAMP       NULL,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY idx_ot_provider_user (provider, provider_user_id),
    KEY idx_ot_user (user_id),

    CONSTRAINT fk_ot_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- API KEYS
-- ============================================================================
CREATE TABLE api_keys (
    id              CHAR(36)        NOT NULL DEFAULT (UUID()),
    org_id          CHAR(36)        NOT NULL,
    user_id         CHAR(36)        NOT NULL COMMENT 'Creator',
    name            VARCHAR(100)    NOT NULL,
    key_prefix      VARCHAR(8)      NOT NULL COMMENT 'First 8 chars for identification',
    key_hash        VARCHAR(255)    NOT NULL COMMENT 'SHA-256 hash of full key',
    scopes          JSON            NOT NULL DEFAULT ('[]') COMMENT 'Array of permitted scopes',
    rate_limit      INT UNSIGNED    NOT NULL DEFAULT 1000 COMMENT 'Requests per hour',
    last_used_at    TIMESTAMP       NULL,
    expires_at      TIMESTAMP       NULL,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id),
    UNIQUE KEY idx_ak_prefix (key_prefix),
    KEY idx_ak_org (org_id),
    KEY idx_ak_hash (key_hash),

    CONSTRAINT fk_ak_org FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
    CONSTRAINT fk_ak_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
```

### 3.2 Entity Relationship Summary

```
organizations  1---N  users
organizations  1---N  devices
organizations  1---N  device_groups
organizations  1---N  remote_sessions
organizations  1---N  meeting_sessions
organizations  1---N  recordings
organizations  1---N  file_transfers
organizations  1---N  audit_logs
organizations  1---1  subscriptions
users          1---N  devices (owner)
users          N---M  roles (via user_roles)
roles          N---M  permissions (via role_permissions)
devices        N---M  device_groups (via device_group_members)
devices        1---N  remote_sessions (target)
users          1---N  remote_sessions (initiator)
users          1---N  meeting_sessions (host)
meeting_sessions 1---N  meeting_participants
meeting_sessions 1---N  recordings
remote_sessions  1---N  recordings
users          1---N  file_transfers (sender)
devices        1---N  file_transfers (receiver)
subscription_plans 1---N  subscriptions
```

---

## 4. WebRTC Architecture

### 4.1 Signaling Server Design

```javascript
// services/signaling-service/SignalingServer.js
const { BaseService } = require('../shared/BaseService');
const { WebSocketManager } = require('../shared/WebSocketManager');
const { RedisManager } = require('../shared/RedisManager');

class SignalingServer extends BaseService {
  constructor() {
    super('signaling-service', 3009);
    this.rooms = new Map();      // roomId -> RoomState
    this.peerMap = new Map();    // socketId -> { userId, roomId, role }
  }

  async initialize() {
    this.redis = new RedisManager({ host: process.env.REDIS_HOST });
    const io = await this.setupWebSocket(process.env.REDIS_URL);
    this.wsManager = new WebSocketManager(io, this.redis.client, this.logger);

    this.wsManager.on('connection', (socket) => this.handleSignalingConnection(socket));
    await this.start();
  }

  handleSignalingConnection(socket) {
    // ---------- P2P Remote Control Signaling ----------

    socket.on('remote:offer', async (data) => {
      // data: { targetDeviceId, sdp, sessionId }
      const targetSockets = await this.findDeviceSockets(data.targetDeviceId);
      for (const targetSocketId of targetSockets) {
        this.io.to(targetSocketId).emit('remote:offer', {
          from: socket.userId,
          sdp: data.sdp,
          sessionId: data.sessionId,
        });
      }
      this.logger.info({ sessionId: data.sessionId }, 'Remote offer forwarded');
    });

    socket.on('remote:answer', async (data) => {
      // data: { targetUserId, sdp, sessionId }
      await this.wsManager.sendToUser(data.targetUserId, 'remote:answer', {
        from: socket.userId,
        sdp: data.sdp,
        sessionId: data.sessionId,
      });
    });

    socket.on('remote:ice-candidate', async (data) => {
      // data: { targetId, candidate, sessionId }
      await this.wsManager.sendToUser(data.targetId, 'remote:ice-candidate', {
        from: socket.userId,
        candidate: data.candidate,
        sessionId: data.sessionId,
      });
    });

    // ---------- Meeting Room Signaling (SFU) ----------

    socket.on('meeting:join', async (data) => {
      // data: { roomId, meetingCode, displayName, audioEnabled, videoEnabled }
      const room = await this.getOrCreateRoom(data.roomId);

      // Validate meeting access
      const canJoin = await this.validateMeetingAccess(socket.userId, data.roomId, data.meetingCode);
      if (!canJoin.allowed) {
        socket.emit('meeting:error', { code: 'ACCESS_DENIED', message: canJoin.reason });
        return;
      }

      socket.join(data.roomId);
      this.peerMap.set(socket.id, {
        userId: socket.userId,
        roomId: data.roomId,
        displayName: data.displayName,
        role: canJoin.role,
      });

      // Notify the SFU to create a transport for this peer
      const sfuTransport = await this.allocateSfuTransport(data.roomId, socket.id);

      // Send existing participants to the joiner
      socket.emit('meeting:room-state', {
        roomId: data.roomId,
        participants: room.getParticipants(),
        sfuTransport: sfuTransport,
      });

      // Notify all others in the room
      socket.to(data.roomId).emit('meeting:peer-joined', {
        peerId: socket.id,
        userId: socket.userId,
        displayName: data.displayName,
        role: canJoin.role,
      });

      this.logger.info({ userId: socket.userId, roomId: data.roomId }, 'Peer joined meeting');
    });

    socket.on('meeting:produce', async (data) => {
      // data: { roomId, kind ('audio'|'video'|'screen'), rtpParameters }
      // Client wants to publish a media track to the SFU
      const { producerId } = await this.sfuProduce(data.roomId, socket.id, data);

      socket.emit('meeting:produced', { producerId, kind: data.kind });

      // Notify peers that a new track is available
      socket.to(data.roomId).emit('meeting:new-producer', {
        peerId: socket.id,
        producerId,
        kind: data.kind,
        userId: socket.userId,
      });
    });

    socket.on('meeting:consume', async (data) => {
      // data: { roomId, producerId, rtpCapabilities }
      // Client wants to subscribe to a remote track from the SFU
      const consumerParams = await this.sfuConsume(data.roomId, socket.id, data);

      socket.emit('meeting:consumed', {
        producerId: data.producerId,
        ...consumerParams,
      });
    });

    socket.on('meeting:leave', async (data) => {
      await this.handleMeetingLeave(socket, data.roomId);
    });

    // ---------- Shared ----------

    socket.on('disconnect', () => {
      const peerInfo = this.peerMap.get(socket.id);
      if (peerInfo?.roomId) {
        this.handleMeetingLeave(socket, peerInfo.roomId);
      }
      this.peerMap.delete(socket.id);
    });
  }

  async handleMeetingLeave(socket, roomId) {
    socket.leave(roomId);
    socket.to(roomId).emit('meeting:peer-left', {
      peerId: socket.id,
      userId: socket.userId,
    });
    await this.releaseSfuResources(roomId, socket.id);
    this.logger.info({ userId: socket.userId, roomId }, 'Peer left meeting');
  }

  async findDeviceSockets(deviceId) {
    // Look up which sockets are connected from a specific device
    const devicePresence = await this.redis.client.hgetall(`device:sockets:${deviceId}`);
    return Object.keys(devicePresence);
  }

  async getOrCreateRoom(roomId) {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new RoomState(roomId));
    }
    return this.rooms.get(roomId);
  }
}

class RoomState {
  constructor(roomId) {
    this.roomId = roomId;
    this.participants = new Map(); // socketId -> participant info
    this.createdAt = Date.now();
  }

  addParticipant(socketId, info) {
    this.participants.set(socketId, { ...info, joinedAt: Date.now() });
  }

  removeParticipant(socketId) {
    this.participants.delete(socketId);
  }

  getParticipants() {
    return Array.from(this.participants.entries()).map(([socketId, info]) => ({
      peerId: socketId,
      ...info,
    }));
  }

  get size() {
    return this.participants.size;
  }
}

module.exports = { SignalingServer };
```

### 4.2 SFU Architecture (mediasoup)

```javascript
// services/signaling-service/SfuManager.js
const mediasoup = require('mediasoup');
const os = require('os');

class SfuManager {
  constructor(logger) {
    this.logger = logger;
    this.workers = [];
    this.nextWorkerIndex = 0;
    this.routers = new Map();    // roomId -> Router
    this.transports = new Map(); // transportId -> Transport
    this.producers = new Map();  // producerId -> Producer
    this.consumers = new Map();  // consumerId -> Consumer
  }

  async initialize() {
    const numWorkers = Math.min(os.cpus().length, 8);

    for (let i = 0; i < numWorkers; i++) {
      const worker = await mediasoup.createWorker({
        logLevel: 'warn',
        logTags: ['info', 'ice', 'dtls', 'rtp', 'srtp', 'rtcp'],
        rtcMinPort: 10000 + (i * 1000),
        rtcMaxPort: 10999 + (i * 1000),
      });

      worker.on('died', () => {
        this.logger.error({ workerId: worker.pid }, 'mediasoup Worker died, restarting...');
        setTimeout(() => this.replaceWorker(i), 2000);
      });

      this.workers.push(worker);
      this.logger.info({ workerId: worker.pid, index: i }, 'mediasoup Worker created');
    }
  }

  getNextWorker() {
    const worker = this.workers[this.nextWorkerIndex];
    this.nextWorkerIndex = (this.nextWorkerIndex + 1) % this.workers.length;
    return worker;
  }

  async getOrCreateRouter(roomId) {
    if (this.routers.has(roomId)) {
      return this.routers.get(roomId);
    }

    const worker = this.getNextWorker();
    const router = await worker.createRouter({
      mediaCodecs: [
        {
          kind: 'audio',
          mimeType: 'audio/opus',
          clockRate: 48000,
          channels: 2,
          parameters: {
            minptime: 10,
            useinbandfec: 1,
            usedtx: 1,
          },
        },
        {
          kind: 'video',
          mimeType: 'video/VP8',
          clockRate: 90000,
          parameters: {
            'x-google-start-bitrate': 1000,
          },
        },
        {
          kind: 'video',
          mimeType: 'video/VP9',
          clockRate: 90000,
          parameters: {
            'profile-id': 2,
            'x-google-start-bitrate': 1000,
          },
        },
        {
          kind: 'video',
          mimeType: 'video/H264',
          clockRate: 90000,
          parameters: {
            'packetization-mode': 1,
            'profile-level-id': '4d0032',
            'level-asymmetry-allowed': 1,
            'x-google-start-bitrate': 1000,
          },
        },
      ],
    });

    this.routers.set(roomId, router);
    this.logger.info({ roomId, routerId: router.id }, 'Router created');
    return router;
  }

  async createWebRtcTransport(roomId, peerId, direction) {
    const router = await this.getOrCreateRouter(roomId);

    const transport = await router.createWebRtcTransport({
      listenIps: [
        {
          ip: process.env.MEDIASOUP_LISTEN_IP || '0.0.0.0',
          announcedIp: process.env.MEDIASOUP_ANNOUNCED_IP || null, // Public IP
        },
      ],
      enableUdp: true,
      enableTcp: true,
      preferUdp: true,
      initialAvailableOutgoingBitrate: 1_000_000,
      minimumAvailableOutgoingBitrate: 600_000,
      maxSctpMessageSize: 262144,
      enableSctp: true,
      numSctpStreams: { OS: 1024, MIS: 1024 },
    });

    // Adaptive bitrate: monitor and adjust
    transport.on('icestatechange', (iceState) => {
      this.logger.debug({ peerId, iceState }, 'Transport ICE state change');
    });

    transport.on('dtlsstatechange', (dtlsState) => {
      if (dtlsState === 'failed' || dtlsState === 'closed') {
        this.logger.warn({ peerId, dtlsState }, 'Transport DTLS state change');
        transport.close();
      }
    });

    const transportKey = `${roomId}:${peerId}:${direction}`;
    this.transports.set(transportKey, transport);

    return {
      id: transport.id,
      iceParameters: transport.iceParameters,
      iceCandidates: transport.iceCandidates,
      dtlsParameters: transport.dtlsParameters,
      sctpParameters: transport.sctpParameters,
    };
  }

  async connectTransport(roomId, peerId, direction, dtlsParameters) {
    const transportKey = `${roomId}:${peerId}:${direction}`;
    const transport = this.transports.get(transportKey);
    if (!transport) throw new Error('Transport not found');
    await transport.connect({ dtlsParameters });
  }

  async produce(roomId, peerId, kind, rtpParameters, appData = {}) {
    const transport = this.transports.get(`${roomId}:${peerId}:send`);
    if (!transport) throw new Error('Send transport not found');

    const producer = await transport.produce({
      kind,
      rtpParameters,
      appData: { ...appData, peerId, roomId },
    });

    // Enable simulcast layers for video
    if (kind === 'video' && producer.type !== 'simple') {
      await producer.enableTraceEvent(['rtp', 'pli', 'fir', 'nack']);
    }

    this.producers.set(producer.id, producer);
    return { producerId: producer.id };
  }

  async consume(roomId, peerId, producerId, rtpCapabilities) {
    const router = this.routers.get(roomId);
    if (!router) throw new Error('Router not found');

    if (!router.canConsume({ producerId, rtpCapabilities })) {
      throw new Error('Cannot consume: incompatible RTP capabilities');
    }

    const transport = this.transports.get(`${roomId}:${peerId}:recv`);
    if (!transport) throw new Error('Recv transport not found');

    const consumer = await transport.consume({
      producerId,
      rtpCapabilities,
      paused: true, // Start paused, client resumes when ready
    });

    this.consumers.set(consumer.id, consumer);

    return {
      consumerId: consumer.id,
      producerId,
      kind: consumer.kind,
      rtpParameters: consumer.rtpParameters,
      type: consumer.type,
    };
  }

  async setConsumerPreferredLayers(consumerId, spatialLayer, temporalLayer) {
    const consumer = this.consumers.get(consumerId);
    if (consumer) {
      await consumer.setPreferredLayers({ spatialLayer, temporalLayer });
    }
  }

  async closeRoom(roomId) {
    const router = this.routers.get(roomId);
    if (router) {
      router.close();
      this.routers.delete(roomId);
    }
    // Clean up all associated transports, producers, consumers
    for (const [key, transport] of this.transports) {
      if (key.startsWith(`${roomId}:`)) {
        transport.close();
        this.transports.delete(key);
      }
    }
    this.logger.info({ roomId }, 'Room closed, all resources released');
  }
}

module.exports = { SfuManager };
```

### 4.3 TURN Server Configuration (coturn)

```ini
# /etc/turnserver.conf -- coturn configuration for RemoteDesk Pro

# Network
listening-port=3478
tls-listening-port=5349
alt-listening-port=3479
alt-tls-listening-port=5350

# External IP (replace with actual public IP or use auto-detect)
external-ip=203.0.113.50/10.0.1.50
relay-ip=10.0.1.50
listening-ip=0.0.0.0

# Relay port range
min-port=49152
max-port=65535

# TLS certificates
cert=/etc/ssl/certs/turn.remotedesk.io.pem
pkey=/etc/ssl/private/turn.remotedesk.io.key
cipher-list="ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256"
no-tlsv1
no-tlsv1_1

# Authentication
lt-cred-mech
use-auth-secret
static-auth-secret=REPLACE_WITH_SECURE_SECRET_FROM_VAULT

# Realm
realm=turn.remotedesk.io
server-name=turn.remotedesk.io

# Performance tuning
total-quota=300
bps-capacity=0
stale-nonce=600
max-bps=1500000

# Logging
log-file=/var/log/turnserver/turn.log
simple-log
new-log-timestamp

# Security
no-multicast-peers
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
denied-peer-ip=192.168.0.0-192.168.255.255
allowed-peer-ip=10.0.1.50

# Database for credentials (use Redis in production)
# redis-userdb="ip=127.0.0.1 dbname=2 password=REDIS_PASS connect_timeout=30"

fingerprint
mobility
no-cli
```

### 4.4 ICE/STUN/TURN Client Configuration

```javascript
// services/shared/webrtc-config.js

function getIceConfiguration(userRegion = 'us-east') {
  // TURN credentials are time-limited (generated server-side)
  const turnCredentials = generateTurnCredentials();

  const regionServers = {
    'us-east': {
      stun: ['stun:stun1.us-east.remotedesk.io:3478', 'stun:stun2.us-east.remotedesk.io:3478'],
      turn: ['turn:turn1.us-east.remotedesk.io:3478', 'turns:turn1.us-east.remotedesk.io:5349'],
    },
    'eu-west': {
      stun: ['stun:stun1.eu-west.remotedesk.io:3478'],
      turn: ['turn:turn1.eu-west.remotedesk.io:3478', 'turns:turn1.eu-west.remotedesk.io:5349'],
    },
    'ap-southeast': {
      stun: ['stun:stun1.ap-se.remotedesk.io:3478'],
      turn: ['turn:turn1.ap-se.remotedesk.io:3478', 'turns:turn1.ap-se.remotedesk.io:5349'],
    },
  };

  const servers = regionServers[userRegion] || regionServers['us-east'];

  return {
    iceServers: [
      // Public STUN servers as fallback
      { urls: 'stun:stun.l.google.com:19302' },
      // Regional STUN
      { urls: servers.stun },
      // Regional TURN (UDP + TCP + TLS)
      {
        urls: servers.turn,
        username: turnCredentials.username,
        credential: turnCredentials.credential,
      },
      // TURN over TCP 443 for restrictive firewalls
      {
        urls: `turns:turn1.${userRegion}.remotedesk.io:443?transport=tcp`,
        username: turnCredentials.username,
        credential: turnCredentials.credential,
      },
    ],
    iceTransportPolicy: 'all', // 'relay' to force TURN
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
    iceCandidatePoolSize: 1,
  };
}

function generateTurnCredentials() {
  const crypto = require('crypto');
  const secret = process.env.TURN_SHARED_SECRET;
  const ttl = 86400; // 24 hours
  const timestamp = Math.floor(Date.now() / 1000) + ttl;
  const username = `${timestamp}:remotedesk`;
  const hmac = crypto.createHmac('sha1', secret);
  hmac.update(username);
  const credential = hmac.digest('base64');
  return { username, credential, ttl };
}

module.exports = { getIceConfiguration, generateTurnCredentials };
```

### 4.5 Adaptive Bitrate Streaming

```javascript
// client/src/webrtc/AdaptiveBitrateController.js

class AdaptiveBitrateController {
  constructor(peerConnection, options = {}) {
    this.pc = peerConnection;
    this.options = {
      minBitrate: 100_000,       // 100 kbps floor
      maxBitrate: 8_000_000,     // 8 Mbps ceiling
      startBitrate: 1_500_000,   // 1.5 Mbps start
      probeInterval: 2000,       // Check every 2s
      rampUpFactor: 1.3,         // Increase by 30%
      rampDownFactor: 0.7,       // Decrease by 30%
      latencyThresholdMs: 150,   // Target max latency
      packetLossThreshold: 0.02, // 2% packet loss triggers ramp-down
      ...options,
    };

    this.currentBitrate = this.options.startBitrate;
    this.previousStats = null;
    this.probeTimer = null;
    this.history = []; // Rolling window of quality measurements
  }

  start() {
    this.probeTimer = setInterval(() => this.probe(), this.options.probeInterval);
  }

  stop() {
    clearInterval(this.probeTimer);
  }

  async probe() {
    const stats = await this.pc.getStats();
    let totalPacketsSent = 0;
    let totalPacketsLost = 0;
    let roundTripTime = 0;
    let availableOutgoingBitrate = 0;
    let jitter = 0;

    stats.forEach((report) => {
      if (report.type === 'outbound-rtp' && report.kind === 'video') {
        totalPacketsSent = report.packetsSent;
        if (report.qualityLimitationReason) {
          this.handleQualityLimitation(report.qualityLimitationReason);
        }
      }
      if (report.type === 'remote-inbound-rtp' && report.kind === 'video') {
        totalPacketsLost = report.packetsLost || 0;
        roundTripTime = (report.roundTripTime || 0) * 1000; // Convert to ms
        jitter = (report.jitter || 0) * 1000;
      }
      if (report.type === 'candidate-pair' && report.state === 'succeeded') {
        availableOutgoingBitrate = report.availableOutgoingBitrate || 0;
        roundTripTime = roundTripTime || (report.currentRoundTripTime || 0) * 1000;
      }
    });

    // Calculate packet loss ratio
    const packetLossRatio = totalPacketsSent > 0
      ? totalPacketsLost / totalPacketsSent
      : 0;

    // Store measurement
    this.history.push({
      timestamp: Date.now(),
      bitrate: this.currentBitrate,
      rtt: roundTripTime,
      packetLoss: packetLossRatio,
      jitter,
      availableBandwidth: availableOutgoingBitrate,
    });

    // Keep only last 30 measurements (60 seconds at 2s intervals)
    if (this.history.length > 30) this.history.shift();

    // Adaptive decision
    const newBitrate = this.calculateTargetBitrate(packetLossRatio, roundTripTime, jitter, availableOutgoingBitrate);

    if (Math.abs(newBitrate - this.currentBitrate) > this.currentBitrate * 0.1) {
      this.currentBitrate = newBitrate;
      await this.applyBitrate(newBitrate);
    }

    this.previousStats = { totalPacketsSent, totalPacketsLost, roundTripTime };
  }

  calculateTargetBitrate(packetLoss, rtt, jitter, availableBandwidth) {
    let target = this.currentBitrate;

    // Ramp down if packet loss or high latency
    if (packetLoss > this.options.packetLossThreshold) {
      target *= this.options.rampDownFactor;
    } else if (rtt > this.options.latencyThresholdMs) {
      target *= 0.85; // Gentle reduction for latency
    } else if (packetLoss < 0.005 && rtt < this.options.latencyThresholdMs * 0.5) {
      // Conditions are good -- ramp up
      target *= this.options.rampUpFactor;
    }

    // Use available bandwidth estimate as a ceiling
    if (availableBandwidth > 0) {
      target = Math.min(target, availableBandwidth * 0.85); // Use 85% of available
    }

    // Clamp to configured min/max
    return Math.max(this.options.minBitrate, Math.min(this.options.maxBitrate, Math.round(target)));
  }

  async applyBitrate(bitrate) {
    const senders = this.pc.getSenders().filter(s => s.track?.kind === 'video');

    for (const sender of senders) {
      const params = sender.getParameters();
      if (!params.encodings || params.encodings.length === 0) continue;

      // For simulcast, distribute across layers
      if (params.encodings.length > 1) {
        params.encodings[0].maxBitrate = Math.round(bitrate * 0.15); // Low
        params.encodings[1].maxBitrate = Math.round(bitrate * 0.35); // Medium
        params.encodings[2].maxBitrate = Math.round(bitrate * 0.50); // High
      } else {
        params.encodings[0].maxBitrate = bitrate;
      }

      await sender.setParameters(params);
    }
  }

  handleQualityLimitation(reason) {
    // reason: 'none', 'cpu', 'bandwidth', 'other'
    if (reason === 'cpu') {
      // Reduce resolution rather than bitrate
      this.emit('quality-limitation', { reason: 'cpu', suggestion: 'reduce_resolution' });
    } else if (reason === 'bandwidth') {
      this.currentBitrate *= 0.6;
      this.applyBitrate(this.currentBitrate);
    }
  }

  getStats() {
    return {
      currentBitrate: this.currentBitrate,
      history: this.history.slice(-10),
    };
  }
}

module.exports = { AdaptiveBitrateController };
```

---

## 5. Remote Control System

### 5.1 Screen Capture Pipeline

```
+----------+     +-----------+     +-----------+     +-----------+     +----------+
| Display  | --> | Capture   | --> | Encode    | --> | Packetize | --> | WebRTC   |
| (Screen) |     | Engine    |     | (H.264/   |     | (RTP)     |     | DataCh/  |
|          |     | (Platform |     |  VP9/AV1) |     |           |     | Track    |
|          |     |  Specific)|     |           |     |           |     |          |
+----------+     +-----------+     +-----------+     +-----------+     +----------+
                      |
              +-------+--------+
              |       |        |
         Windows   macOS    Linux
         DXGI     SCStream  PipeWire/
         Dup.     API       X11 SHM
```

#### Platform-Specific Capture Implementation

```cpp
// native/screen-capture/windows/DxgiCapture.h
// Windows: Desktop Duplication API (DXGI 1.2+)

#include <d3d11.h>
#include <dxgi1_2.h>
#include <wrl/client.h>

class DxgiCapture {
public:
    struct CaptureConfig {
        int monitorIndex = 0;
        int maxFps = 60;
        bool captureMouseCursor = true;
        int quality = 80;         // 0-100
        int maxWidth = 0;         // 0 = native resolution
        int maxHeight = 0;
    };

    struct CapturedFrame {
        uint8_t* data;
        size_t dataSize;
        int width;
        int height;
        int stride;
        int64_t timestampMs;
        bool cursorVisible;
        int cursorX;
        int cursorY;
        bool desktopChanged;      // Resolution/rotation changed
    };

    bool Initialize(const CaptureConfig& config) {
        // Create D3D11 device
        D3D_FEATURE_LEVEL featureLevel;
        HRESULT hr = D3D11CreateDevice(
            nullptr,
            D3D_DRIVER_TYPE_HARDWARE,
            nullptr,
            D3D11_CREATE_DEVICE_BGRA_SUPPORT,
            nullptr, 0,
            D3D11_SDK_VERSION,
            &device_,
            &featureLevel,
            &context_
        );
        if (FAILED(hr)) return false;

        // Get DXGI adapter and output
        Microsoft::WRL::ComPtr<IDXGIDevice> dxgiDevice;
        device_.As(&dxgiDevice);

        Microsoft::WRL::ComPtr<IDXGIAdapter> adapter;
        dxgiDevice->GetAdapter(&adapter);

        Microsoft::WRL::ComPtr<IDXGIOutput> output;
        adapter->EnumOutputs(config.monitorIndex, &output);

        Microsoft::WRL::ComPtr<IDXGIOutput1> output1;
        output.As(&output1);

        hr = output1->DuplicateOutput(device_.Get(), &duplication_);
        return SUCCEEDED(hr);
    }

    bool CaptureFrame(CapturedFrame& frame) {
        Microsoft::WRL::ComPtr<IDXGIResource> resource;
        DXGI_OUTDUPL_FRAME_INFO frameInfo;

        HRESULT hr = duplication_->AcquireNextFrame(100, &frameInfo, &resource);
        if (hr == DXGI_ERROR_WAIT_TIMEOUT) return false;
        if (FAILED(hr)) {
            // Handle desktop switch, UAC, etc.
            ReInitialize();
            return false;
        }

        // Get the ID3D11Texture2D from the resource
        Microsoft::WRL::ComPtr<ID3D11Texture2D> texture;
        resource.As(&texture);

        // Copy to staging texture for CPU access
        D3D11_TEXTURE2D_DESC desc;
        texture->GetDesc(&desc);

        if (!stagingTexture_ || desc.Width != lastWidth_ || desc.Height != lastHeight_) {
            CreateStagingTexture(desc.Width, desc.Height);
        }

        context_->CopyResource(stagingTexture_.Get(), texture.Get());

        // Map for reading
        D3D11_MAPPED_SUBRESOURCE mapped;
        context_->Map(stagingTexture_.Get(), 0, D3D11_MAP_READ, 0, &mapped);

        frame.data = static_cast<uint8_t*>(mapped.pData);
        frame.dataSize = mapped.RowPitch * desc.Height;
        frame.width = desc.Width;
        frame.height = desc.Height;
        frame.stride = mapped.RowPitch;
        frame.timestampMs = frameInfo.LastPresentTime.QuadPart / 10000;

        context_->Unmap(stagingTexture_.Get(), 0);
        duplication_->ReleaseFrame();

        return true;
    }

private:
    Microsoft::WRL::ComPtr<ID3D11Device> device_;
    Microsoft::WRL::ComPtr<ID3D11DeviceContext> context_;
    Microsoft::WRL::ComPtr<IDXGIOutputDuplication> duplication_;
    Microsoft::WRL::ComPtr<ID3D11Texture2D> stagingTexture_;
    int lastWidth_ = 0, lastHeight_ = 0;
};
```

```swift
// native/screen-capture/macos/ScreenCaptureKit.swift
// macOS: ScreenCaptureKit (macOS 12.3+) with CGDisplayStream fallback

import ScreenCaptureKit
import CoreMedia
import VideoToolbox

class MacScreenCapture: NSObject, SCStreamDelegate, SCStreamOutput {
    struct Config {
        var displayID: CGDirectDisplayID = CGMainDisplayID()
        var maxFps: Int = 60
        var quality: Double = 0.8
        var captureMouseCursor: Bool = true
        var scaleFactor: CGFloat = 1.0  // For HiDPI downscaling
    }

    private var stream: SCStream?
    private var config: Config
    var onFrame: ((CMSampleBuffer) -> Void)?

    init(config: Config) {
        self.config = config
        super.init()
    }

    func startCapture() async throws {
        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)

        guard let display = content.displays.first(where: { $0.displayID == config.displayID }) else {
            throw CaptureError.displayNotFound
        }

        let filter = SCContentFilter(display: display, excludingWindows: [])

        let streamConfig = SCStreamConfiguration()
        streamConfig.width = Int(display.width * config.scaleFactor)
        streamConfig.height = Int(display.height * config.scaleFactor)
        streamConfig.minimumFrameInterval = CMTime(value: 1, timescale: CMTimeScale(config.maxFps))
        streamConfig.pixelFormat = kCVPixelFormatType_32BGRA
        streamConfig.showsCursor = config.captureMouseCursor
        streamConfig.queueDepth = 5
        streamConfig.colorSpaceName = CGColorSpace.sRGB

        stream = SCStream(filter: filter, configuration: streamConfig, delegate: self)

        try stream?.addStreamOutput(self, type: .screen, sampleHandlerQueue: DispatchQueue(
            label: "com.remotedesk.capture",
            qos: .userInteractive
        ))

        try await stream?.startCapture()
    }

    func stopCapture() async throws {
        try await stream?.stopCapture()
        stream = nil
    }

    // SCStreamOutput delegate
    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .screen, sampleBuffer.isValid else { return }
        onFrame?(sampleBuffer)
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        // Handle capture interruption (e.g., display disconnect)
    }
}
```

### 5.2 Input Injection

```javascript
// native/input-injector/InputInjector.js
// N-API bindings to platform-specific input injection

const { platform } = process;

class InputInjector {
  constructor() {
    // Load platform-specific native addon
    switch (platform) {
      case 'win32':
        this.native = require('./build/Release/input_win32.node');
        break;
      case 'darwin':
        this.native = require('./build/Release/input_darwin.node');
        break;
      case 'linux':
        this.native = require('./build/Release/input_linux.node');
        break;
      default:
        throw new Error(`Unsupported platform: ${platform}`);
    }
  }

  /**
   * Inject an input event on the host machine.
   * Events arrive from the remote viewer and are replayed locally.
   *
   * @param {Object} event
   * @param {string} event.type - 'mousemove'|'mousedown'|'mouseup'|'click'|'dblclick'|
   *                               'scroll'|'keydown'|'keyup'|'keypress'
   * @param {number} event.x - Normalized X coordinate (0.0 - 1.0)
   * @param {number} event.y - Normalized Y coordinate (0.0 - 1.0)
   * @param {number} event.button - Mouse button (0=left, 1=middle, 2=right)
   * @param {number} event.deltaX - Scroll delta X
   * @param {number} event.deltaY - Scroll delta Y
   * @param {string} event.key - Key identifier (e.g., 'a', 'Enter', 'Control')
   * @param {number} event.keyCode - Virtual key code
   * @param {number} event.monitorIndex - Target monitor (for multi-monitor)
   * @param {Object} event.modifiers - { ctrl, alt, shift, meta }
   */
  inject(event) {
    const { displays } = this.getDisplayLayout();
    const targetDisplay = displays[event.monitorIndex || 0];
    if (!targetDisplay) return { success: false, error: 'Invalid monitor index' };

    // Convert normalized coordinates to absolute screen coordinates
    const absX = targetDisplay.x + (event.x * targetDisplay.width);
    const absY = targetDisplay.y + (event.y * targetDisplay.height);

    switch (event.type) {
      case 'mousemove':
        return this.native.mouseMove(absX, absY);

      case 'mousedown':
        this.native.mouseMove(absX, absY);
        return this.native.mouseDown(event.button || 0);

      case 'mouseup':
        this.native.mouseMove(absX, absY);
        return this.native.mouseUp(event.button || 0);

      case 'click':
        this.native.mouseMove(absX, absY);
        this.native.mouseDown(event.button || 0);
        return this.native.mouseUp(event.button || 0);

      case 'dblclick':
        this.native.mouseMove(absX, absY);
        this.native.mouseDown(0);
        this.native.mouseUp(0);
        this.native.mouseDown(0);
        return this.native.mouseUp(0);

      case 'scroll':
        this.native.mouseMove(absX, absY);
        return this.native.mouseScroll(event.deltaX || 0, event.deltaY || 0);

      case 'keydown':
        this.applyModifiers(event.modifiers, 'down');
        return this.native.keyDown(event.keyCode);

      case 'keyup':
        const result = this.native.keyUp(event.keyCode);
        this.applyModifiers(event.modifiers, 'up');
        return result;

      case 'keypress':
        // Full press-release cycle
        this.applyModifiers(event.modifiers, 'down');
        this.native.keyDown(event.keyCode);
        this.native.keyUp(event.keyCode);
        this.applyModifiers(event.modifiers, 'up');
        return { success: true };

      default:
        return { success: false, error: `Unknown event type: ${event.type}` };
    }
  }

  applyModifiers(modifiers, action) {
    if (!modifiers) return;
    const fn = action === 'down' ? 'keyDown' : 'keyUp';
    if (modifiers.ctrl) this.native[fn](0x11);   // VK_CONTROL
    if (modifiers.alt) this.native[fn](0x12);    // VK_MENU
    if (modifiers.shift) this.native[fn](0x10);  // VK_SHIFT
    if (modifiers.meta) this.native[fn](0x5B);   // VK_LWIN
  }

  getDisplayLayout() {
    return this.native.getDisplayLayout();
  }
}

module.exports = { InputInjector };
```

### 5.3 Multi-Monitor Handling

```javascript
// client/src/remote/MultiMonitorManager.js

class MultiMonitorManager {
  constructor(signalingSocket) {
    this.socket = signalingSocket;
    this.displays = [];           // Remote host's display configuration
    this.activeDisplayIndex = 0;  // Currently viewed display
    this.viewMode = 'single';     // 'single' | 'all' | 'extended'
    this.streams = new Map();     // displayIndex -> MediaStream
  }

  /**
   * Receive display layout from the remote host.
   * Called when the session starts and whenever the host's displays change.
   */
  setDisplayLayout(displays) {
    this.displays = displays.map((d, i) => ({
      index: i,
      id: d.id,
      width: d.width,
      height: d.height,
      x: d.x,
      y: d.y,
      scaleFactor: d.scaleFactor,
      isPrimary: d.isPrimary,
      name: d.name || `Display ${i + 1}`,
    }));

    // Calculate combined bounds for 'all' view mode
    this.combinedBounds = this.calculateCombinedBounds();
  }

  calculateCombinedBounds() {
    if (this.displays.length === 0) return { x: 0, y: 0, width: 1920, height: 1080 };

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const d of this.displays) {
      minX = Math.min(minX, d.x);
      minY = Math.min(minY, d.y);
      maxX = Math.max(maxX, d.x + d.width);
      maxY = Math.max(maxY, d.y + d.height);
    }
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }

  /**
   * Switch which display the viewer is looking at.
   */
  switchDisplay(displayIndex) {
    if (displayIndex < 0 || displayIndex >= this.displays.length) return;
    this.activeDisplayIndex = displayIndex;
    // Tell the host to capture and stream the selected display
    this.socket.emit('remote:switch-display', {
      displayIndex,
      viewMode: this.viewMode,
    });
  }

  /**
   * Map viewer mouse coordinates to the correct position on the correct
   * display on the remote host.
   */
  mapCoordinates(viewerX, viewerY, viewerWidth, viewerHeight) {
    if (this.viewMode === 'single') {
      const display = this.displays[this.activeDisplayIndex];
      return {
        monitorIndex: this.activeDisplayIndex,
        x: viewerX / viewerWidth,
        y: viewerY / viewerHeight,
      };
    }

    if (this.viewMode === 'all') {
      // Map viewer coordinates across combined virtual display
      const normalizedX = viewerX / viewerWidth;
      const normalizedY = viewerY / viewerHeight;
      const absoluteX = this.combinedBounds.x + (normalizedX * this.combinedBounds.width);
      const absoluteY = this.combinedBounds.y + (normalizedY * this.combinedBounds.height);

      // Find which display these absolute coordinates fall on
      for (let i = 0; i < this.displays.length; i++) {
        const d = this.displays[i];
        if (absoluteX >= d.x && absoluteX < d.x + d.width &&
            absoluteY >= d.y && absoluteY < d.y + d.height) {
          return {
            monitorIndex: i,
            x: (absoluteX - d.x) / d.width,
            y: (absoluteY - d.y) / d.height,
          };
        }
      }
    }

    // Fallback
    return { monitorIndex: 0, x: viewerX / viewerWidth, y: viewerY / viewerHeight };
  }
}

module.exports = { MultiMonitorManager };
```

### 5.4 Adaptive Resolution Algorithm

```javascript
// client/src/remote/AdaptiveResolution.js

class AdaptiveResolutionController {
  constructor(encoder, options = {}) {
    this.encoder = encoder;
    this.options = {
      nativeWidth: 1920,
      nativeHeight: 1080,
      minScale: 0.25,         // 480x270 minimum
      maxScale: 1.0,          // Native resolution maximum
      targetFps: 30,
      minAcceptableFps: 15,
      targetLatencyMs: 50,
      maxLatencyMs: 200,
      measureInterval: 3000,  // Evaluate every 3 seconds
      ...options,
    };

    this.currentScale = 0.75;
    this.currentFps = this.options.targetFps;
    this.metrics = { avgFps: 30, avgLatency: 40, avgBandwidth: 0 };
  }

  /**
   * Called periodically with connection metrics.
   * Returns the new resolution and FPS to use.
   */
  evaluate(metrics) {
    this.metrics = metrics;
    const { avgFps, avgLatency, packetLoss, availableBandwidth } = metrics;

    let newScale = this.currentScale;
    let newFps = this.currentFps;

    // Priority 1: If latency is too high, reduce resolution aggressively
    if (avgLatency > this.options.maxLatencyMs) {
      newScale = Math.max(this.options.minScale, this.currentScale * 0.6);
      newFps = Math.max(15, this.currentFps - 5);
    }
    // Priority 2: If FPS is too low, reduce resolution
    else if (avgFps < this.options.minAcceptableFps) {
      newScale = Math.max(this.options.minScale, this.currentScale - 0.1);
    }
    // Priority 3: If packet loss is high, reduce both
    else if (packetLoss > 0.05) {
      newScale = Math.max(this.options.minScale, this.currentScale * 0.8);
      newFps = Math.max(15, this.currentFps - 5);
    }
    // Conditions are good -- try to increase quality
    else if (avgLatency < this.options.targetLatencyMs * 0.5 && avgFps >= this.options.targetFps * 0.9) {
      newScale = Math.min(this.options.maxScale, this.currentScale + 0.05);
      newFps = Math.min(60, this.currentFps + 5);
    }

    // Estimate if bandwidth can support the target resolution
    const estimatedBitsPerFrame = (this.options.nativeWidth * newScale) *
      (this.options.nativeHeight * newScale) * 0.07; // ~0.07 bits per pixel (H.264 estimate)
    const estimatedBps = estimatedBitsPerFrame * newFps;

    if (availableBandwidth > 0 && estimatedBps > availableBandwidth * 0.85) {
      // Scale down to fit within bandwidth
      const bandwidthScale = Math.sqrt((availableBandwidth * 0.85) / (estimatedBitsPerFrame * newFps));
      newScale = Math.max(this.options.minScale, newScale * bandwidthScale);
    }

    // Apply changes
    const changed = Math.abs(newScale - this.currentScale) > 0.02 || Math.abs(newFps - this.currentFps) > 2;
    this.currentScale = newScale;
    this.currentFps = Math.round(newFps);

    const result = {
      width: Math.round(this.options.nativeWidth * this.currentScale),
      height: Math.round(this.options.nativeHeight * this.currentScale),
      fps: this.currentFps,
      scale: this.currentScale,
      changed,
    };

    return result;
  }

  /**
   * Resolution presets for quick manual override.
   */
  static PRESETS = {
    'auto':       { scale: null, fps: null },          // Adaptive
    'native':     { scale: 1.0,  fps: 60 },           // Best quality
    'high':       { scale: 0.75, fps: 30 },           // 1440x810 @ 30
    'balanced':   { scale: 0.5,  fps: 30 },           // 960x540 @ 30
    'low':        { scale: 0.35, fps: 24 },           // 672x378 @ 24
    'ultra-low':  { scale: 0.25, fps: 15 },           // 480x270 @ 15
  };
}

module.exports = { AdaptiveResolutionController };
```

### 5.5 Clipboard Sync and File System Access

```javascript
// services/session-service/ClipboardSync.js

class ClipboardSync {
  constructor(sessionSocket, encryptionKey) {
    this.socket = sessionSocket;
    this.cipher = encryptionKey;
    this.lastClipboardHash = null;
    this.syncEnabled = true;
    this.pollInterval = null;
  }

  startPolling(intervalMs = 500) {
    this.pollInterval = setInterval(async () => {
      if (!this.syncEnabled) return;

      const clipboardData = await this.readLocalClipboard();
      const hash = this.hashContent(clipboardData);

      if (hash !== this.lastClipboardHash) {
        this.lastClipboardHash = hash;
        this.sendClipboardUpdate(clipboardData);
      }
    }, intervalMs);
  }

  stopPolling() {
    clearInterval(this.pollInterval);
  }

  async readLocalClipboard() {
    // Electron IPC call to main process
    return await window.electronAPI.clipboardRead();
  }

  sendClipboardUpdate(data) {
    const encrypted = this.encrypt(JSON.stringify(data));
    this.socket.emit('clipboard:update', {
      data: encrypted,
      timestamp: Date.now(),
      contentTypes: Object.keys(data).filter(k => data[k] !== null),
    });
  }

  onRemoteClipboardUpdate(handler) {
    this.socket.on('clipboard:update', (msg) => {
      const decrypted = JSON.parse(this.decrypt(msg.data));
      // Prevent echo: don't overwrite if we just sent this
      const hash = this.hashContent(decrypted);
      if (hash !== this.lastClipboardHash) {
        this.lastClipboardHash = hash;
        handler(decrypted);
      }
    });
  }

  encrypt(plaintext) {
    const crypto = require('crypto');
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.cipher, iv);
    let encrypted = cipher.update(plaintext, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    const authTag = cipher.getAuthTag().toString('base64');
    return { iv: iv.toString('base64'), data: encrypted, tag: authTag };
  }

  decrypt(encryptedObj) {
    const crypto = require('crypto');
    const iv = Buffer.from(encryptedObj.iv, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', this.cipher, iv);
    decipher.setAuthTag(Buffer.from(encryptedObj.tag, 'base64'));
    let decrypted = decipher.update(encryptedObj.data, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  hashContent(data) {
    const crypto = require('crypto');
    return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
  }
}

module.exports = { ClipboardSync };
```

### 5.6 Low-Latency Encoding Pipeline

```javascript
// native/encoder/EncoderPipeline.js

class EncoderPipeline {
  constructor(options = {}) {
    this.config = {
      codec: options.codec || 'h264',      // h264, vp9, av1
      hardwareAccel: options.hwAccel !== false, // Use GPU when available
      preset: options.preset || 'ultrafast', // h264 preset
      tune: options.tune || 'zerolatency',
      profile: options.profile || 'baseline', // baseline for max compat
      level: options.level || '4.0',
      pixelFormat: options.pixelFormat || 'yuv420p',
      keyframeInterval: options.keyframeInterval || 60, // I-frame every 60 frames
      bFrames: 0,                                        // No B-frames for lowest latency
      threads: options.threads || 2,
      slicedThreads: true,
      ...options,
    };

    this.encoder = null;
    this.hwEncoder = null;
  }

  /**
   * Returns FFmpeg-compatible encoder parameters based on codec and capabilities.
   */
  getEncoderParams() {
    const base = {
      h264: {
        software: {
          codec: 'libx264',
          params: {
            preset: this.config.preset,
            tune: this.config.tune,
            profile: this.config.profile,
            level: this.config.level,
            'x264-params': [
              `keyint=${this.config.keyframeInterval}`,
              `min-keyint=${this.config.keyframeInterval}`,
              'scenecut=0',
              'bframes=0',
              `threads=${this.config.threads}`,
              'sliced-threads=1',
              'rc-lookahead=0',
              'sync-lookahead=0',
              'intra-refresh=1',       // Gradual intra refresh instead of full I-frames
              'nal-hrd=cbr',
            ].join(':'),
          },
        },
        nvidia: {
          codec: 'h264_nvenc',
          params: {
            preset: 'p1',             // Fastest NVENC preset
            tune: 'ull',              // Ultra low latency
            profile: 'baseline',
            rc: 'cbr',
            'b:v': '2M',
            maxrate: '4M',
            bufsize: '500K',          // Small buffer = low latency
            'gpu': 0,
            zerolatency: 1,
            delay: 0,
          },
        },
        quicksync: {
          codec: 'h264_qsv',
          params: {
            preset: 'veryfast',
            profile: 'baseline',
            'look_ahead': 0,
            'async_depth': 1,
          },
        },
        videotoolbox: {
          codec: 'h264_videotoolbox',
          params: {
            profile_level: 'baseline_auto',
            realtime: 1,
            allow_sw: 0,
          },
        },
      },
      vp9: {
        software: {
          codec: 'libvpx-vp9',
          params: {
            'cpu-used': 8,            // Fastest VP9 mode
            'deadline': 'realtime',
            'lag-in-frames': 0,
            'error-resilient': 1,
            'row-mt': 1,
            'tile-columns': 2,
            'frame-parallel': 1,
          },
        },
      },
    };

    const codecConfig = base[this.config.codec];
    if (!codecConfig) throw new Error(`Unsupported codec: ${this.config.codec}`);

    // Detect hardware acceleration availability
    if (this.config.hardwareAccel) {
      if (this.isNvidiaAvailable() && codecConfig.nvidia) return codecConfig.nvidia;
      if (this.isQuickSyncAvailable() && codecConfig.quicksync) return codecConfig.quicksync;
      if (process.platform === 'darwin' && codecConfig.videotoolbox) return codecConfig.videotoolbox;
    }

    return codecConfig.software;
  }

  isNvidiaAvailable() {
    try {
      const { execSync } = require('child_process');
      execSync('nvidia-smi', { stdio: 'pipe' });
      return true;
    } catch {
      return false;
    }
  }

  isQuickSyncAvailable() {
    try {
      const { execSync } = require('child_process');
      const result = execSync('vainfo 2>/dev/null || true', { stdio: 'pipe' }).toString();
      return result.includes('iHD') || result.includes('i965');
    } catch {
      return false;
    }
  }
}

module.exports = { EncoderPipeline };
```

---

## 6. Meeting System

### 6.1 Video/Audio Conferencing Core

```javascript
// client/src/meeting/MeetingClient.js
import { EventEmitter } from 'events';
import { Device } from 'mediasoup-client';

class MeetingClient extends EventEmitter {
  constructor(signalingSocket) {
    super();
    this.socket = signalingSocket;
    this.device = new Device();
    this.sendTransport = null;
    this.recvTransport = null;
    this.producers = new Map();    // kind -> Producer
    this.consumers = new Map();    // consumerId -> Consumer
    this.localStream = null;
    this.roomId = null;
  }

  async joinRoom(roomId, displayName, mediaConstraints) {
    this.roomId = roomId;

    // Step 1: Request router RTP capabilities from the server
    const routerCapabilities = await this.request('meeting:get-router-capabilities', { roomId });
    await this.device.load({ routerRtpCapabilities: routerCapabilities });

    // Step 2: Create send transport
    const sendTransportInfo = await this.request('meeting:create-transport', { roomId, direction: 'send' });
    this.sendTransport = this.device.createSendTransport(sendTransportInfo);

    this.sendTransport.on('connect', async ({ dtlsParameters }, callback, errback) => {
      try {
        await this.request('meeting:connect-transport', {
          roomId, transportId: this.sendTransport.id, dtlsParameters, direction: 'send',
        });
        callback();
      } catch (err) { errback(err); }
    });

    this.sendTransport.on('produce', async ({ kind, rtpParameters, appData }, callback, errback) => {
      try {
        const { producerId } = await this.request('meeting:produce', {
          roomId, transportId: this.sendTransport.id, kind, rtpParameters, appData,
        });
        callback({ id: producerId });
      } catch (err) { errback(err); }
    });

    // Step 3: Create receive transport
    const recvTransportInfo = await this.request('meeting:create-transport', { roomId, direction: 'recv' });
    this.recvTransport = this.device.createRecvTransport(recvTransportInfo);

    this.recvTransport.on('connect', async ({ dtlsParameters }, callback, errback) => {
      try {
        await this.request('meeting:connect-transport', {
          roomId, transportId: this.recvTransport.id, dtlsParameters, direction: 'recv',
        });
        callback();
      } catch (err) { errback(err); }
    });

    // Step 4: Join the room
    const roomState = await this.request('meeting:join', {
      roomId, displayName,
      rtpCapabilities: this.device.rtpCapabilities,
    });

    // Step 5: Produce local media
    if (mediaConstraints.audio) await this.produceAudio();
    if (mediaConstraints.video) await this.produceVideo();

    // Step 6: Consume existing producers
    for (const peer of roomState.participants) {
      for (const producer of peer.producers || []) {
        await this.consume(producer.producerId, peer.peerId);
      }
    }

    // Step 7: Listen for new producers
    this.socket.on('meeting:new-producer', async ({ peerId, producerId, kind }) => {
      await this.consume(producerId, peerId);
    });

    this.socket.on('meeting:peer-left', ({ peerId }) => {
      this.removeConsumersForPeer(peerId);
      this.emit('peer-left', peerId);
    });

    return roomState;
  }

  async produceAudio() {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        sampleRate: 48000,
        channelCount: 1,
      },
    });

    const track = stream.getAudioTracks()[0];
    const producer = await this.sendTransport.produce({ track, codecOptions: { opusStereo: false, opusDtx: true } });
    this.producers.set('audio', producer);
    return producer;
  }

  async produceVideo() {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280, max: 1920 },
        height: { ideal: 720, max: 1080 },
        frameRate: { ideal: 30, max: 60 },
        facingMode: 'user',
      },
    });

    const track = stream.getVideoTracks()[0];
    const producer = await this.sendTransport.produce({
      track,
      encodings: [
        { rid: 'r0', scalabilityMode: 'L1T3', maxBitrate: 100_000 },   // Low
        { rid: 'r1', scalabilityMode: 'L1T3', maxBitrate: 500_000 },   // Medium
        { rid: 'r2', scalabilityMode: 'L1T3', maxBitrate: 1_500_000 }, // High
      ],
      codecOptions: { videoGoogleStartBitrate: 1000 },
    });
    this.producers.set('video', producer);
    return producer;
  }

  async shareScreen() {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        width: { max: 1920 },
        height: { max: 1080 },
        frameRate: { max: 30 },
        cursor: 'always',
      },
      audio: true, // System audio sharing
    });

    const videoTrack = stream.getVideoTracks()[0];
    const producer = await this.sendTransport.produce({
      track: videoTrack,
      appData: { type: 'screen' },
      encodings: [{ maxBitrate: 5_000_000 }],
      codecOptions: { videoGoogleStartBitrate: 1000 },
    });

    videoTrack.onended = () => {
      producer.close();
      this.producers.delete('screen');
      this.emit('screen-share-ended');
    };

    this.producers.set('screen', producer);

    // Also share system audio if available
    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) {
      const audioProducer = await this.sendTransport.produce({
        track: audioTrack,
        appData: { type: 'screen-audio' },
      });
      this.producers.set('screen-audio', audioProducer);
    }

    return producer;
  }

  async consume(producerId, peerId) {
    const consumerInfo = await this.request('meeting:consume', {
      roomId: this.roomId,
      producerId,
      rtpCapabilities: this.device.rtpCapabilities,
    });

    const consumer = await this.recvTransport.consume({
      id: consumerInfo.consumerId,
      producerId: consumerInfo.producerId,
      kind: consumerInfo.kind,
      rtpParameters: consumerInfo.rtpParameters,
    });

    consumer.peerId = peerId;
    this.consumers.set(consumer.id, consumer);

    // Resume the consumer (started paused)
    await this.request('meeting:consumer-resume', { consumerId: consumer.id });

    this.emit('new-consumer', { consumer, peerId });
    return consumer;
  }

  request(event, data) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Request timeout')), 10000);
      this.socket.emit(event, data, (response) => {
        clearTimeout(timeout);
        if (response.error) reject(new Error(response.error));
        else resolve(response);
      });
    });
  }

  async leaveRoom() {
    for (const [, producer] of this.producers) producer.close();
    for (const [, consumer] of this.consumers) consumer.close();
    this.sendTransport?.close();
    this.recvTransport?.close();
    this.socket.emit('meeting:leave', { roomId: this.roomId });
  }
}

export default MeetingClient;
```

### 6.2 Recording Pipeline

```javascript
// services/recording-service/RecordingPipeline.js
const { spawn } = require('child_process');
const { S3Client, PutObjectCommand, CreateMultipartUploadCommand, UploadPartCommand, CompleteMultipartUploadCommand } = require('@aws-sdk/client-s3');
const { Writable, PassThrough } = require('stream');

class RecordingPipeline {
  constructor(config) {
    this.config = config;
    this.s3 = new S3Client({ region: config.awsRegion });
    this.ffmpegProcess = null;
    this.uploadStream = null;
    this.isRecording = false;
    this.metadata = {};
  }

  /**
   * Start server-side composite recording.
   * The SFU routes plain RTP to this pipeline's input.
   */
  async startCompositeRecording(roomId, layout = 'grid') {
    const outputKey = `recordings/${roomId}/${Date.now()}.mp4`;
    this.metadata = { roomId, startedAt: Date.now(), outputKey };

    // FFmpeg command for compositing multiple RTP inputs
    // In production, use a dedicated media compositor like GStreamer or custom solution
    const ffmpegArgs = [
      '-y',
      // Audio input (mixed via SFU)
      '-f', 's16le', '-ar', '48000', '-ac', '1', '-i', 'pipe:3',
      // Video input (composited frame from SFU or layout engine)
      '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', '1920x1080', '-r', '30', '-i', 'pipe:4',
      // Encoding settings
      '-c:v', 'libx264', '-preset', 'faster', '-crf', '23',
      '-profile:v', 'high', '-level', '4.1',
      '-c:a', 'aac', '-b:a', '128k', '-ar', '44100',
      '-movflags', '+frag_keyframe+empty_moov+faststart',
      '-f', 'mp4',
      'pipe:1', // Output to stdout for streaming upload
    ];

    this.ffmpegProcess = spawn('ffmpeg', ffmpegArgs, {
      stdio: ['pipe', 'pipe', 'pipe', 'pipe', 'pipe'],
    });

    // Stream directly to S3 using multipart upload
    this.uploadStream = new S3StreamingUploader(this.s3, {
      Bucket: this.config.s3Bucket,
      Key: outputKey,
      ContentType: 'video/mp4',
      ServerSideEncryption: 'aws:kms',
      SSEKMSKeyId: this.config.kmsKeyId,
    });

    this.ffmpegProcess.stdout.pipe(this.uploadStream);

    this.ffmpegProcess.stderr.on('data', (data) => {
      const log = data.toString();
      // Parse FFmpeg progress: frame=, fps=, size=, time=, bitrate=
      const timeMatch = log.match(/time=(\d+:\d+:\d+\.\d+)/);
      if (timeMatch) {
        this.metadata.currentDuration = timeMatch[1];
      }
    });

    this.ffmpegProcess.on('exit', (code) => {
      this.isRecording = false;
      if (code !== 0) {
        console.error(`FFmpeg exited with code ${code}`);
      }
    });

    this.isRecording = true;
    return { recordingId: outputKey, status: 'recording' };
  }

  writeAudioFrame(audioBuffer) {
    if (this.ffmpegProcess && this.isRecording) {
      this.ffmpegProcess.stdio[3].write(audioBuffer);
    }
  }

  writeVideoFrame(videoBuffer) {
    if (this.ffmpegProcess && this.isRecording) {
      this.ffmpegProcess.stdio[4].write(videoBuffer);
    }
  }

  async stopRecording() {
    if (!this.isRecording) return;

    // Close input pipes to signal FFmpeg to finalize
    this.ffmpegProcess.stdio[3].end();
    this.ffmpegProcess.stdio[4].end();

    return new Promise((resolve) => {
      this.ffmpegProcess.on('exit', async () => {
        await this.uploadStream.finalize();
        this.isRecording = false;
        resolve({
          outputKey: this.metadata.outputKey,
          duration: this.metadata.currentDuration,
        });
      });
    });
  }
}

class S3StreamingUploader extends Writable {
  constructor(s3Client, params) {
    super();
    this.s3 = s3Client;
    this.params = params;
    this.uploadId = null;
    this.partNumber = 1;
    this.parts = [];
    this.buffer = Buffer.alloc(0);
    this.minPartSize = 5 * 1024 * 1024; // 5MB minimum for S3 multipart
    this.initialized = false;
  }

  async _write(chunk, encoding, callback) {
    try {
      if (!this.initialized) {
        const { UploadId } = await this.s3.send(new CreateMultipartUploadCommand(this.params));
        this.uploadId = UploadId;
        this.initialized = true;
      }

      this.buffer = Buffer.concat([this.buffer, chunk]);

      if (this.buffer.length >= this.minPartSize) {
        await this.uploadPart(this.buffer);
        this.buffer = Buffer.alloc(0);
      }

      callback();
    } catch (err) {
      callback(err);
    }
  }

  async uploadPart(data) {
    const { ETag } = await this.s3.send(new UploadPartCommand({
      Bucket: this.params.Bucket,
      Key: this.params.Key,
      UploadId: this.uploadId,
      PartNumber: this.partNumber,
      Body: data,
    }));
    this.parts.push({ PartNumber: this.partNumber, ETag });
    this.partNumber++;
  }

  async finalize() {
    // Upload remaining buffer
    if (this.buffer.length > 0) {
      await this.uploadPart(this.buffer);
    }

    await this.s3.send(new CompleteMultipartUploadCommand({
      Bucket: this.params.Bucket,
      Key: this.params.Key,
      UploadId: this.uploadId,
      MultipartUpload: { Parts: this.parts },
    }));
  }
}

module.exports = { RecordingPipeline };
```

### 6.3 Live Annotation / Whiteboard

```javascript
// client/src/meeting/Whiteboard.js
import React, { useRef, useEffect, useCallback, useState } from 'react';

class WhiteboardEngine {
  constructor(canvas, socket, roomId) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.socket = socket;
    this.roomId = roomId;

    this.isDrawing = false;
    this.tool = 'pen';           // pen, highlighter, eraser, text, shape, pointer
    this.color = '#FF0000';
    this.lineWidth = 3;
    this.opacity = 1.0;

    this.undoStack = [];
    this.redoStack = [];
    this.currentStroke = null;
    this.elements = [];          // All whiteboard elements (synced)

    this.setupEventListeners();
    this.setupSocketListeners();
  }

  setupEventListeners() {
    const getCoords = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
        pressure: e.pressure || 0.5,
      };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDrawing = true;
      const point = getCoords(e);

      this.currentStroke = {
        id: crypto.randomUUID(),
        tool: this.tool,
        color: this.color,
        lineWidth: this.lineWidth,
        opacity: this.tool === 'highlighter' ? 0.3 : this.opacity,
        points: [point],
        timestamp: Date.now(),
      };

      this.ctx.beginPath();
      this.ctx.moveTo(point.x, point.y);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isDrawing || !this.currentStroke) return;
      const point = getCoords(e);
      this.currentStroke.points.push(point);

      // Local rendering with pressure sensitivity
      this.ctx.lineWidth = this.lineWidth * (0.5 + point.pressure);
      this.ctx.strokeStyle = this.color;
      this.ctx.globalAlpha = this.currentStroke.opacity;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';

      if (this.tool === 'eraser') {
        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.lineWidth = this.lineWidth * 3;
      } else {
        this.ctx.globalCompositeOperation = 'source-over';
      }

      this.ctx.lineTo(point.x, point.y);
      this.ctx.stroke();

      // Send incremental points (throttled)
      this.broadcastStrokeUpdate(this.currentStroke);
    });

    this.canvas.addEventListener('pointerup', () => {
      if (this.currentStroke) {
        this.elements.push(this.currentStroke);
        this.undoStack.push({ type: 'add', element: this.currentStroke });
        this.redoStack = [];
        this.broadcastStrokeComplete(this.currentStroke);
      }
      this.isDrawing = false;
      this.currentStroke = null;
      this.ctx.globalAlpha = 1.0;
      this.ctx.globalCompositeOperation = 'source-over';
    });
  }

  setupSocketListeners() {
    this.socket.on('whiteboard:stroke-update', (data) => {
      this.renderRemoteStroke(data);
    });

    this.socket.on('whiteboard:stroke-complete', (data) => {
      this.elements.push(data);
    });

    this.socket.on('whiteboard:clear', () => {
      this.clearCanvas();
    });

    this.socket.on('whiteboard:undo', (data) => {
      this.removeElement(data.elementId);
      this.redraw();
    });

    this.socket.on('whiteboard:full-state', (data) => {
      this.elements = data.elements;
      this.redraw();
    });
  }

  renderRemoteStroke(stroke) {
    const points = stroke.points;
    if (points.length < 2) return;

    this.ctx.beginPath();
    this.ctx.strokeStyle = stroke.color;
    this.ctx.lineWidth = stroke.lineWidth;
    this.ctx.globalAlpha = stroke.opacity;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    if (stroke.tool === 'eraser') {
      this.ctx.globalCompositeOperation = 'destination-out';
      this.ctx.lineWidth = stroke.lineWidth * 3;
    }

    this.ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      this.ctx.lineTo(points[i].x, points[i].y);
    }
    this.ctx.stroke();
    this.ctx.globalAlpha = 1.0;
    this.ctx.globalCompositeOperation = 'source-over';
  }

  broadcastStrokeUpdate(stroke) {
    // Throttle to every 50ms
    if (this._lastBroadcast && Date.now() - this._lastBroadcast < 50) return;
    this._lastBroadcast = Date.now();

    this.socket.volatile.emit('whiteboard:stroke-update', {
      roomId: this.roomId,
      ...stroke,
      points: stroke.points.slice(-5), // Only send latest points
    });
  }

  broadcastStrokeComplete(stroke) {
    this.socket.emit('whiteboard:stroke-complete', {
      roomId: this.roomId,
      ...stroke,
    });
  }

  undo() {
    const action = this.undoStack.pop();
    if (!action) return;
    this.redoStack.push(action);

    if (action.type === 'add') {
      this.removeElement(action.element.id);
      this.redraw();
      this.socket.emit('whiteboard:undo', { roomId: this.roomId, elementId: action.element.id });
    }
  }

  clearCanvas() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.elements = [];
  }

  redraw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const element of this.elements) {
      this.renderRemoteStroke(element);
    }
  }

  removeElement(id) {
    this.elements = this.elements.filter(e => e.id !== id);
  }

  exportAsImage() {
    return this.canvas.toDataURL('image/png');
  }
}

export { WhiteboardEngine };
```

### 6.4 Real-Time Chat

```javascript
// services/meeting-service/ChatManager.js

class ChatManager {
  constructor(io, redisClient, logger) {
    this.io = io;
    this.redis = redisClient;
    this.logger = logger;
    this.MESSAGE_HISTORY_SIZE = 200;
  }

  setupHandlers(socket) {
    socket.on('chat:send', async (data) => {
      const message = {
        id: crypto.randomUUID(),
        roomId: data.roomId,
        senderId: socket.userId,
        senderName: data.senderName,
        type: data.type || 'text',    // text, file, system, reaction
        content: data.content,
        replyTo: data.replyTo || null,
        timestamp: Date.now(),
        edited: false,
      };

      // Sanitize content
      message.content = this.sanitize(message.content);
      if (!message.content || message.content.length > 5000) return;

      // Store in Redis (capped list)
      const key = `meeting:${data.roomId}:chat`;
      await this.redis.lpush(key, JSON.stringify(message));
      await this.redis.ltrim(key, 0, this.MESSAGE_HISTORY_SIZE - 1);
      await this.redis.expire(key, 86400); // 24h TTL

      // Broadcast to room
      this.io.to(data.roomId).emit('chat:message', message);

      this.logger.debug({ messageId: message.id, roomId: data.roomId }, 'Chat message sent');
    });

    socket.on('chat:reaction', async (data) => {
      // data: { roomId, messageId, emoji }
      this.io.to(data.roomId).emit('chat:reaction', {
        messageId: data.messageId,
        userId: socket.userId,
        emoji: data.emoji,
        timestamp: Date.now(),
      });
    });

    socket.on('chat:typing', (data) => {
      socket.to(data.roomId).volatile.emit('chat:typing', {
        userId: socket.userId,
        displayName: data.displayName,
      });
    });

    socket.on('chat:history', async (data, callback) => {
      const key = `meeting:${data.roomId}:chat`;
      const messages = await this.redis.lrange(key, 0, data.limit || 50);
      callback(messages.map(m => JSON.parse(m)).reverse());
    });
  }

  sanitize(content) {
    if (typeof content !== 'string') return '';
    return content
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .trim();
  }
}

module.exports = { ChatManager };
```

---

## 7. Security Architecture

### 7.1 End-to-End Encryption Protocol

The E2E encryption is based on the Signal Protocol, adapted for multi-party meetings and remote control sessions.

```
Key Exchange Flow (Remote Control Session):
+----------+                  +-----------+                  +----------+
| Viewer   |                  | Signaling |                  |   Host   |
| (Alice)  |                  |  Server   |                  |  (Bob)   |
+----+-----+                  +-----+-----+                  +----+-----+
     |                              |                              |
     |  1. Fetch Bob's PreKey Bundle|                              |
     |----------------------------->|                              |
     |<-----------------------------|  (Identity Key, Signed       |
     |   Bob's PreKey Bundle        |   PreKey, One-Time PreKey)   |
     |                              |                              |
     |  2. X3DH Key Agreement       |                              |
     |  (Compute shared secret      |                              |
     |   from IK_A, EK_A, IK_B,    |                              |
     |   SPK_B, OPK_B)             |                              |
     |                              |                              |
     |  3. Send Initial Message     |                              |
     |  (IK_A, EK_A, OPK_id,       |                              |
     |   encrypted payload)         |                              |
     |----------------------------->|------------------------------>|
     |                              |                              |
     |                              |  4. Bob derives same secret  |
     |                              |  and decrypts                |
     |                              |                              |
     |  5. Double Ratchet begins    |                              |
     |<============= Encrypted bidirectional channel =============>|
     |                              |                              |
```

```javascript
// services/shared/encryption/E2EEncryption.js
const crypto = require('crypto');
const { X3DH, DoubleRatchet } = require('./signal-protocol');

class E2EEncryption {
  constructor() {
    this.identityKeyPair = null;
    this.signedPreKey = null;
    this.oneTimePreKeys = [];
    this.sessions = new Map(); // peerId -> DoubleRatchet session
  }

  /**
   * Generate long-term identity keys and ephemeral pre-keys.
   * Called once during device registration.
   */
  async generateKeyBundle() {
    // Identity Key (long-term, stored encrypted in keychain)
    this.identityKeyPair = crypto.generateKeyPairSync('x25519');

    // Signed Pre-Key (rotated weekly)
    this.signedPreKey = {
      keyPair: crypto.generateKeyPairSync('x25519'),
      signature: null, // Signed with identity key
      id: crypto.randomUUID(),
      createdAt: Date.now(),
    };
    this.signedPreKey.signature = crypto.sign(
      null,
      this.signedPreKey.keyPair.publicKey.export({ type: 'spki', format: 'der' }),
      this.identityKeyPair.privateKey
    );

    // One-Time Pre-Keys (batch of 100, each used exactly once)
    this.oneTimePreKeys = Array.from({ length: 100 }, () => ({
      keyPair: crypto.generateKeyPairSync('x25519'),
      id: crypto.randomUUID(),
    }));

    return {
      identityKey: this.identityKeyPair.publicKey.export({ type: 'spki', format: 'der' }),
      signedPreKey: {
        id: this.signedPreKey.id,
        publicKey: this.signedPreKey.keyPair.publicKey.export({ type: 'spki', format: 'der' }),
        signature: this.signedPreKey.signature,
      },
      oneTimePreKeys: this.oneTimePreKeys.map(opk => ({
        id: opk.id,
        publicKey: opk.keyPair.publicKey.export({ type: 'spki', format: 'der' }),
      })),
    };
  }

  /**
   * Encrypt a media frame for WebRTC DataChannel or insertable streams.
   * Uses AES-256-GCM with per-frame IV derived from frame counter.
   */
  encryptFrame(frame, sessionKey) {
    const iv = Buffer.alloc(12);
    iv.writeUInt32BE(frame.counter, 8);  // Use frame counter as IV component

    const cipher = crypto.createCipheriv('aes-256-gcm', sessionKey, iv);
    const encrypted = Buffer.concat([cipher.update(frame.data), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      data: Buffer.concat([iv, authTag, encrypted]),
      counter: frame.counter,
    };
  }

  decryptFrame(encryptedFrame, sessionKey) {
    const iv = encryptedFrame.data.subarray(0, 12);
    const authTag = encryptedFrame.data.subarray(12, 28);
    const ciphertext = encryptedFrame.data.subarray(28);

    const decipher = crypto.createDecipheriv('aes-256-gcm', sessionKey, iv);
    decipher.setAuthTag(authTag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  }

  /**
   * For meetings: derive a group key using Sender Key Distribution.
   * Each participant distributes a sender key to all others.
   */
  generateSenderKey() {
    return {
      chainKey: crypto.randomBytes(32),
      signatureKeyPair: crypto.generateKeyPairSync('ed25519'),
      id: crypto.randomUUID(),
      iteration: 0,
    };
  }
}

module.exports = { E2EEncryption };
```

### 7.2 Authentication Flows

```javascript
// services/auth-service/AuthController.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const { v4: uuidv4 } = require('uuid');

class AuthController {
  constructor(db, redis, config) {
    this.db = db;
    this.redis = redis;
    this.config = config;
    this.BCRYPT_ROUNDS = 12;
    this.JWT_ACCESS_TTL = '15m';
    this.JWT_REFRESH_TTL = '7d';
    this.MAX_FAILED_ATTEMPTS = 5;
    this.LOCKOUT_DURATION = 900; // 15 minutes
  }

  /**
   * Standard email/password login with MFA support.
   */
  async login(req, res) {
    const { email, password, mfaCode, deviceFingerprint } = req.body;

    // Step 1: Find user
    const [users] = await this.db.execute(
      'SELECT * FROM users WHERE email = ? AND deleted_at IS NULL',
      [email.toLowerCase().trim()]
    );
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];

    // Step 2: Check account lockout
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return res.status(423).json({
        error: 'Account locked',
        lockedUntil: user.locked_until,
      });
    }

    // Step 3: Verify password
    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      await this.handleFailedLogin(user.id);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Step 4: Check MFA
    if (user.mfa_enabled) {
      if (!mfaCode) {
        return res.status(200).json({ requiresMfa: true, mfaType: 'totp' });
      }

      const mfaValid = speakeasy.totp.verify({
        secret: this.decryptMfaSecret(user.mfa_secret),
        encoding: 'base32',
        token: mfaCode,
        window: 1, // Allow 1 step tolerance (30s)
      });

      if (!mfaValid) {
        // Check backup codes
        const backupCodes = JSON.parse(this.decrypt(user.mfa_backup_codes) || '[]');
        const codeIndex = backupCodes.indexOf(mfaCode);
        if (codeIndex === -1) {
          return res.status(401).json({ error: 'Invalid MFA code' });
        }
        // Consume backup code
        backupCodes.splice(codeIndex, 1);
        await this.db.execute(
          'UPDATE users SET mfa_backup_codes = ? WHERE id = ?',
          [this.encrypt(JSON.stringify(backupCodes)), user.id]
        );
      }
    }

    // Step 5: Generate tokens
    const tokenId = uuidv4();
    const accessToken = jwt.sign(
      {
        sub: user.id,
        org: user.org_id,
        email: user.email,
        roles: await this.getUserRoles(user.id),
        jti: tokenId,
        type: 'access',
      },
      this.config.jwtSecret,
      {
        expiresIn: this.JWT_ACCESS_TTL,
        issuer: 'remotedesk-auth',
        audience: 'remotedesk-api',
      }
    );

    const refreshTokenId = uuidv4();
    const refreshToken = jwt.sign(
      {
        sub: user.id,
        jti: refreshTokenId,
        type: 'refresh',
        deviceFingerprint,
      },
      this.config.jwtRefreshSecret,
      { expiresIn: this.JWT_REFRESH_TTL }
    );

    // Store refresh token metadata in Redis
    await this.redis.setex(
      `refresh:${refreshTokenId}`,
      7 * 24 * 3600,
      JSON.stringify({
        userId: user.id,
        deviceFingerprint,
        createdAt: Date.now(),
        ip: req.ip,
      })
    );

    // Update last login
    await this.db.execute(
      'UPDATE users SET last_login_at = NOW(), last_login_ip = ?, failed_login_count = 0, locked_until = NULL WHERE id = ?',
      [req.ip, user.id]
    );

    // Audit log
    await this.auditLog(user.org_id, user.id, 'user.login', 'user', user.id, 'success', req);

    res.json({
      accessToken,
      refreshToken,
      expiresIn: 900, // 15 minutes in seconds
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        orgId: user.org_id,
        avatarUrl: user.avatar_url,
      },
    });
  }

  /**
   * SAML SSO authentication callback.
   */
  async samlCallback(req, res) {
    const samlResponse = req.body.SAMLResponse;
    const decoded = this.decodeSamlResponse(samlResponse);

    // Validate signature, issuer, audience, timestamps
    const { nameId, attributes, issuer } = await this.validateSamlResponse(decoded);

    // Look up organization by SSO issuer
    const [orgs] = await this.db.execute(
      'SELECT * FROM organizations WHERE sso_enabled = 1 AND JSON_EXTRACT(sso_metadata, "$.entityId") = ?',
      [issuer]
    );
    if (orgs.length === 0) {
      return res.status(400).json({ error: 'Unknown SSO provider' });
    }

    const org = orgs[0];

    // Find or create user
    let [users] = await this.db.execute(
      'SELECT * FROM users WHERE email = ? AND org_id = ?',
      [nameId, org.id]
    );

    let user;
    if (users.length === 0) {
      // Auto-provision (JIT provisioning)
      const userId = uuidv4();
      await this.db.execute(
        `INSERT INTO users (id, org_id, email, email_verified, display_name, status)
         VALUES (?, ?, ?, 1, ?, 'active')`,
        [userId, org.id, nameId, attributes.displayName || nameId.split('@')[0]]
      );
      user = { id: userId, org_id: org.id, email: nameId };
    } else {
      user = users[0];
    }

    // Issue tokens (same as standard login from here)
    const tokens = await this.issueTokens(user, req);
    res.redirect(`${this.config.frontendUrl}/auth/callback?token=${tokens.accessToken}`);
  }

  async handleFailedLogin(userId) {
    await this.db.execute(
      `UPDATE users SET failed_login_count = failed_login_count + 1,
       locked_until = IF(failed_login_count + 1 >= ?, DATE_ADD(NOW(), INTERVAL ? SECOND), locked_until)
       WHERE id = ?`,
      [this.MAX_FAILED_ATTEMPTS, this.LOCKOUT_DURATION, userId]
    );
  }

  async getUserRoles(userId) {
    const [rows] = await this.db.execute(
      `SELECT r.name FROM roles r
       JOIN user_roles ur ON ur.role_id = r.id
       WHERE ur.user_id = ?`,
      [userId]
    );
    return rows.map(r => r.name);
  }

  async auditLog(orgId, userId, action, resourceType, resourceId, status, req) {
    await this.db.execute(
      `INSERT INTO audit_logs (org_id, user_id, action, resource_type, resource_id, ip_address, user_agent, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [orgId, userId, action, resourceType, resourceId, req.ip, req.get('User-Agent'), status]
    );
  }
}

module.exports = { AuthController };
```

### 7.3 RBAC Middleware

```javascript
// services/shared/middleware/rbac.js

function requirePermission(resource, action) {
  return async (req, res, next) => {
    const userId = req.userId;
    const orgId = req.orgId;

    if (!userId || !orgId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check Redis cache first
    const cacheKey = `rbac:${userId}:${resource}:${action}`;
    const cached = await req.redis.get(cacheKey);

    if (cached !== null) {
      if (cached === '1') return next();
      return res.status(403).json({ error: 'Insufficient permissions', required: `${resource}:${action}` });
    }

    // Query database
    const [rows] = await req.db.execute(
      `SELECT 1 FROM user_roles ur
       JOIN role_permissions rp ON rp.role_id = ur.role_id
       JOIN permissions p ON p.id = rp.permission_id
       WHERE ur.user_id = ? AND p.resource = ? AND p.action = ?
       LIMIT 1`,
      [userId, resource, action]
    );

    const hasPermission = rows.length > 0;

    // Cache for 5 minutes
    await req.redis.setex(cacheKey, 300, hasPermission ? '1' : '0');

    if (!hasPermission) {
      return res.status(403).json({ error: 'Insufficient permissions', required: `${resource}:${action}` });
    }

    next();
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.userRoles || !req.userRoles.some(r => roles.includes(r))) {
      return res.status(403).json({ error: 'Insufficient role', required: roles });
    }
    next();
  };
}

module.exports = { requirePermission, requireRole };
```

### 7.4 Compliance Architecture

```
GDPR Compliance Measures:
+------------------------------------------------------------------+
| Requirement              | Implementation                        |
+------------------------------------------------------------------+
| Right to Erasure         | Soft-delete + 30-day purge job        |
|                          | Cascade delete via FK + S3 cleanup    |
+------------------------------------------------------------------+
| Data Portability         | /api/v1/users/me/export (JSON/CSV)    |
|                          | Async export job, download link       |
+------------------------------------------------------------------+
| Consent Management       | organizations.settings.consent JSON   |
|                          | Granular opt-in per feature           |
+------------------------------------------------------------------+
| Data Minimization        | Audit log auto-purge per plan         |
|                          | Recording retention policies          |
+------------------------------------------------------------------+
| Breach Notification      | Automated anomaly detection           |
|                          | 72-hour notification pipeline         |
+------------------------------------------------------------------+
| DPO Contact              | In-app privacy center                 |
+------------------------------------------------------------------+

HIPAA Compliance (Enterprise Tier):
- All data encrypted at rest (AES-256 via KMS)
- All data encrypted in transit (TLS 1.3)
- E2E encryption for meeting content
- Business Associate Agreements (BAA)
- Audit logging with 7-year retention
- Automatic session timeout (15 min idle)
- IP whitelisting per organization
- PHI data classification tags

SOC 2 Type II Controls:
- CC6.1: Logical access controls (RBAC)
- CC6.2: Access provisioning/deprovisioning
- CC6.3: Role-based access with least privilege
- CC6.6: External system connections (API keys, OAuth)
- CC7.1: Vulnerability scanning (weekly)
- CC7.2: Activity monitoring (ELK + Grafana)
- CC7.3: Security event evaluation
- CC8.1: Change management process

Zero-Trust Network Architecture:
+----------------------------------------------------------+
|  1. Never Trust, Always Verify                            |
|     - Every API call authenticated (JWT)                  |
|     - Every service-to-service call uses mTLS             |
|     - No implicit trust based on network location         |
+----------------------------------------------------------+
|  2. Microsegmentation                                     |
|     - Each service in its own network namespace            |
|     - Network policies restrict pod-to-pod communication   |
|     - Database accessible only from its service            |
+----------------------------------------------------------+
|  3. Least Privilege                                       |
|     - RBAC with granular permissions                      |
|     - Short-lived tokens (15 min access, 7 day refresh)   |
|     - Scoped API keys                                     |
+----------------------------------------------------------+
|  4. Continuous Verification                               |
|     - Device health check on every session start          |
|     - Anomalous behavior detection (geo, time, pattern)   |
|     - Step-up authentication for sensitive actions         |
+----------------------------------------------------------+
```

---

## 8. File Transfer System

### 8.1 Chunked Transfer Protocol

```javascript
// services/file-transfer-service/FileTransferEngine.js
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class FileTransferEngine {
  constructor(db, redis, io, logger) {
    this.db = db;
    this.redis = redis;
    this.io = io;
    this.logger = logger;
    this.CHUNK_SIZE = 64 * 1024;       // 64 KB default
    this.MAX_FILE_SIZE = 10 * 1024 * 1024 * 1024; // 10 GB
    this.activeTransfers = new Map();
  }

  /**
   * Initialize a new file transfer.
   * Returns a transfer ID and negotiated parameters.
   */
  async initTransfer(senderId, receiverDeviceId, fileInfo, sessionId = null) {
    const transferId = crypto.randomUUID();

    // Calculate optimal chunk size based on estimated bandwidth
    const bandwidth = await this.estimateBandwidth(receiverDeviceId);
    const chunkSize = this.calculateOptimalChunkSize(bandwidth, fileInfo.size);
    const totalChunks = Math.ceil(fileInfo.size / chunkSize);

    // Generate per-transfer encryption key (AES-256)
    const encryptionKey = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);

    const transfer = {
      id: transferId,
      org_id: fileInfo.orgId,
      session_id: sessionId,
      sender_id: senderId,
      receiver_device_id: receiverDeviceId,
      file_name: path.basename(fileInfo.name),
      file_path: fileInfo.sourcePath,
      file_size_bytes: fileInfo.size,
      mime_type: fileInfo.mimeType,
      status: 'queued',
      direction: fileInfo.direction || 'upload',
      chunk_size: chunkSize,
      total_chunks: totalChunks,
      chunks_completed: 0,
      encrypted: 1,
      encryption_iv: iv.toString('hex'),
    };

    // Store in database
    await this.db.execute(
      `INSERT INTO file_transfers
       (id, org_id, session_id, sender_id, receiver_device_id, file_name, file_path,
        file_size_bytes, mime_type, status, direction, chunk_size, total_chunks, encrypted, encryption_iv)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [transfer.id, transfer.org_id, transfer.session_id, transfer.sender_id,
       transfer.receiver_device_id, transfer.file_name, transfer.file_path,
       transfer.file_size_bytes, transfer.mime_type, transfer.status,
       transfer.direction, transfer.chunk_size, transfer.total_chunks,
       transfer.encrypted, transfer.encryption_iv]
    );

    // Store encryption key in Redis (only accessible during transfer)
    await this.redis.setex(`transfer:key:${transferId}`, 86400, encryptionKey.toString('hex'));

    // Track in Redis for fast status lookups
    await this.redis.hset(`file:transfer:${transferId}`, {
      status: 'queued',
      chunksCompleted: '0',
      totalChunks: totalChunks.toString(),
      bytesTransferred: '0',
      startedAt: '',
    });

    this.activeTransfers.set(transferId, {
      ...transfer,
      encryptionKey,
      chunkBitmap: new Uint8Array(totalChunks), // Track received chunks
    });

    return {
      transferId,
      chunkSize,
      totalChunks,
      encryptionKeyHash: crypto.createHash('sha256').update(encryptionKey).digest('hex'),
    };
  }

  /**
   * Receive and store a single chunk.
   * Supports out-of-order delivery for parallel uploads.
   */
  async receiveChunk(transferId, chunkIndex, chunkData, checksum) {
    const transfer = this.activeTransfers.get(transferId);
    if (!transfer) throw new Error('Transfer not found');

    // Verify chunk integrity
    const computedChecksum = crypto.createHash('sha256').update(chunkData).digest('hex');
    if (computedChecksum !== checksum) {
      this.logger.warn({ transferId, chunkIndex }, 'Chunk checksum mismatch');
      return { success: false, error: 'CHECKSUM_MISMATCH', retryChunk: chunkIndex };
    }

    // Decrypt chunk
    const encryptionKey = transfer.encryptionKey;
    const iv = Buffer.from(transfer.encryption_iv, 'hex');
    // Derive chunk-specific IV by XORing with chunk index
    const chunkIv = Buffer.alloc(16);
    iv.copy(chunkIv);
    chunkIv.writeUInt32BE(chunkIndex, 12);

    const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey, chunkIv);
    const authTag = chunkData.subarray(chunkData.length - 16);
    const ciphertext = chunkData.subarray(0, chunkData.length - 16);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

    // Write chunk to temporary storage at the correct offset
    const tempPath = path.join('/tmp/transfers', transferId);
    const fd = fs.openSync(tempPath, 'r+');
    fs.writeSync(fd, decrypted, 0, decrypted.length, chunkIndex * transfer.chunk_size);
    fs.closeSync(fd);

    // Update bitmap
    transfer.chunkBitmap[chunkIndex] = 1;
    const chunksCompleted = transfer.chunkBitmap.reduce((sum, v) => sum + v, 0);

    // Update Redis progress
    const bytesTransferred = chunksCompleted * transfer.chunk_size;
    await this.redis.hset(`file:transfer:${transferId}`, {
      chunksCompleted: chunksCompleted.toString(),
      bytesTransferred: bytesTransferred.toString(),
      status: 'transferring',
    });

    // Emit progress to sender and receiver
    const progress = {
      transferId,
      chunksCompleted,
      totalChunks: transfer.total_chunks,
      bytesTransferred: Math.min(bytesTransferred, transfer.file_size_bytes),
      percentage: Math.round((chunksCompleted / transfer.total_chunks) * 100),
    };

    this.io.to(`transfer:${transferId}`).emit('file:progress', progress);

    // Check if transfer is complete
    if (chunksCompleted === transfer.total_chunks) {
      return await this.finalizeTransfer(transferId);
    }

    return { success: true, chunksCompleted, progress };
  }

  /**
   * Resume a paused or failed transfer by returning missing chunk indices.
   */
  async getResumeInfo(transferId) {
    const transfer = this.activeTransfers.get(transferId);
    if (!transfer) {
      // Load from database
      const [rows] = await this.db.execute(
        'SELECT * FROM file_transfers WHERE id = ? AND status IN ("transferring", "paused")',
        [transferId]
      );
      if (rows.length === 0) throw new Error('Transfer not found or not resumable');
      // Rebuild bitmap from temp file analysis
    }

    const missingChunks = [];
    for (let i = 0; i < transfer.chunkBitmap.length; i++) {
      if (transfer.chunkBitmap[i] === 0) {
        missingChunks.push(i);
      }
    }

    return {
      transferId,
      missingChunks,
      chunkSize: transfer.chunk_size,
      totalChunks: transfer.total_chunks,
      bytesTransferred: transfer.chunkBitmap.reduce((s, v) => s + v, 0) * transfer.chunk_size,
    };
  }

  async finalizeTransfer(transferId) {
    const transfer = this.activeTransfers.get(transferId);
    const tempPath = path.join('/tmp/transfers', transferId);

    // Verify complete file integrity
    const fileHash = await this.computeFileHash(tempPath);

    // Update database
    await this.db.execute(
      `UPDATE file_transfers
       SET status = 'completed', checksum_sha256 = ?, bytes_transferred = file_size_bytes,
           chunks_completed = total_chunks, completed_at = NOW()
       WHERE id = ?`,
      [fileHash, transferId]
    );

    // Clean up Redis
    await this.redis.del(`file:transfer:${transferId}`);
    await this.redis.del(`transfer:key:${transferId}`);
    this.activeTransfers.delete(transferId);

    this.io.to(`transfer:${transferId}`).emit('file:complete', {
      transferId,
      checksum: fileHash,
      completedAt: new Date().toISOString(),
    });

    return { success: true, status: 'completed', checksum: fileHash };
  }

  calculateOptimalChunkSize(bandwidthBps, fileSize) {
    // Target: each chunk takes ~100ms to transfer
    const targetTransferTimeMs = 100;
    let optimal = Math.round((bandwidthBps * targetTransferTimeMs) / (8 * 1000));
    optimal = Math.max(16 * 1024, Math.min(1024 * 1024, optimal)); // 16KB - 1MB range
    // Ensure chunk count doesn't exceed 10,000
    if (fileSize / optimal > 10000) {
      optimal = Math.ceil(fileSize / 10000);
    }
    return optimal;
  }

  computeFileHash(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  async estimateBandwidth(deviceId) {
    // Use recent session metrics or default
    const metrics = await this.redis.hget(`device:${deviceId}`, 'lastBandwidthBps');
    return parseInt(metrics) || 5_000_000; // Default 5 Mbps
  }
}

module.exports = { FileTransferEngine };
```

---

## 9. AI/ML Features

### 9.1 Real-Time Transcription

```javascript
// services/ai-ml-service/TranscriptionEngine.js
const { WebSocket } = require('ws');
const { Transform } = require('stream');

class TranscriptionEngine {
  constructor(config, logger) {
    this.config = config;
    this.logger = logger;
    this.provider = config.provider || 'whisper'; // whisper, deepgram, assemblyai
    this.activeSessions = new Map();
  }

  /**
   * Start real-time transcription for a meeting.
   * Audio is streamed from the SFU's mixed audio output.
   */
  async startTranscription(meetingId, language = 'en') {
    const session = {
      meetingId,
      language,
      startedAt: Date.now(),
      segments: [],
      wordBuffer: [],
    };

    if (this.provider === 'whisper') {
      session.processor = new WhisperStreamProcessor({
        modelSize: this.config.whisperModel || 'base', // tiny, base, small, medium, large
        language,
        vadEnabled: true,         // Voice Activity Detection
        vadThreshold: 0.5,
        chunkLengthMs: 3000,      // Process 3-second chunks
        overlapMs: 500,           // 500ms overlap for context
      });
    } else if (this.provider === 'deepgram') {
      session.ws = new WebSocket('wss://api.deepgram.com/v1/listen', {
        headers: { Authorization: `Token ${this.config.deepgramApiKey}` },
      });
      session.ws.on('message', (data) => {
        const result = JSON.parse(data);
        if (result.channel?.alternatives?.[0]) {
          this.handleTranscriptionResult(meetingId, {
            text: result.channel.alternatives[0].transcript,
            isFinal: result.is_final,
            confidence: result.channel.alternatives[0].confidence,
            words: result.channel.alternatives[0].words,
            timestamp: Date.now(),
          });
        }
      });
    }

    this.activeSessions.set(meetingId, session);
    this.logger.info({ meetingId, provider: this.provider }, 'Transcription started');
  }

  /**
   * Feed audio data from the SFU into the transcription pipeline.
   * Expected format: 16-bit PCM, 16kHz, mono
   */
  async feedAudio(meetingId, audioBuffer, speakerId = null) {
    const session = this.activeSessions.get(meetingId);
    if (!session) return;

    if (this.provider === 'whisper') {
      const result = await session.processor.processChunk(audioBuffer);
      if (result) {
        this.handleTranscriptionResult(meetingId, {
          text: result.text,
          isFinal: true,
          confidence: result.confidence,
          speakerId,
          timestamp: Date.now(),
          startTime: result.startTime,
          endTime: result.endTime,
        });
      }
    } else if (this.provider === 'deepgram' && session.ws?.readyState === WebSocket.OPEN) {
      session.ws.send(audioBuffer);
    }
  }

  handleTranscriptionResult(meetingId, result) {
    const session = this.activeSessions.get(meetingId);
    if (!session) return;

    if (result.isFinal && result.text.trim().length > 0) {
      session.segments.push({
        text: result.text,
        speakerId: result.speakerId,
        confidence: result.confidence,
        startTime: result.startTime,
        endTime: result.endTime,
        timestamp: result.timestamp,
      });
    }

    // Emit to clients for real-time display
    this.emit('transcription', {
      meetingId,
      ...result,
    });
  }

  /**
   * Generate meeting summary from accumulated transcript.
   * Uses an LLM for intelligent summarization.
   */
  async generateSummary(meetingId) {
    const session = this.activeSessions.get(meetingId);
    if (!session || session.segments.length === 0) {
      return { summary: '', actionItems: [], keyTopics: [] };
    }

    const fullTranscript = session.segments
      .map(s => `[${s.speakerId || 'Unknown'}]: ${s.text}`)
      .join('\n');

    const prompt = `Analyze this meeting transcript and provide:
1. A concise summary (3-5 paragraphs)
2. Key action items with assignees (if mentioned)
3. Main topics discussed
4. Key decisions made
5. Open questions or unresolved items

Transcript:
${fullTranscript}`;

    // Call LLM API (OpenAI, Anthropic, or self-hosted)
    const response = await this.callLLM(prompt);

    return {
      summary: response.summary,
      actionItems: response.actionItems,
      keyTopics: response.keyTopics,
      decisions: response.decisions,
      openQuestions: response.openQuestions,
      transcriptSegmentCount: session.segments.length,
      meetingDuration: Date.now() - session.startedAt,
    };
  }

  async stopTranscription(meetingId) {
    const session = this.activeSessions.get(meetingId);
    if (!session) return;

    if (session.ws) session.ws.close();
    if (session.processor) session.processor.close();

    // Generate and store final summary
    const summary = await this.generateSummary(meetingId);

    this.activeSessions.delete(meetingId);
    this.logger.info({ meetingId, segments: session.segments.length }, 'Transcription stopped');

    return {
      transcript: session.segments,
      summary,
    };
  }

  async callLLM(prompt) {
    // Implementation depends on chosen provider
    const response = await fetch(`${this.config.llmEndpoint}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.llmApiKey}`,
      },
      body: JSON.stringify({
        model: this.config.llmModel || 'gpt-4',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 2000,
      }),
    });
    const data = await response.json();
    return JSON.parse(data.choices[0].message.content);
  }
}

module.exports = { TranscriptionEngine };
```

### 9.2 Predictive Latency Management

```javascript
// services/ai-ml-service/LatencyPredictor.js

class LatencyPredictor {
  constructor(influxClient, logger) {
    this.influx = influxClient;
    this.logger = logger;
    this.models = new Map();     // region-pair -> trained model weights
    this.predictionCache = new Map();
  }

  /**
   * Collect and store latency metrics for model training.
   * Called every 5 seconds during active sessions.
   */
  async recordMetrics(sessionId, metrics) {
    const point = {
      measurement: 'session_quality',
      tags: {
        session_id: sessionId,
        source_region: metrics.sourceRegion,
        dest_region: metrics.destRegion,
        connection_type: metrics.connectionType,
        codec: metrics.codec,
      },
      fields: {
        latency_ms: metrics.latencyMs,
        jitter_ms: metrics.jitterMs,
        packet_loss_pct: metrics.packetLossPct,
        bandwidth_kbps: metrics.bandwidthKbps,
        fps: metrics.fps,
        resolution_width: metrics.resolutionWidth,
        cpu_usage_pct: metrics.cpuUsagePct,
      },
      timestamp: new Date(),
    };

    await this.influx.writePoints([point]);
  }

  /**
   * Predict optimal connection parameters before session starts.
   * Uses historical data for the same source-dest region pair.
   */
  async predictOptimalConfig(sourceRegion, destRegion, connectionType) {
    const cacheKey = `${sourceRegion}:${destRegion}:${connectionType}`;
    const cached = this.predictionCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 300_000) {
      return cached.prediction;
    }

    // Query historical metrics for this region pair (last 7 days)
    const query = `
      SELECT
        PERCENTILE(latency_ms, 50) AS median_latency,
        PERCENTILE(latency_ms, 95) AS p95_latency,
        MEAN(bandwidth_kbps) AS avg_bandwidth,
        MEAN(packet_loss_pct) AS avg_packet_loss,
        MEAN(jitter_ms) AS avg_jitter
      FROM session_quality
      WHERE source_region = '${sourceRegion}'
        AND dest_region = '${destRegion}'
        AND connection_type = '${connectionType}'
        AND time > now() - 7d
    `;

    const results = await this.influx.query(query);

    if (results.length === 0) {
      return this.getDefaultConfig(sourceRegion, destRegion);
    }

    const stats = results[0];
    const prediction = {
      recommendedCodec: this.selectCodec(stats.avg_bandwidth, stats.median_latency),
      recommendedResolution: this.selectResolution(stats.avg_bandwidth),
      recommendedFps: this.selectFps(stats.avg_bandwidth, stats.median_latency),
      startBitrate: Math.round(stats.avg_bandwidth * 0.7 * 1000), // 70% of avg bandwidth in bps
      expectedLatency: Math.round(stats.median_latency),
      expectedP95Latency: Math.round(stats.p95_latency),
      connectionReliability: this.calculateReliability(stats),
      preferTurn: stats.avg_packet_loss > 3 || stats.p95_latency > 300,
      turnRegion: this.selectTurnRegion(sourceRegion, destRegion),
    };

    this.predictionCache.set(cacheKey, { prediction, timestamp: Date.now() });
    return prediction;
  }

  selectCodec(avgBandwidthKbps, medianLatencyMs) {
    if (avgBandwidthKbps > 5000 && medianLatencyMs < 50) return 'h264';
    if (avgBandwidthKbps > 2000) return 'vp9';
    return 'vp8';
  }

  selectResolution(avgBandwidthKbps) {
    if (avgBandwidthKbps > 8000) return { width: 1920, height: 1080 };
    if (avgBandwidthKbps > 4000) return { width: 1280, height: 720 };
    if (avgBandwidthKbps > 1500) return { width: 960, height: 540 };
    return { width: 640, height: 360 };
  }

  selectFps(avgBandwidthKbps, medianLatencyMs) {
    if (avgBandwidthKbps > 5000 && medianLatencyMs < 80) return 60;
    if (avgBandwidthKbps > 2000) return 30;
    return 15;
  }

  calculateReliability(stats) {
    let score = 100;
    if (stats.avg_packet_loss > 1) score -= stats.avg_packet_loss * 10;
    if (stats.avg_jitter > 30) score -= (stats.avg_jitter - 30);
    if (stats.median_latency > 200) score -= (stats.median_latency - 200) / 10;
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  selectTurnRegion(sourceRegion, destRegion) {
    // Select TURN server closest to the midpoint
    const regionLatencies = {
      'us-east:eu-west': 'us-east',    // Closer to source for US-EU
      'us-east:ap-southeast': 'us-west', // Pacific route
      'eu-west:ap-southeast': 'ap-south', // Middle East route
    };
    const key = `${sourceRegion}:${destRegion}`;
    return regionLatencies[key] || sourceRegion;
  }

  getDefaultConfig() {
    return {
      recommendedCodec: 'vp8',
      recommendedResolution: { width: 1280, height: 720 },
      recommendedFps: 30,
      startBitrate: 1_500_000,
      expectedLatency: 100,
      expectedP95Latency: 250,
      connectionReliability: 80,
      preferTurn: false,
    };
  }
}

module.exports = { LatencyPredictor };
```

---

## 10. API Design

### 10.1 REST API Endpoints

```
Base URL: https://api.remotedesk.io/v1

=== Authentication ===

POST   /auth/register                       Register new user + organization
POST   /auth/login                          Email/password login (returns JWT)
POST   /auth/login/sso                      Initiate SSO login (redirect)
POST   /auth/login/sso/callback             SSO callback (SAML/OIDC)
POST   /auth/refresh                        Refresh access token
POST   /auth/logout                         Invalidate tokens
POST   /auth/forgot-password                Send password reset email
POST   /auth/reset-password                 Reset password with token
POST   /auth/mfa/setup                      Generate MFA secret + QR code
POST   /auth/mfa/verify                     Verify and enable MFA
DELETE /auth/mfa                            Disable MFA
POST   /auth/mfa/backup-codes              Regenerate backup codes

=== Users ===

GET    /users/me                            Get current user profile
PATCH  /users/me                            Update current user profile
PUT    /users/me/avatar                     Upload avatar
GET    /users/me/devices                    List current user's devices
GET    /users/me/sessions                   List current user's session history
GET    /users/me/export                     GDPR data export (async job)
DELETE /users/me                            Delete account (soft-delete)
GET    /users                               List org users (admin) [paginated]
GET    /users/:userId                       Get user details (admin)
PATCH  /users/:userId                       Update user (admin)
DELETE /users/:userId                       Remove user from org (admin)
POST   /users/invite                        Invite user to organization

=== Organizations ===

GET    /organizations/me                    Get current organization
PATCH  /organizations/me                    Update organization settings
GET    /organizations/me/members            List organization members
PUT    /organizations/me/logo               Upload organization logo
GET    /organizations/me/usage              Get usage statistics

=== Devices ===

POST   /devices                             Register a new device
GET    /devices                             List devices in organization [paginated, filterable]
GET    /devices/:deviceId                   Get device details
PATCH  /devices/:deviceId                   Update device settings
DELETE /devices/:deviceId                   Unregister device
POST   /devices/:deviceId/wake              Wake-on-LAN
GET    /devices/:deviceId/health            Get device health metrics
POST   /devices/:deviceId/heartbeat         Device heartbeat (agent calls this)

=== Device Groups ===

POST   /device-groups                       Create device group
GET    /device-groups                       List device groups
PATCH  /device-groups/:groupId              Update device group
DELETE /device-groups/:groupId              Delete device group
POST   /device-groups/:groupId/devices      Add device to group
DELETE /device-groups/:groupId/devices/:id  Remove device from group

=== Remote Sessions ===

POST   /sessions/remote                     Start remote control session
GET    /sessions/remote                     List remote sessions [paginated]
GET    /sessions/remote/:sessionId          Get session details
POST   /sessions/remote/:sessionId/end      End session
GET    /sessions/remote/:sessionId/stats    Get live session statistics
POST   /sessions/remote/join                Join via session code (ad-hoc)

=== Meetings ===

POST   /meetings                            Create/schedule meeting
GET    /meetings                            List meetings [paginated]
GET    /meetings/:meetingId                 Get meeting details
PATCH  /meetings/:meetingId                 Update meeting settings
DELETE /meetings/:meetingId                 Cancel meeting
POST   /meetings/:meetingId/start           Start a scheduled meeting
POST   /meetings/:meetingId/end             End meeting
GET    /meetings/:meetingId/participants    List participants
POST   /meetings/:meetingId/invite          Invite participants
POST   /meetings/join                       Join via meeting code
POST   /meetings/:meetingId/recording/start Start recording
POST   /meetings/:meetingId/recording/stop  Stop recording

=== Recordings ===

GET    /recordings                          List recordings [paginated]
GET    /recordings/:recordingId             Get recording metadata
GET    /recordings/:recordingId/download    Get presigned download URL
DELETE /recordings/:recordingId             Delete recording
GET    /recordings/:recordingId/transcript  Get transcription
POST   /recordings/:recordingId/transcript  Request transcription

=== File Transfers ===

POST   /transfers                           Initiate file transfer
GET    /transfers                           List transfers [paginated]
GET    /transfers/:transferId               Get transfer status
POST   /transfers/:transferId/chunk         Upload a chunk
POST   /transfers/:transferId/pause         Pause transfer
POST   /transfers/:transferId/resume        Resume transfer
POST   /transfers/:transferId/cancel        Cancel transfer
GET    /transfers/:transferId/resume-info   Get missing chunks for resume

=== Subscriptions & Billing ===

GET    /billing/plans                       List available plans
GET    /billing/subscription                Get current subscription
POST   /billing/subscription                Create subscription
PATCH  /billing/subscription                Change plan
DELETE /billing/subscription                Cancel subscription
GET    /billing/invoices                    List invoices
POST   /billing/portal                      Create Stripe billing portal session

=== Audit Logs ===

GET    /audit-logs                          List audit logs [paginated, filterable]
GET    /audit-logs/export                   Export audit logs (CSV/JSON)

=== API Keys ===

POST   /api-keys                            Create API key
GET    /api-keys                            List API keys
DELETE /api-keys/:keyId                     Revoke API key
```

### 10.2 WebSocket Event Schemas

```javascript
// Signaling Events

// Client -> Server
'remote:offer'            { targetDeviceId, sdp, sessionId }
'remote:answer'           { targetUserId, sdp, sessionId }
'remote:ice-candidate'    { targetId, candidate, sessionId }
'remote:switch-display'   { displayIndex, viewMode }
'remote:input'            { type, x, y, button, key, keyCode, modifiers, monitorIndex, timestamp }

// Server -> Client
'remote:offer'            { from, sdp, sessionId }
'remote:answer'           { from, sdp, sessionId }
'remote:ice-candidate'    { from, candidate, sessionId }
'remote:display-layout'   { displays: [{id, width, height, x, y, scaleFactor, isPrimary}] }
'remote:session-ended'    { sessionId, reason }

// Meeting Events

// Client -> Server
'meeting:join'            { roomId, meetingCode, displayName, rtpCapabilities }
'meeting:leave'           { roomId }
'meeting:produce'         { roomId, kind, rtpParameters, appData }
'meeting:consume'         { roomId, producerId, rtpCapabilities }
'meeting:consumer-resume' { consumerId }
'meeting:toggle-audio'    { roomId, enabled }
'meeting:toggle-video'    { roomId, enabled }
'meeting:raise-hand'      { roomId }
'meeting:lower-hand'      { roomId }

// Server -> Client
'meeting:room-state'      { roomId, participants, sfuTransport }
'meeting:peer-joined'     { peerId, userId, displayName, role }
'meeting:peer-left'       { peerId, userId }
'meeting:new-producer'    { peerId, producerId, kind, userId }
'meeting:produced'        { producerId, kind }
'meeting:consumed'        { consumerId, producerId, kind, rtpParameters }
'meeting:error'           { code, message }
'meeting:hand-raised'     { userId, displayName }

// Chat Events
'chat:send'               { roomId, content, type, replyTo, senderName }
'chat:message'            { id, roomId, senderId, senderName, type, content, replyTo, timestamp }
'chat:reaction'           { messageId, userId, emoji, timestamp }
'chat:typing'             { userId, displayName }
'chat:history'            { roomId, limit } -> callback(messages[])

// File Transfer Events
'file:progress'           { transferId, chunksCompleted, totalChunks, bytesTransferred, percentage }
'file:complete'           { transferId, checksum, completedAt }
'file:error'              { transferId, error, code }

// Whiteboard Events
'whiteboard:stroke-update'    { roomId, id, tool, color, lineWidth, opacity, points }
'whiteboard:stroke-complete'  { roomId, id, tool, color, lineWidth, opacity, points }
'whiteboard:clear'            { roomId }
'whiteboard:undo'             { roomId, elementId }
'whiteboard:full-state'       { elements }

// Transcription Events
'transcription:segment'   { meetingId, text, speakerId, confidence, isFinal, timestamp }
'transcription:started'   { meetingId }
'transcription:stopped'   { meetingId }

// Presence Events
'presence:update'         { userId, status, timestamp }

// Notification Events
'notification:push'       { id, type, title, body, data, timestamp }

// Clipboard Events
'clipboard:update'        { data (encrypted), timestamp, contentTypes }
```

### 10.3 Authentication Middleware

```javascript
// services/shared/middleware/auth.js
const jwt = require('jsonwebtoken');

function authMiddleware(options = {}) {
  const { optional = false, requiredScopes = [] } = options;

  return async (req, res, next) => {
    // Extract token from Authorization header or cookie
    let token = null;
    const authHeader = req.headers.authorization;

    if (authHeader?.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies?.access_token) {
      token = req.cookies.access_token;
    } else if (req.headers['x-api-key']) {
      return handleApiKeyAuth(req, res, next);
    }

    if (!token) {
      if (optional) return next();
      return res.status(401).json({ error: 'Authentication required' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        issuer: 'remotedesk-auth',
        audience: 'remotedesk-api',
        algorithms: ['HS256'],
      });

      // Check token blacklist (Redis)
      const isBlacklisted = await req.redis.exists(`token:blacklist:${decoded.jti}`);
      if (isBlacklisted) {
        return res.status(401).json({ error: 'Token has been revoked' });
      }

      // Check required scopes
      if (requiredScopes.length > 0) {
        const tokenScopes = decoded.scopes || [];
        const hasScopes = requiredScopes.every(s => tokenScopes.includes(s));
        if (!hasScopes) {
          return res.status(403).json({
            error: 'Insufficient scope',
            required: requiredScopes,
            provided: tokenScopes,
          });
        }
      }

      // Attach user info to request
      req.userId = decoded.sub;
      req.orgId = decoded.org;
      req.userEmail = decoded.email;
      req.userRoles = decoded.roles || [];
      req.tokenId = decoded.jti;

      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
      }
      if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: 'Invalid token' });
      }
      return res.status(500).json({ error: 'Authentication error' });
    }
  };
}

async function handleApiKeyAuth(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  const prefix = apiKey.substring(0, 8);
  const keyHash = require('crypto').createHash('sha256').update(apiKey).digest('hex');

  const [rows] = await req.db.execute(
    `SELECT ak.*, o.id AS org_id FROM api_keys ak
     JOIN organizations o ON o.id = ak.org_id
     WHERE ak.key_prefix = ? AND ak.key_hash = ? AND ak.is_active = 1
     AND (ak.expires_at IS NULL OR ak.expires_at > NOW())`,
    [prefix, keyHash]
  );

  if (rows.length === 0) {
    return res.status(401).json({ error: 'Invalid API key' });
  }

  const key = rows[0];

  // Rate limiting for API keys
  const rateLimit = await req.redis.checkRateLimit(`apikey:${key.id}`, key.rate_limit, 3600);
  if (!rateLimit.allowed) {
    res.set('X-RateLimit-Limit', key.rate_limit);
    res.set('X-RateLimit-Remaining', rateLimit.remaining);
    res.set('X-RateLimit-Reset', new Date(rateLimit.resetAt).toISOString());
    return res.status(429).json({ error: 'Rate limit exceeded' });
  }

  // Update last used
  await req.db.execute('UPDATE api_keys SET last_used_at = NOW() WHERE id = ?', [key.id]);

  req.userId = key.user_id;
  req.orgId = key.org_id;
  req.apiKeyId = key.id;
  req.apiKeyScopes = JSON.parse(key.scopes);

  next();
}

module.exports = { authMiddleware };
```

---

## 11. Performance Optimization

### 11.1 Connection Setup Optimization

```
Target: < 2 seconds from "Connect" click to first frame displayed

Timeline Optimization:

[0ms]     User clicks "Connect"
[0-50ms]  REST: POST /sessions/remote (create session record)
          Parallel: DNS pre-resolve for TURN server
[50ms]    WebSocket: 'remote:offer' sent to host device
[50-100ms] Host: Accept connection, start screen capture
[100ms]   Host: Generate SDP answer
[100-150ms] Signaling: ICE candidate exchange begins
           Parallel: STUN binding requests
[150-500ms] ICE: Connectivity checks complete
            Best candidate pair selected
[500-700ms] DTLS handshake + SRTP key exchange
[700-900ms] First encoded frame sent
[900-1200ms] First frame decoded and rendered

Optimization Techniques:
1. ICE candidate trickling (don't wait for all candidates)
2. Pre-warmed WebSocket connections (keep signaling socket alive)
3. Aggressive ICE nomination (use first working pair)
4. Pre-allocated TURN allocations for frequent connections
5. Connection pooling for service-to-service calls
6. DNS-over-HTTPS pre-resolution
```

```javascript
// client/src/remote/ConnectionOptimizer.js

class ConnectionOptimizer {
  constructor() {
    this.warmConnections = new Map();
    this.dnsCache = new Map();
  }

  /**
   * Pre-warm a connection to a device before the user clicks "Connect".
   * Called on hover or when device list is loaded.
   */
  async prewarm(deviceId, signalingSocket) {
    if (this.warmConnections.has(deviceId)) return;

    // Pre-resolve DNS for TURN servers
    const iceConfig = await this.fetchIceConfig();
    await this.preResolveDns(iceConfig);

    // Pre-create PeerConnection with ICE servers configured
    const pc = new RTCPeerConnection(iceConfig);

    // Pre-gather ICE candidates (host + srflx)
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const warm = this.warmConnections.get(deviceId);
        if (warm) warm.candidates.push(event.candidate);
      }
    };

    // Create a dummy data channel to trigger ICE gathering
    pc.createDataChannel('prewarm');
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    this.warmConnections.set(deviceId, {
      pc,
      offer,
      candidates: [],
      createdAt: Date.now(),
    });

    // Auto-expire after 60 seconds
    setTimeout(() => {
      const warm = this.warmConnections.get(deviceId);
      if (warm && Date.now() - warm.createdAt > 60000) {
        warm.pc.close();
        this.warmConnections.delete(deviceId);
      }
    }, 60000);
  }

  /**
   * Use pre-warmed connection for actual session setup.
   */
  async useWarmConnection(deviceId) {
    const warm = this.warmConnections.get(deviceId);
    if (warm) {
      this.warmConnections.delete(deviceId);
      return {
        peerConnection: warm.pc,
        preGatheredCandidates: warm.candidates,
        offer: warm.offer,
      };
    }
    return null;
  }

  async preResolveDns(iceConfig) {
    for (const server of iceConfig.iceServers) {
      const urls = Array.isArray(server.urls) ? server.urls : [server.urls];
      for (const url of urls) {
        const hostname = new URL(url.replace(/^(stun|turn|turns):/, 'https://')).hostname;
        if (!this.dnsCache.has(hostname)) {
          try {
            // Trigger browser DNS resolution
            await fetch(`https://${hostname}`, { mode: 'no-cors', signal: AbortSignal.timeout(2000) }).catch(() => {});
            this.dnsCache.set(hostname, { resolvedAt: Date.now() });
          } catch {
            // DNS resolution failure is non-fatal for pre-warming
          }
        }
      }
    }
  }
}

module.exports = { ConnectionOptimizer };
```

### 11.2 Redis Caching Patterns

```javascript
// services/shared/CachePatterns.js

class CachePatterns {
  constructor(redis, db, logger) {
    this.redis = redis;
    this.db = db;
    this.logger = logger;
  }

  /**
   * Cache-aside (lazy loading) pattern.
   * Read from cache first, fall back to DB, populate cache.
   */
  async cacheAside(key, ttlSeconds, dbFetcher) {
    // Try cache
    const cached = await this.redis.get(key);
    if (cached) {
      return JSON.parse(cached);
    }

    // Cache miss: fetch from DB
    const data = await dbFetcher();
    if (data !== null && data !== undefined) {
      await this.redis.setex(key, ttlSeconds, JSON.stringify(data));
    }
    return data;
  }

  /**
   * Write-through pattern.
   * Write to cache and DB simultaneously.
   */
  async writeThrough(key, data, ttlSeconds, dbWriter) {
    const pipeline = this.redis.pipeline();
    pipeline.setex(key, ttlSeconds, JSON.stringify(data));

    const [dbResult] = await Promise.all([
      dbWriter(data),
      pipeline.exec(),
    ]);

    return dbResult;
  }

  /**
   * Read-through with stale-while-revalidate.
   * Return stale data immediately, refresh in background.
   */
  async staleWhileRevalidate(key, ttlSeconds, staleTtlSeconds, dbFetcher) {
    const cached = await this.redis.get(key);
    const meta = await this.redis.get(`${key}:meta`);

    if (cached) {
      const parsedMeta = meta ? JSON.parse(meta) : { fetchedAt: 0 };
      const age = (Date.now() - parsedMeta.fetchedAt) / 1000;

      // If fresh, return immediately
      if (age < ttlSeconds) {
        return JSON.parse(cached);
      }

      // If stale but within stale window, return and refresh in background
      if (age < staleTtlSeconds) {
        setImmediate(async () => {
          try {
            const freshData = await dbFetcher();
            await this.redis.setex(key, staleTtlSeconds, JSON.stringify(freshData));
            await this.redis.setex(`${key}:meta`, staleTtlSeconds, JSON.stringify({ fetchedAt: Date.now() }));
          } catch (err) {
            this.logger.warn({ key, error: err.message }, 'Background revalidation failed');
          }
        });
        return JSON.parse(cached);
      }
    }

    // No cache or expired: synchronous fetch
    const data = await dbFetcher();
    if (data !== null) {
      await this.redis.setex(key, staleTtlSeconds, JSON.stringify(data));
      await this.redis.setex(`${key}:meta`, staleTtlSeconds, JSON.stringify({ fetchedAt: Date.now() }));
    }
    return data;
  }

  /**
   * Distributed lock using Redlock algorithm (simplified).
   * Prevents thundering herd on cache miss.
   */
  async withLock(lockKey, ttlMs, fn) {
    const lockValue = crypto.randomUUID();
    const acquired = await this.redis.set(
      `lock:${lockKey}`,
      lockValue,
      'PX', ttlMs,
      'NX'
    );

    if (!acquired) {
      // Wait and retry once
      await new Promise(r => setTimeout(r, 100));
      return this.cacheAside(lockKey.replace('lock:', ''), 300, fn);
    }

    try {
      return await fn();
    } finally {
      // Release lock only if we still own it
      const script = `
        if redis.call("get", KEYS[1]) == ARGV[1] then
          return redis.call("del", KEYS[1])
        else
          return 0
        end
      `;
      await this.redis.eval(script, 1, `lock:${lockKey}`, lockValue);
    }
  }
}

module.exports = { CachePatterns };
```

### 11.3 CDN Strategy

```
Static Assets (CloudFlare):
+---------------------------------------------------------------+
| Asset Type       | Cache TTL   | Purge Strategy               |
+---------------------------------------------------------------+
| JS/CSS bundles   | 1 year      | Content-hash in filename     |
| Images/Icons     | 30 days     | Cache-busting query param    |
| Fonts            | 1 year      | Immutable                    |
| HTML             | 5 minutes   | Purge on deploy              |
| Service Worker   | No cache    | Always fresh                 |
+---------------------------------------------------------------+

Media Content (CloudFront):
+---------------------------------------------------------------+
| Content Type     | Distribution | Notes                        |
+---------------------------------------------------------------+
| Recordings       | On-demand    | Signed URLs, 1hr expiry      |
| Thumbnails       | Edge-cached  | 24hr TTL                     |
| Profile avatars  | Edge-cached  | 1hr TTL, purge on update     |
| File downloads   | Origin       | Signed URLs, no caching      |
+---------------------------------------------------------------+

Edge Configuration:
- HTTP/3 (QUIC) enabled for lowest latency
- Brotli compression for text assets
- Early hints (103) for critical CSS/JS
- WebSocket passthrough for signaling
- TURN traffic bypasses CDN (direct to TURN servers)
```

---

## 12. Development Roadmap

### Phase 1: MVP (Months 1-4)

```
Month 1: Foundation
  [x] Project scaffolding (monorepo with Turborepo/Nx)
  [x] CI/CD pipeline (GitHub Actions -> Docker -> K8s)
  [x] Auth service: email/password, JWT tokens
  [x] User & Organization CRUD
  [x] MySQL schema migration tooling (Knex.js)
  [x] Redis cluster setup
  [x] Base Electron shell with React

Month 2: Core Remote Control
  [x] Screen capture: Windows (DXGI), macOS (ScreenCaptureKit)
  [x] H.264 encoding pipeline (software + NVENC fallback)
  [x] WebRTC P2P connection with STUN
  [x] Input injection: mouse + keyboard (Win/Mac)
  [x] Signaling server (WebSocket)
  [x] Single-monitor remote viewing
  [x] TURN server deployment (coturn)

Month 3: Remote Control Polish + Basic Meeting
  [x] Multi-monitor support
  [x] Adaptive resolution controller
  [x] Clipboard sync
  [x] Connection quality indicator
  [x] Basic 1:1 video calling (P2P WebRTC)
  [x] Device registration and management UI
  [x] Session history tracking

Month 4: Meeting MVP
  [x] SFU setup (mediasoup) for multi-party
  [x] Up to 10 participants
  [x] Screen sharing in meetings
  [x] Meeting scheduler (create/join via code)
  [x] Basic text chat
  [x] Web client (React) for meetings
  [x] End-to-end testing suite

Deliverable: Functional remote control (1:1) + basic meetings (up to 10)
```

### Phase 2: Enterprise Features (Months 5-8)

```
Month 5: Security & Auth
  [ ] MFA (TOTP + backup codes)
  [ ] SSO/SAML integration
  [ ] RBAC implementation
  [ ] Audit logging system
  [ ] E2E encryption for remote sessions

Month 6: File Transfer & Recording
  [ ] Chunked file transfer with resume
  [ ] File transfer progress UI
  [ ] Meeting recording (server-side composite)
  [ ] Recording playback and download
  [ ] S3 storage integration

Month 7: Enterprise Admin
  [ ] Organization admin dashboard
  [ ] Device groups and policies
  [ ] Unattended access configuration
  [ ] Usage analytics dashboard
  [ ] Billing integration (Stripe)
  [ ] Subscription plan enforcement

Month 8: Scale & Reliability
  [ ] Meetings up to 100 participants
  [ ] Simulcast encoding for adaptive quality
  [ ] SFU horizontal scaling (multi-worker)
  [ ] Connection reconnection handling
  [ ] Kubernetes deployment manifests
  [ ] Load testing (k6 scripts)

Deliverable: Enterprise-ready with SSO, audit logs, recording, billing
```

### Phase 3: AI/ML Integration (Months 9-11)

```
Month 9: Transcription
  [ ] Real-time meeting transcription (Whisper)
  [ ] Speaker diarization
  [ ] Transcript storage and search
  [ ] Live captions overlay

Month 10: Intelligence
  [ ] AI meeting summaries
  [ ] Action item extraction
  [ ] Predictive latency management
  [ ] Anomaly detection (security)
  [ ] Search across recordings and transcripts (Elasticsearch)

Month 11: Advanced Features
  [ ] Live whiteboard / annotation
  [ ] Meeting reactions and polls
  [ ] Breakout rooms
  [ ] Virtual backgrounds (ML-based)
  [ ] Noise cancellation (RNNoise)

Deliverable: AI-powered transcription, summaries, and smart features
```

### Phase 4: Scale + Mobile (Months 12-14)

```
Month 12: Mobile Apps
  [ ] React Native app (iOS + Android)
  [ ] Mobile remote viewing (touch-optimized)
  [ ] Mobile meeting participation
  [ ] Push notifications
  [ ] Deep linking

Month 13: Massive Scale
  [ ] Webinar mode (500+ viewers via SFU -> CDN)
  [ ] Multi-region SFU deployment
  [ ] Global TURN server mesh
  [ ] Database read replicas
  [ ] CDN optimization for recordings

Month 14: Polish & Launch
  [ ] Linux remote control support (PipeWire/X11)
  [ ] Accessibility audit (WCAG 2.1 AA)
  [ ] Performance audit and optimization pass
  [ ] Security penetration testing
  [ ] Documentation and API reference
  [ ] Public beta launch

Deliverable: Production-ready, multi-platform, globally distributed
```

---

## 13. Known Challenges & Solutions

### 13.1 NAT Traversal

```
Challenge:
  Symmetric NAT (common in corporate networks) prevents direct P2P connections.
  Approximately 8-15% of connections fail with STUN alone.

Solution:

  Layer 1: STUN (solves ~85% of cases)
    - Full-cone and restricted-cone NATs
    - Zero additional latency (direct path)

  Layer 2: TURN/UDP (solves ~12% of remaining)
    - Symmetric NATs
    - Adds 20-50ms latency (relay hop)
    - Deploy TURN in 3+ regions for proximity

  Layer 3: TURN/TCP (solves ~2.9% of remaining)
    - UDP-blocked networks
    - Higher latency but functional

  Layer 4: TURN/TLS over port 443 (solves ~0.1% edge cases)
    - Deep packet inspection firewalls
    - Mimics HTTPS traffic on port 443
    - Last resort, highest latency

  Implementation:
    ICE candidate gathering with aggressive nomination:
    1. Gather host candidates (local IP)
    2. Gather srflx candidates (STUN)
    3. Gather relay candidates (TURN UDP + TCP + TLS)
    4. Trickle all candidates to peer immediately
    5. Use aggressive nomination (first working pair wins)
    6. If P2P fails within 5s, force relay-only mode

  Monitoring:
    Track connection_type in remote_sessions table.
    Alert if TURN relay usage exceeds 20% (indicates network issues).
```

### 13.2 Browser Limitations for Remote Control

```
Challenge:
  Browsers cannot inject keyboard/mouse input or capture screens at OS level.
  The Web client can only VIEW a remote desktop, not CONTROL it.

Solution:

  Approach 1: Electron for Full Control (Primary)
    - Desktop app required for host (being controlled)
    - Desktop app recommended for viewer (for lowest latency)
    - Native modules for screen capture + input injection
    - No browser sandbox restrictions

  Approach 2: Web Viewer (View-Only Mode)
    - Browser-based viewer receives WebRTC video stream
    - Can see remote desktop but cannot send keyboard/mouse
    - Useful for presentations, monitoring, support viewing
    - Implemented via standard <video> element

  Approach 3: Web Viewer with Limited Control
    - Use DataChannel to send mouse/keyboard events to host
    - Host's Electron app processes and injects the events
    - Browser captures keyboard via addEventListener (limited:
      some OS shortcuts like Ctrl+Alt+Del cannot be captured)
    - Mouse events mapped via canvas overlay on video element

  Approach 4: Browser Extension (Future)
    - Chrome extension with native messaging host
    - Can request elevated permissions for input injection
    - Bridges browser and OS-level capabilities
```

### 13.3 MySQL Scaling for Real-Time Data

```
Challenge:
  Real-time session data (connection metrics, presence updates) generates
  high write throughput that can overwhelm MySQL.

Solution:

  Tier 1: Hot Data -> Redis
    - All real-time data lives in Redis ONLY during active sessions
    - Presence, connection stats, live session state
    - Zero MySQL writes during active sessions for real-time data

  Tier 2: Time-Series Data -> InfluxDB
    - Connection quality metrics (latency, FPS, bandwidth) every 5 seconds
    - Written to InfluxDB, not MySQL
    - Automatic downsampling (5s -> 1m -> 1h -> 1d)
    - Retention policies: raw=7d, 1m=30d, 1h=365d

  Tier 3: Session Summaries -> MySQL
    - Written ONCE when session ends (not during)
    - Contains aggregate stats: avg latency, duration, quality score
    - Small row, indexed for reporting queries

  Tier 4: Audit Logs -> MySQL (partitioned)
    - Monthly partitions for audit_logs table
    - Partition pruning for time-range queries
    - Async writes via RabbitMQ queue (non-blocking)

  Read Scaling:
    - Primary: all writes
    - 2+ read replicas: all SELECT queries
    - Application-level read/write splitting via connection pool

  Query Optimization:
    - Covering indexes for common query patterns
    - Avoid SELECT * (specify columns)
    - Pagination via keyset (WHERE id > last_id) not OFFSET
    - EXPLAIN ANALYZE all queries in CI pipeline
```

### 13.4 WebRTC Browser Compatibility

```
Challenge:
  WebRTC implementation differences across browsers cause
  codec negotiation failures, ICE issues, and rendering bugs.

Solution:

  Compatibility Matrix (actively tested):
  +---------------+--------+--------+---------+--------+--------+
  | Feature       | Chrome | Firefox| Safari  | Edge   | Mobile |
  +---------------+--------+--------+---------+--------+--------+
  | VP8           | Yes    | Yes    | Yes     | Yes    | Yes    |
  | VP9           | Yes    | Yes    | No*     | Yes    | Partial|
  | H.264         | Yes    | Yes    | Yes     | Yes    | Yes    |
  | AV1           | Yes(M) | Yes(M) | No      | Yes(M) | No     |
  | Simulcast     | Yes    | Yes    | Limited | Yes    | Limited|
  | DataChannel   | Yes    | Yes    | Yes     | Yes    | Yes    |
  | Screen Share  | Yes    | Yes    | Yes(15+)| Yes    | No     |
  | Insertable Str| Yes    | No     | Yes(16+)| Yes    | No     |
  | getDisplayMedia| Yes   | Yes    | Yes     | Yes    | Android|
  +---------------+--------+--------+---------+--------+--------+
  * Safari VP9 support added in Safari 16.4+
  (M) = behind flag or recent versions only

  Codec Negotiation Strategy:
    1. SDP munging: ensure H.264 Baseline is always offered (max compat)
    2. Prefer VP9 for meetings (better quality at same bitrate)
    3. Prefer H.264 for remote control (hardware decode everywhere)
    4. Fallback chain: H.264 -> VP8 -> VP9

  Workarounds:
    - Safari: Disable simulcast if only 2 layers supported
    - Firefox: Use 'plan-b' SDP workaround for older versions
    - Mobile: Limit resolution to 720p max (thermal throttling)
    - All: Use adapter.js shim for API normalization

  Testing:
    - BrowserStack integration in CI
    - Automated WebRTC tests across 8 browser/OS combinations
    - Monthly manual compatibility review
```

### 13.5 Audio/Video Synchronization

```
Challenge:
  Separate audio and video tracks can drift out of sync,
  especially under variable network conditions.

Solution:
  1. Use RTCP sender reports for lip-sync
     - SFU forwards RTCP SR timestamps
     - Client uses NTP timestamps to align audio/video playback
  2. Jitter buffer tuning
     - Audio: 50-200ms adaptive jitter buffer
     - Video: frame-level buffering with PTS matching
  3. mediasoup handles sync at the SFU level for composited recordings
  4. Client-side: use WebRTC's built-in AV sync (RTCRtpReceiver)
```

### 13.6 Memory Management in Long Sessions

```
Challenge:
  Remote control sessions can last hours/days (unattended servers).
  Memory leaks in WebRTC, canvas, or JS heap become critical.

Solution:
  1. Force garbage collection hints every 30 minutes
     (Electron: global.gc() with --expose-gc flag)
  2. Monitor renderer process memory via performance.memory
  3. Recycle PeerConnection every 4 hours (transparent reconnect)
  4. Canvas/WebGL context: explicit cleanup of textures and buffers
  5. WebSocket: heartbeat detection, auto-reconnect with backoff
  6. Electron: BrowserWindow.webContents.session.clearCache() periodically
  7. Alert at 500MB heap, force reconnect at 1GB
```

---

## Appendix A: Docker Compose (Development)

```yaml
# docker-compose.yml
version: '3.9'

services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: devpassword
      MYSQL_DATABASE: remotedesk
    ports:
      - "3306:3306"
    volumes:
      - mysql_data:/var/lib/mysql
      - ./schema.sql:/docker-entrypoint-initdb.d/01-schema.sql
    command: --default-authentication-plugin=mysql_native_password

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru

  rabbitmq:
    image: rabbitmq:3-management-alpine
    ports:
      - "5672:5672"
      - "15672:15672"
    environment:
      RABBITMQ_DEFAULT_USER: remotedesk
      RABBITMQ_DEFAULT_PASS: devpassword

  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.11.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
      - "ES_JAVA_OPTS=-Xms256m -Xmx256m"
    ports:
      - "9200:9200"

  influxdb:
    image: influxdb:2.7-alpine
    ports:
      - "8086:8086"
    environment:
      DOCKER_INFLUXDB_INIT_MODE: setup
      DOCKER_INFLUXDB_INIT_USERNAME: remotedesk
      DOCKER_INFLUXDB_INIT_PASSWORD: devpassword
      DOCKER_INFLUXDB_INIT_ORG: remotedesk
      DOCKER_INFLUXDB_INIT_BUCKET: metrics

  coturn:
    image: coturn/coturn:latest
    network_mode: host
    volumes:
      - ./turnserver.conf:/etc/turnserver.conf
    command: -c /etc/turnserver.conf

volumes:
  mysql_data:
```

## Appendix B: Environment Variables

```bash
# .env.example

# General
NODE_ENV=development
APP_VERSION=2.0.0
LOG_LEVEL=debug

# Auth
JWT_SECRET=replace-with-256-bit-random-secret
JWT_REFRESH_SECRET=replace-with-another-256-bit-secret
BCRYPT_ROUNDS=12
SESSION_TIMEOUT_MINUTES=15

# MySQL
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=remotedesk
MYSQL_PASSWORD=replace-me
MYSQL_DATABASE=remotedesk
MYSQL_POOL_MIN=2
MYSQL_POOL_MAX=20

# Redis
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=

# RabbitMQ
RABBITMQ_URL=amqp://remotedesk:devpassword@localhost:5672

# WebRTC / TURN
TURN_SHARED_SECRET=replace-with-shared-turn-secret
MEDIASOUP_LISTEN_IP=0.0.0.0
MEDIASOUP_ANNOUNCED_IP=  # Set to public IP in production

# Storage (S3)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
S3_BUCKET_RECORDINGS=remotedesk-recordings
S3_BUCKET_FILES=remotedesk-files
KMS_KEY_ID=

# AI/ML
WHISPER_MODEL=base
LLM_ENDPOINT=https://api.openai.com
LLM_API_KEY=
LLM_MODEL=gpt-4
DEEPGRAM_API_KEY=

# Billing
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PUBLISHABLE_KEY=

# Notifications
SES_REGION=us-east-1
SES_FROM_EMAIL=noreply@remotedesk.io
PUSH_VAPID_PUBLIC_KEY=
PUSH_VAPID_PRIVATE_KEY=

# Frontend
FRONTEND_URL=http://localhost:3000
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:8080

# Monitoring
INFLUXDB_URL=http://localhost:8086
INFLUXDB_TOKEN=
ELASTICSEARCH_URL=http://localhost:9200
```

## Appendix C: Kubernetes Deployment (Production Excerpt)

```yaml
# k8s/signaling-service.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: signaling-service
  namespace: remotedesk
spec:
  replicas: 3
  selector:
    matchLabels:
      app: signaling-service
  template:
    metadata:
      labels:
        app: signaling-service
    spec:
      containers:
        - name: signaling-service
          image: registry.remotedesk.io/signaling-service:latest
          ports:
            - containerPort: 3009
          env:
            - name: REDIS_URL
              valueFrom:
                secretKeyRef:
                  name: redis-credentials
                  key: url
          resources:
            requests:
              cpu: 500m
              memory: 512Mi
            limits:
              cpu: 2000m
              memory: 1Gi
          livenessProbe:
            httpGet:
              path: /health
              port: 3009
            initialDelaySeconds: 10
            periodSeconds: 15
          readinessProbe:
            httpGet:
              path: /ready
              port: 3009
            initialDelaySeconds: 5
            periodSeconds: 10
      affinity:
        podAntiAffinity:
          preferredDuringSchedulingIgnoredDuringExecution:
            - weight: 100
              podAffinityTerm:
                labelSelector:
                  matchLabels:
                    app: signaling-service
                topologyKey: kubernetes.io/hostname
---
apiVersion: v1
kind: Service
metadata:
  name: signaling-service
  namespace: remotedesk
spec:
  type: ClusterIP
  ports:
    - port: 3009
      targetPort: 3009
  selector:
    app: signaling-service
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: signaling-service-hpa
  namespace: remotedesk
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: signaling-service
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60
    - type: Pods
      pods:
        metric:
          name: websocket_connections
        target:
          type: AverageValue
          averageValue: "5000"
```

---

*End of Architecture Blueprint*
*Document Version: 2.0.0 | Generated: 2026-04-07*
