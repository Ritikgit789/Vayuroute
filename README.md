# VayuRoute 🚀

> **Next-Generation AI-Powered Clean Air Routing & Exposure Analytics Engine**

VayuRoute is an advanced, spatial-AI-driven navigation platform designed to protect urban commuters. By combining real-time multi-pollutant telemetry, spatial interpolation models, and deep-learning temporal forecasting, VayuRoute guides users along paths optimized for minimum toxic exposure, establishing a new paradigm in smart-city navigation.

![Landing Page - India's Metro Cities AQI Grid](./docs/images/landing-cities.png)

---

## 📖 Table of Contents
*   [The "Why" (Our Story)](#-the-why-our-story)
*   [Key Features](#-key-features)
*   [Ordinary Kriging Spatial Interpolation Math](#-ordinary-kriging-spatial-interpolation-math)
*   [AI Forecasting Model Architecture](#-ai-forecasting-model-architecture)
*   [System Architecture & Data Flow](#-system-architecture--data-flow)
*   [Technology Stack](#-technology-stack)
*   [Getting Started](#-getting-started)

---

## 💡 The "Why" (Our Story)
Urban commuters are constantly exposed to invisible health hazards. Traditional navigation systems focus strictly on travel time or distance, steering pedestrians, runners, and cyclists through heavily congested arterial roads where exhaust fumes and particulate matter peak. 

We built **VayuRoute** to solve this. We wanted an engine that values lung health as much as travel duration. By collecting station measurements, interpolating continuous air quality surfaces, and predicting changes hours in advance, VayuRoute lets commuters choose the cleanest route rather than just the fastest.

---

## ✨ Key Features
*   📍 **AQI-Aware Pathfinding:** Calculates alternative routes styled by exposure risk (Green for best, Orange for moderate, Red for poor).
*   📊 **Metro Cities AQI Monitor:** Homepage live monitor for major Indian cities featuring custom-drawn vector state map outlines showing exact city coordinates.
*   🌿 **Ordinary Kriging Interpolation:** Generates continuous AQI exposure surfaces across routes using localized sensor arrays.
*   📈 **12-Hour Forecast Timeline:** Interactive Recharts visualizer displaying future PM2.5 trends powered by deep-learning models.
*   💬 **Conversational AI Assistant:** Translucent, glassmorphic chatbot (VayuBot) with Supabase search context memory.

![Dashboard overlay layout](./docs/images/dashboard-overlay.png)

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

To predict diurnal air quality fluctuations 12 hours into the future, VayuRoute utilizes a deep-learning sequence model:
*   **LSTM Neural Network:** A TensorFlow LSTM sequence predictor trained on localized hourly spatial sequences to forecast 12-hour trends.

---

## 🏗️ System Architecture & Data Flow

```mermaid
graph TD
    User([Urban Commuter]) -->|Interacts| UI[VayuRoute React UI]
    UI -->|Google Maps Embeds| GJS[Google Maps JS SDK]
    UI -->|REST Queries| FastAPI[FastAPI Backend Engine]
    
    subgraph AI Backend Compute
        FastAPI --> LSTM[TensorFlow LSTM: 12h Forecast]
        FastAPI --> Krige[PyKrige Ordinary Kriging Spatial Interpolator]
        FastAPI --> DB[(Supabase Database)]
    end
```

---

## 💬 VayuBot - Conversational AI Assistant

VayuBot is an integrated glassmorphic AI companion that allows commuters to converse naturally about their routing choices, regional pollutants, and travel histories.

### 1. Dynamic RAG Search Context
*   The chatbot pulls your recent Supabase routing and air quality history (`user_searches` table) dynamically.
*   It feeds this data as context, enabling VayuBot to answer relative queries like *"Summarize the air quality and routes for search #3"* with exact names, distances, and exposure ratings.

### 2. High-Availability Multi-LLM Failover Stack
To prevent downtime during rate limits or api outages, VayuBot features a three-level fallthrough architecture:
*   **Google Gemini (Primary):** Initiates with `gemini-2.5-flash-lite` for rich context reasoning.
*   **Groq Llama 3 (Secondary):** Instantly routes requests to a `llama-3.1-8b-instant` endpoint on Groq for ultra-fast, sub-second responses when Gemini limits are hit.
*   **Local Dynamic Parser (Offline Backup):** If all APIs are offline or DNS fails, a local regex-based state machine parses search history parameters to build summaries, keeping the interface completely responsive.

![AI Assistant Chat Interface](./docs/images/ai-chat.png)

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
*   **Deep Learning:** TensorFlow (LSTM spatial sequences)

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

DEMO VIDEO: https://drive.google.com/file/d/1tolhF9gvLQ7gBQUx5sb3bUpQShsby_Lz/view?usp=sharing

Code: WDD6U9
