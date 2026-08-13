# VayuRoute 🚀

> **Next-Generation AI-Powered Clean Air Routing & Exposure Analytics Engine**

VayuRoute is an advanced, spatial-AI-driven navigation platform designed to protect urban commuters. By combining real-time multi-pollutant telemetry, spatial interpolation models, and deep-learning temporal forecasting, VayuRoute guides users along paths optimized for minimum toxic exposure, establishing a new paradigm in smart-city navigation.

---

## 🖼️ User Interface & Experience

````carousel
![Landing Page - India's Metro Cities AQI Grid](./docs/images/landing-cities.png)
Landing Page - India's Metro Cities live AQI grid with state map location indexes.
<!-- slide -->
![Dashboard overlay layout](./docs/images/dashboard-overlay.png)
Modern dashboard overlay layout featuring Google Maps background, Trip Planner, and Route Analytics.
<!-- slide -->
![AI Assistant Chat Interface](./docs/images/ai-chat.png)
VayuBot AI Assistant chat screen showing conversational history context.
````

---

## 📖 Table of Contents
*   [The "Why" (Our Story)](#-the-why-our-story)
*   [Key Features](#-key-features)
*   [Ordinary Kriging Spatial Interpolation Math](#-ordinary-kriging-spatial-interpolation-math)
*   [AI Forecasting Model Architecture](#-ai-forecasting-model-architecture)
*   [System Architecture & Data Flow](#-system-architecture--data-flow)
*   [Technology Stack](#-technology-stack)
*   [Project Structure](#-project-structure)
*   [Getting Started](#-getting-started)
*   [API Endpoints Reference](#-api-endpoints-reference)

---

## 💡 The "Why" (Our Story)
Urban commuters are constantly exposed to invisible health hazards. Traditional navigation systems focus strictly on travel time or distance, steering pedestrians, runners, and cyclists through heavily congested arterial roads where exhaust fumes and particulate matter peak. 

We built **VayuRoute** to solve this. We wanted an engine that values lung health as much as travel duration. By collecting station measurements, interpolating continuous air quality surfaces, and predicting changes hours in advance, VayuRoute lets commuters choose the cleanest route rather than just the fastest.

---

## ✨ Key Features
*   📍 **AQI-Aware Pathfinding:** Calculates alternative routes styled by exposure risk (Green for best, Orange for moderate, Red for poor).
*   📊 **Metro Cities AQI Monitor:** Homepage live monitor for major Indian cities featuring custom-drawn vector state map outlines showing exact city coordinates.
*   🌿 **Ordinary Kriging Interpolation:** Generates continuous AQI exposure surfaces across routes using localized sensor arrays.
*   📈 **12-Hour Forecast Timeline:** Interactive Recharts visualizer displaying future PM2.5 trends powered by PyTorch models.
*   💬 **Conversational AI Assistant:** Translucent, glassmorphic chatbot (VayuBot) with Supabase search context memory.

---

## 🧮 Ordinary Kriging Spatial Interpolation Math

To estimate the air quality index (AQI) or specific pollutant concentrations (e.g. $PM_{2.5}$) at any coordinate waypoint $x_0$ along a path, VayuRoute utilizes **Ordinary Kriging**. This geostatistical method calculates values at unobserved locations using a weighted linear combination of surrounding sensor station readings:

$$\hat{Z}(x_0) = \sum_{i=1}^{n} \lambda_i Z(x_i)$$

Where:
*   $\hat{Z}(x_0)$ is the estimated pollutant concentration at waypoint coordinate $x_0$.
*   $Z(x_i)$ is the measured concentration at monitoring station node $x_i$.
*   $\lambda_i$ is the Kriging weight assigned to station $x_i$.

### 1. Unbiasedness Constraint
To ensure the estimator is unbiased, the sum of the weights must equal $1$:

$$\sum_{i=1}^{n} \lambda_i = 1$$

### 2. Solving for Kriging Weights
Ordinary Kriging minimizes the estimation variance ($Var[\hat{Z}(x_0) - Z(x_0)]$). Solving this optimization system using Lagrange Multipliers yields the Kriging System of Equations:

$$\sum_{j=1}^{n} \lambda_j \gamma(x_i, x_j) + \mu = \gamma(x_i, x_0), \quad \forall i = 1, \dots, n$$

$$\sum_{i=1}^{n} \lambda_i = 1$$

Where:
*   $\gamma(x_i, x_j)$ is the spatial semivariance between observation stations $x_i$ and $x_j$.
*   $\gamma(x_i, x_0)$ is the semivariance between station $x_i$ and the unobserved waypoint $x_0$.
*   $\mu$ is the Lagrange multiplier parameter.

### 3. Spatial Semivariogram Model
The semivariance $\gamma(h)$ for distance $h$ is modeled using a fitted **Spherical** or **Exponential** semivariogram function based on historical spatial statistics:

$$\gamma(h) = \frac{1}{2} E\left[ (Z(x) - Z(x + h))^2 \right]$$

This mathematical framework enables VayuRoute to calculate hyperlocal AQI scores at any coordinate step along your route, even if there are no sensors nearby.

---

## 🔮 AI Forecasting Model Architecture

To predict diurnal air quality fluctuations 12 hours into the future, VayuRoute utilizes a hybrid forecasting pipeline:
1.  **TinyTimeMixer (TTM) Model:** A PyTorch-based, lightweight temporal mixer architecture trained on spatial sequence data. It extracts multi-variate trends across pollutant histories to forecast 12-hour trends.
2.  **LSTM Neural Network:** A TensorFlow LSTM model utilized as a fast fallback sequence predictor to model local station trends.

---

## 🏗️ System Architecture & Data Flow

```mermaid
graph TD
    User([Urban Commuter]) -->|Interacts| UI[VayuRoute React UI]
    UI -->|Google Maps Embeds| GJS[Google Maps JS SDK]
    UI -->|REST Queries| FastAPI[FastAPI Backend Engine]
    
    subgraph AI Backend Compute
        FastAPI --> TTM[PyTorch TinyTimeMixer: 12h Forecast]
        FastAPI --> Krige[PyKrige Ordinary Kriging Spatial Interpolator]
        FastAPI --> DB[(Supabase Database)]
    end
```

---

## 💻 Technology Stack

### Frontend Application
*   **Core:** React 18, TypeScript, Vite
*   **Styling:** CSS + Tailwind CSS (Full-screen glassmorphism layout, modern Plus Jakarta Sans typography)
*   **Geospatial:** `@react-google-maps/api` + Places Autocomplete
*   **Data Visualization:** Recharts (Interactive bar graphs)
*   **Database Client:** `@supabase/supabase-js`

### Remote AI/ML Backend
*   **Framework:** FastAPI (Python)
*   **Interpolation:** `PyKrige` (Ordinary Kriging library)
*   **Deep Learning:** PyTorch (TinyTimeMixer forecasting), TensorFlow (LSTMs)

---

## 📂 Project Structure

```bash
Ecoroute-AI-/
├── backend/
│   ├── routes/
│   │   ├── ai_chat.py             # Gemini conversational chat & RAG
│   │   └── aqi_route.py           # Kriging math and route processing
│   └── services/
│       └── chat_service.py        # Conversational memory handlers
├── frontend/
│   ├── public/                    # Static assets (bg-earth.jpg)
│   ├── src/
│   │   ├── components/
│   │   │   ├── MetroCitiesAqi.tsx # Metro Grid with custom state maps
│   │   │   └── dashboard/
│   │   │       ├── NavigationMap.tsx  # Maps interface with dynamic polyline weighting
│   │   │       └── ForecastChart.tsx  # Recharts 12h visualizer
│   │   ├── pages/
│   │   │   ├── Dashboard.tsx      # Multi-panel fixed overlay layout
│   │   │   └── Chat.tsx           # VayuBot conversational AI screen
│   │   └── styles/
│   │       └── dashboard.css      # Floating cards & glassmorphic layout rules
└── main.py                        # FastAPI Server setup & startup env loaders
```

---

## 🚀 Getting Started

### Prerequisites
*   Node.js 18+
*   Python 3.10+
*   Supabase Account

### Setup Instructions

1.  **Clone and install dependencies:**
    ```bash
    git clone https://github.com/Ritikgit789/Vayuroute.git
    cd Vayuroute
    
    # Install backend deps
    pip install -r requirements.txt
    
    # Install frontend deps
    cd frontend
    npm install
    ```

2.  **Configure Environment Variables:**
    Create a `.env` file in the project root:
    ```env
    # Google Gemini & Maps Keys
    GEMINI_API_KEY=your_gemini_key
    VITE_GOOGLE_MAPS_API_KEY=your_maps_key
    
    # Supabase credentials
    SUPABASE_URL=your_project_url
    SUPABASE_KEY=your_anon_key
    ```
    *Copy this `.env` to `frontend/.env` as well to make it accessible to Vite.*

3.  **Run backend and frontend dev servers:**
    ```bash
    # Run FastAPI (Root folder)
    python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
    
    # Run Vite (frontend folder)
    npm run dev
    ```

---

## 📡 API Endpoints Reference

*   `POST /api/routes/process` - Receives origin/destination, interpolates route step exposures using Kriging, and scores alternate paths.
*   `POST /api/chat` - Converses with Gemini AI using user search histories for contextual RAG.
*   `GET /api/routes/raw` - Fetches waypoint lists between query points.
