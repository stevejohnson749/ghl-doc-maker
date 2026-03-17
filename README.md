# Enterprise PreSales Document Maker 🚀

An AI-powered web application that automates the creation of professional Pre-Sales documents (DOCX and PDF) from raw inputs like Text, Audio, Video, and PDFs. It strictly formats documents based on a fixed PDF Knowledge Base and automatically uploads generated files to Google Drive with shareable links.

---

## 📂 Complete System Architecture & Folder Structure

```text
PreSales Doc Maker/
├── backend/
│   ├── knowledge-base/        # Place fixed reference PDFs here (System constraint rules)
│   ├── generated/             # Temporary local storage for generated DOCX/PDFs
│   ├── uploads/               # Temporary storage for uploaded raw client files
│   ├── src/
│   │   ├── config/            # Environment & Google Drive configuration
│   │   ├── controllers/       # API orchestration (Upload, Process, Generate, Drive, Download)
│   │   ├── middleware/        # Error handlers, Multer file limits, Requests validators
│   │   ├── routes/            # Express Routes definition
│   │   ├── services/          # Core logic (AI, Transcription, Knowledge Base, Doc Gen, Drive)
│   │   └── utils/             # Helpers, Winston Logger
│   ├── server.js              # Express app entry point
│   ├── .env                   # Environment keys (Google Drive, Groq)
│   ├── service-account.json   # Google Cloud Service Account Keys
│   └── package.json           # Backend dependencies
│
├── frontend/
│   ├── app/                   # Next.js App Router (layout, globals.css, page.js)
│   ├── components/            # React UI Components (FileUploader, DocumentPreview, ProgressSteps)
│   ├── utils/                 # API configuration, Tailwind utility mergings
│   ├── jsconfig.json          # Path alias configuration
│   ├── .env.local             # Public NEXT variables
│   └── package.json           # Frontend dependencies and TailwindCSS V4
└── .gitignore                 # Root git ignores
```

---

## 🛠️ Step-by-Step Installation & Setup

### 1. Backend Setup

1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install Node.js dependencies:
   ```bash
   npm install
   ```
3. Prepare the Knowledge Base:
   - Place your reference PDF documents in the `backend/knowledge-base/` directory.
   - The system loads these at startup to use as the absolute source of truth for generating content.
4. Configure Environment Variables:
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Provide your Groq API key: `GROQ_API_KEY=gsk_your_key`
   - Setup Google Drive credentials.

**Google Drive Authentication (Required):**
The app automatically uploads and generates a shareable web-view link.
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Enable the **Google Drive API**.
3. Create a **Service Account** and generate a new **JSON key**.
4. Download the JSON key, rename it to `service-account.json` and place it in the `backend/` directory.
5. In your `.env` file, specify:
   ```env
   GOOGLE_SERVICE_ACCOUNT_PATH=./service-account.json
   GOOGLE_DRIVE_FOLDER_ID=your_target_google_drive_folder_id 
   ```
   *(Ensure you share your target Google Drive folder with the Service Account email!)*

### 2. Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install Next.js dependencies:
   ```bash
   npm install
   ```

---

## 🚀 Running the Application Local System

1. **Start the Backend server** (runs on port 5000):
   ```bash
   cd backend
   npm run dev
   ```
   *(Watch the terminal log to ensure your knowledge-base PDFs are loaded successfully).*

2. **Start the Frontend development server** (runs on port 3000):
   ```bash
   cd frontend
   npm run dev
   ```

3. Open your browser and navigate to: **http://localhost:3000**

---

## 🎩 How it works (The Pipeline)

1. **Input**: A drag-and-drop dashboard allows text input or `TXT / PDF / MP3 / MP4` uploads.
2. **Transcription API**: Audio tracks are extracted via FFmpeg and transcribed by `whisper-large-v3-turbo` via Groq.
3. **Keyword Filtration**: The server scans `knowledge-base` PDFs matching context variables so that token limits aren't exceeded.
4. **AI Processing**: `llama-3.3-70b-versatile` receives the client prompt + the knowledge DB to strictly draft JSON objects containing content blocks (Cover, Proposals, Workflows, Pricing, Stack).
5. **Document Rendering**: The JSON populates structured HTML -> converted to visual PDF (Puppeteer) and formatted DOCX (docx package).
6. **Cloud Archive**: The system auths to Google Drive, uploads the rendered docs, changes visibility to public viewers, and returns the direct viewer links to the UI.
