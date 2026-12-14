# LeukNet – AI-Powered Acute Lymphoblastic Leukemia (ALL) Screening Platform

**LeukNet** is an AI-powered web platform designed to support the analysis of peripheral blood smear images for identifying blast cells associated with Acute Lymphoblastic Leukemia (ALL).

The platform integrates a deep-learning image classification model with a web-based interface, patient management, analysis sessions, and automated reporting. It is designed to make AI-assisted blood-cell analysis more accessible, particularly in resource-constrained healthcare environments.

**Live Application:** https://web-host-all-detection.vercel.app/

**Repository:** https://github.com/lockey815/Web_Host_ALL_Detection

---

## 1. Key Features

### AI-Powered Blood Smear Analysis
- Upload peripheral blood smear images for analysis.
- Identify image regions containing potential blast cells.
- Classify image regions into `blast` and `non_blast` categories.
- Generate blast probability scores.
- Highlight detected regions in annotated images.
- Analyze multiple uploaded images in a session.

### Image Processing and Quality Assessment
- Image resizing and normalization.
- Tile-based image analysis.
- Blurred-image detection.
- Stained-cell detection.
- Foreign-object identification.
- Annotated image generation.

### Patient Management
- Patient registration and management.
- Search and retrieve patient records.
- Associate analysis sessions with individual patients.
- Maintain patient-linked screening records.

### Reporting
- Generate analysis reports.
- Export reports as PDF documents.
- Retrieve previous reports.
- Generate QR-enabled report verification links.

### User Management and Security
- User registration and authentication.
- JWT-based authentication.
- Protected API endpoints.
- Configurable administrator account.
- Token expiration and session management.

---

## 2. System Architecture

LeukNet uses a separated frontend and backend architecture.

| Component | Technology |
|---|---|
| Frontend | React 18 |
| Frontend build tool | Vite |
| Routing | React Router |
| HTTP communication | Axios |
| Backend | Python |
| API framework | FastAPI |
| Machine learning | TensorFlow Lite |
| Image processing | Pillow, NumPy |
| Database | SQLite / PostgreSQL |
| ORM | SQLAlchemy |
| Authentication | JWT |
| Model hosting | Hugging Face |
| Frontend deployment | Vercel |
| Backend deployment | Render |

### Architecture Overview

```text
                USER
                  |
                  v
       REACT WEB APPLICATION
             (Vite)
                  |
                  | HTTP / REST API
                  v
          FASTAPI BACKEND
                  |
       +----------+----------+
       |          |          |
       v          v          v
   AUTHENTICATION PATIENTS  REPORTS
       |          |          |
       +----------+----------+
                  |
                  v
          IMAGE ANALYSIS
                  |
          +-------+-------+
          |               |
          v               v
     PREPROCESSING    QUALITY CHECKS
          |               |
          +-------+-------+
                  |
                  v
         TENSORFLOW LITE
           LEUKNET MODEL
                  |
                  v
         BLAST CLASSIFICATION
                  |
                  v
       ANNOTATED IMAGE + RESULTS
                  |
                  v
          REPORT GENERATION
                  |
                  v
             DATABASE
```

---

## 3. Machine Learning Model

LeukNet uses a lightweight TensorFlow Lite model derived from a ResNet50-based architecture.

**Model repository:** https://huggingface.co/Lockey815/LeukNet-ResNet50

### Model Configuration

| Parameter | Configuration |
|---|---|
| Architecture | ResNet50-based |
| Model format | TensorFlow Lite |
| Quantization | Float16 weights |
| Input dimensions | 128 × 128 |
| Input channels | 3 (RGB) |
| Classification classes | blast, non_blast |
| Blast class index | 0 |
| Default probability threshold | 0.5 |
| Preprocessing | ResNet preprocessing |

### Image Analysis Pipeline

1. Receive uploaded blood smear images.
2. Validate and decode the uploaded files.
3. Assess image quality and staining characteristics.
4. Divide suitable images into analysis tiles.
5. Resize tiles to the model's input dimensions.
6. Apply the configured preprocessing method.
7. Run inference using the TensorFlow Lite interpreter.
8. Calculate blast probabilities.
9. Identify regions exceeding the configured threshold.
10. Generate annotated images and analysis results.

The system also supports PDF uploads, which are converted into images for analysis.

---

## 4. Repository Structure

```text
Web_Host_ALL_Detection/
│
├── backend/
│   ├── app/
│   │   ├── auth.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── ml.py
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── patients.py
│   │       ├── predict.py
│   │       ├── reports.py
│   │       ├── sessions.py
│   │       ├── settings.py
│   │       └── verify.py
│   │
│   ├── main.py
│   └── requirements.txt
│
├── front_end/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── src/
│
├── package-lock.json
└── python-version
```

---

## 5. Installation and Local Development

### Prerequisites

- Python 3.11 or compatible version.
- Node.js and npm.
- Git.
- Internet connection for downloading the machine learning model.

### Step 1: Clone the Repository

