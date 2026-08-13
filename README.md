# Vayuroute 🚀

[![Frontend React](https://img.shields.io/badge/Frontend-React%2018-blue?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?style=for-the-badge&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

> **Empowering urban commuters with AQI-aware pathfinding. Avoid the smog, optimize your route, and protect your lungs in real time.**

---

## 📖 Table of Contents
- [Project Overview](#-project-overview)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Frontend Setup & Installation](#-frontend-setup--installation)
- [Environment Variables](#-environment-variables)
- [Features in Detail](#-features-in-detail)
- [Remote Python AI/ML API Reference](#-remote-python-aiml-api-reference)

---

## 🌟 Project Overview
**Vayuroute** is an intelligent, air-quality-aware routing engine and interactive dashboard. Built for modern urban commuters, it integrates real-time air quality index (AQI) data with advanced predictive forecasting to calculate the healthiest routes.

Instead of only routing by time or distance, Vayuroute analyzes multi-pollutant exposure profiles (PM2.5, PM10, CO, NO2, O3) to score and rank alternative paths, providing a transparent trade-off analysis between travel speed and clean air.

---

## ✨ Key Features
- 📍 **AQI-Aware Pathfinding & Visualization:** Render multi-path recommendations on a rich, interactive Google Maps canvas with real-time exposure overlays.
- ⚖️ **Exposure vs. Time Trade-Off Scoring:** Dynamically score routes using a custom multi-objective utility function (`best`, `moderate`, `poor`).
- 📈 **12-Hour Predictive Forecasting:** Anticipate diurnal pollution changes with clean chart visualizations powered by deep-learning models.
- 🌡️ **Live Sensor Insights:** Instantly view active air monitoring stations, pollutant concentrations, and ambient weather telemetry.
- 💡 **Eco-Friendly Actionable Tips:** Real-time health advisories adjusted dynamically to the ambient AQI levels.

---

## 🏗️ System Architecture
This repository contains the **Frontend Dashboard & Routing Engine UI**. The ML models and backend compute are hosted separately as modular, remote Python microservices.

```mermaid
graph TD
    User([Urban Commuter]) -->|Interacts| UI[Vayuroute React Dashboard]
    UI -->|Google Maps API & Styling| GJS[Google Maps JS SDK]
    UI -->|REST Requests| FastAPI[Remote FastAPI Microservices]
    
    subgraph Remote Python AI/ML Backend
        FastAPI --> TTM[PyTorch TinyTimeMixer: 12h Forecast]
        FastAPI --> LSTM[TensorFlow LSTM Model]
        FastAPI --> Krige[PyKrige Ordinary Kriging Spatial Interpolator]
    end
```

*Note: All legacy Java Spring Boot dependencies have been completely replaced with a 100% Python-based machine learning pipeline running on remote microservices.*

---

## 💻 Tech Stack

### Frontend (This Repository)
- **Framework & Tooling:** React 18, TypeScript, Vite
- **Styling:** Tailwind CSS (for modern UI layout and responsive components)
- **Map & Geospatial Integration:** Google Maps JavaScript API via `@react-google-maps/api`
- **Data Visualization:** Recharts (for clean, responsive 12-hour forecast charts)
- **Animations:** Framer Motion & Motion (for fluid micro-interactions and transitions)

### Remote Backend & AI/ML Models (Hosted Separately)
- **API Framework:** FastAPI (Python)
- **Deep Learning / Forecasting:** PyTorch (TinyTimeMixer), TensorFlow (LSTM)
- **Spatial Interpolation:** PyKrige (for mapping continuous AQI surfaces between sensor nodes)

---

## 🚀 Frontend Setup & Installation

Follow these steps to run the interactive dashboard locally:

### 1. Clone the Repository
```bash
git clone https://github.com/<username>/Vayuroute.git
cd Vayuroute/frontend
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file inside the `frontend/` directory (see [.env.example](file:///d:/orchestra/Ecoroute-AI-/frontend/.env.example)):
```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
VITE_BACKEND_API_URL=https://api.vayuroute.ai
```

### 4. Run the Dev Server
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173`.

---

## ⚙️ Environment Variables

The frontend app expects the following configuration:

| Variable | Description | Required |
| :--- | :--- | :--- |
| `VITE_GOOGLE_MAPS_API_KEY` | Your Google Cloud Console API Key with Maps JS API enabled. | **Yes** |
| `VITE_BACKEND_API_URL` | Base URL pointing to the remote FastAPI backend services. | **Yes** |

---

## 🔍 Features in Detail

### 🗺️ AQI-Aware Route Visualizer
Leverages the Google Maps JS SDK to render multiple alternate routes between two points. It styles paths with high-contrast indicator lines according to their exposure score, enabling commuters to make split-second routing decisions.

### 📊 12-Hour Forecast Charts
Displays interactive forecasts for individual coordinate steps and regional sensors. Using our forecasting models, users can choose to shift their departure time if air quality is projected to improve shortly.

### 🛡️ Route Exposure Scoring
Calculates a combined score using the formula:
$$\text{Score} = w_1 \cdot \text{Travel Time} + w_2 \cdot \text{AQI Exposure}$$
This helps rank routes transparently, highlighting the cleanest options vs. the fastest options.

---

## 📡 Remote Python AI/ML API Reference

The frontend interacts with the remote Python FastAPI endpoints to fetch routing metrics and forecasts:

*   `POST /api/routes/process` - Processes origin/destination waypoints, fetches route paths, interpolates spatial AQI using **PyKrige**, and computes overall exposure scores.
*   `POST /api/routes/predict` - Accepts station/route coordinates and returns a 12-hour predicted AQI trend powered by **TinyTimeMixer** (PyTorch).
*   `GET /health` - Checks connectivity with the remote ML engine.

---

© 2026 Vayuroute · Premium Air Quality Routing and Visualization. All rights reserved.
