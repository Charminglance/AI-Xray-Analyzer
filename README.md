# 🩻 AI X-Ray Analyzer

> An AI-powered radiology assistant that analyzes X-ray images locally using Google's MedGemma 4B model — no cloud, no data leaves your machine.

![License](https://img.shields.io/badge/license-MIT-blue)
![Model](https://img.shields.io/badge/model-MedGemma%204B-green)
![GPU](https://img.shields.io/badge/GPU-RTX%203060-orange)
![Stack](https://img.shields.io/badge/stack-Node.js%20%2B%20Python%20%2B%20Flask-lightgrey)

---

## 🧠 About

This project was originally conceptualized during a hackathon in 2024 — but couldn't be completed at the time due to limitations with large Kaggle datasets and lack of knowledge about running medical AI models locally.

In 2026, it was finally built properly.

The app runs **Google's MedGemma 4B** — a medical-domain vision-language model — entirely on a local GPU. Upload any X-ray image and get a structured radiology report covering findings, possible diagnoses, severity assessment, and clinical recommendations.

---

## ✨ Features

- 🔬 **AI-powered analysis** using MedGemma 4B (medical vision model by Google)
- 🖥️ **Fully local** — model runs on your GPU, no data sent to any server
- 📋 **Structured radiology report** — body region, findings, diagnoses, severity, recommendation
- 🎨 **Severity badge** — color-coded (Normal / Mild / Moderate / Severe / Critical)
- 📄 **PDF export** — download a clean clinical-style report with embedded X-ray image
- 🕓 **Analysis history** — past analyses saved locally with thumbnails
- 📱 **Mobile responsive** — works on all screen sizes
- ⚡ **Fast inference** — ~20–60 seconds per analysis on RTX 3060

---

## 🩺 What It Can Detect

MedGemma analyzes the full X-ray and reports on anything visible, including:

- Pneumonia (bacterial, viral, atypical)
- Tuberculosis (upper lobe infiltrates, cavities)
- COVID-19 patterns (bilateral infiltrates)
- Pleural effusion (fluid around lungs)
- Cardiomegaly (enlarged heart)
- Pneumothorax (collapsed lung)
- Fractures (clavicle, ribs, spine)
- And any other radiologically visible abnormality

> ⚠️ **Disclaimer**: This tool is for educational and research purposes only. It is not a substitute for professional medical diagnosis. Always consult a qualified physician.

---

## 🛠️ Tech Stack

| Layer      | Technology                                        |
| ---------- | ------------------------------------------------- |
| Frontend   | HTML, CSS, JavaScript                             |
| Backend    | Node.js, Express.js                               |
| AI Server  | Python, Flask                                     |
| AI Model   | Google MedGemma 4B (via HuggingFace Transformers) |
| PDF Export | jsPDF                                             |
| GPU        | NVIDIA RTX 3060 (CUDA 12.8)                       |

---

## ⚙️ Setup & Installation

### Prerequisites

- Node.js v18+
- Python 3.10+
- NVIDIA GPU with 6GB+ VRAM
- CUDA 12.x
- HuggingFace account (to accept MedGemma license)

### Step 1: Clone the repo

```bash
git clone https://github.com/Charminglance/AI-Xray-Analyzer.git
cd AI-Xray-Analyzer
```

### Step 2: Accept MedGemma license

Go to [huggingface.co/google/medgemma-4b-it](https://huggingface.co/google/medgemma-4b-it) and accept the Health AI Developer Foundation terms.

### Step 3: Set up environment

```bash
# Create .env file
echo "HF_TOKEN=your_huggingface_token_here" > .env
```

### Step 4: Install Node dependencies

```bash
npm install
```

### Step 5: Install Python dependencies

```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu128
pip install transformers accelerate pillow flask
```

### Step 6: Run the AI server (Terminal 1)

```bash
python medgemma_server.py
```

> First run downloads ~9GB model weights. Subsequent runs load from cache instantly.

Wait for: `MedGemma loaded and ready!`

### Step 7: Run the web server (Terminal 2)

```bash
node server.js
```

### Step 8: Open the app

Visit [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
AI-Xray-Analyzer/
├── index.html          # Frontend UI
├── style.css           # Styling
├── script.js           # Frontend logic (upload, results, history, PDF)
├── server.js           # Node.js backend (receives image, calls Python server)
├── medgemma_server.py  # Python Flask server (runs MedGemma on GPU)
├── .env                # HuggingFace token (not committed)
├── .gitignore
└── package.json
```

## 📸 Demo

> Upload an X-ray → Get a full structured radiology report in ~30 seconds

_(Add demo screenshot or screen recording here)_

---

## 🏆 Origin Story

This project started as a hackathon idea in 2024. The original concept was to build an X-ray disease detector using Kaggle datasets — but the team ran into roadblocks with dataset sizes and didn't know how to run medical AI models at the time.

Two years later, with knowledge of local LLM deployment, HuggingFace Transformers, and GPU inference, the project was finally completed — this time powered by Google's MedGemma 4B running entirely on a local RTX 3060 GPU.

---

## 👨‍💻 Built By

**Safeel** — Final year B.Tech CS student, MESCE Kuttippuram

- 🌐 [safeel.in](https://safeel.in)
- 💼 [LinkedIn](https://linkedin.com/in/itssafeel)
- 🐙 [GitHub](https://github.com/Charminglance)
- 📸 [Instagram](https://instagram.com/safeel_z)

---

## 📄 License

MIT License — feel free to use, modify, and build on this.