```bash
git clone https://github.com/lockey815/Web_Host_ALL_Detection.git

cd Web_Host_ALL_Detection
```

### Step 2: Configure the Backend

```bash
cd backend

python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\\Scripts\\activate
```

**Linux/macOS:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### Step 3: Configure Environment Variables

Create a `.env` file inside the `backend` directory.

```env
# Application
SECRET_KEY=replace-with-a-secure-random-secret
TOKEN_HOURS=12

# Database
DATABASE_URL=sqlite:///./leuknet.db

# Frontend
FRONTEND_URL=http://localhost:5173
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

# Administrator (optional)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-secure-password

# Machine Learning
HF_MODEL_REPO=Lockey815/LeukNet-ResNet50
HF_MODEL_FILENAME=leuknet_float16.tflite
HF_MODEL_REVISION=main

PREPROCESS_MODE=resnet
CLASS_NAMES=blast,non_blast
BLAST_CLASS_INDEX=0
BLAST_PROB_THRESHOLD=0.5

# Optional Hugging Face authentication
HF_TOKEN=

# Optional AI summaries
MISTRAL_API_KEY=
MISTRAL_MODEL=mistral-small-latest
```

For production, use a strong secret key and secure administrator credentials. Never commit `.env` files or API tokens to GitHub.

### Step 4: Start the Backend

From the `backend` directory:

```bash
uvicorn main:app --reload --port 8000
```

The API will be available at:

```text
http://localhost:8000
```

Interactive API documentation:

```text
http://localhost:8000/docs
```

Health endpoint:

```text
http://localhost:8000/api/health
```

### Step 5: Start the Frontend

Open another terminal:

```bash
cd Web_Host_ALL_Detection/front_end
```

Install dependencies:

```bash
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

---

## 6. API Endpoints

The backend exposes REST API endpoints through FastAPI.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Authenticate a user |
| GET | `/api/health` | Check backend and model status |
| POST | `/api/predict` | Analyse uploaded images |
| GET | `/api/patients` | Retrieve patients |
| POST | `/api/patients` | Register a patient |
| PUT | `/api/patients/{id}` | Update patient information |
| DELETE | `/api/patients/{id}` | Delete a patient |
| GET | `/api/reports` | Retrieve reports |
| POST | `/api/reports` | Generate a report |
| GET | `/api/reports/{id}` | Retrieve a report |
| GET | `/api/reports/{id}/pdf` | Download a PDF report |
| POST | `/api/sessions/{id}/summarize` | Generate a session summary |
| GET | `/api/verify/{token}` | Verify a report |
| GET | `/api/settings` | Retrieve application settings |
| PUT | `/api/settings` | Update application settings |

Protected endpoints require a valid JWT access token.

For complete request and response schemas, visit `/docs`.

---

## 7. Deployment

The application uses separate frontend and backend deployments.

### Frontend – Vercel

1. Import the GitHub repository into Vercel.
2. Configure the frontend project and build settings.
3. Set the frontend environment variable:

```env
VITE_API_URL=https://YOUR-BACKEND-URL
```

4. Deploy the application.

Ensure the deployment configuration builds the `front_end` application.

### Backend – Render

1. Create a new Web Service.
2. Connect the GitHub repository.
3. Set the root directory to `backend`.
4. Install dependencies using:

```bash
pip install -r requirements.txt
```

5. Configure the start command:

```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

6. Configure the required environment variables.
7. Set the Hugging Face model repository and filename.
8. Configure CORS to allow the deployed frontend origin.

For persistent production data, configure PostgreSQL through `DATABASE_URL` rather than relying on temporary local storage.

---

## 8. Model and Application Limitations

- Model predictions depend on image quality, staining, magnification and specimen preparation.
- Poorly focused images may be rejected as unsuitable for analysis.
- The model is designed for blood-smear image analysis, not arbitrary photographs.
- Performance may vary across microscopes, laboratories and imaging conditions.
- Free-tier hosting may introduce cold starts and slower inference.
- Model predictions require independent clinical and laboratory validation.

**Important:** LeukNet is a research and screening-support prototype. It is not a substitute for professional laboratory assessment, hematopathological examination or clinical diagnosis.

---

## 9. Future Development

Potential areas for further development include:

- Expanded multi-class blood-cell classification.
- Improved rejection of non-microscopy images.
- More extensive validation using independent datasets.
- Improved model generalization across different microscopes.
- Explainable AI and visual interpretation.
- Integration with laboratory information management systems.
- Performance optimization for low-resource computing environments.

---

## 10. Contributing

Contributions, suggestions and research collaborations are welcome.

1. Fork this repository.
2. Create a feature branch.
3. Implement your changes.
4. Test your changes.
5. Submit a pull request.

---

## 11. Author

**Lofoga Innocent**

Biomedical Engineering | AI in Medical Imaging | Biomedical Instrumentation

GitHub: https://github.com/lockey815

---

## 12. License

Please refer to the repository's license file for licensing and redistribution conditions.

---

**LeukNet – Bringing AI-assisted blood-cell analysis closer to accessible healthcare.**
