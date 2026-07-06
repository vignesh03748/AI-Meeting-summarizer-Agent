# 🎙️ AI Meeting Summarizer Agent

An AI-powered web application that converts meeting audio into text, generates concise meeting summaries, extracts action items, and creates downloadable PDF meeting minutes.

---

## 🚀 Features

- 🎤 Upload meeting audio files
- 📝 Speech-to-text transcription using OpenAI Whisper
- 🤖 AI-generated meeting summaries
- ✅ Automatic action item extraction
- 📅 Deadline detection
- 📄 Download meeting minutes as PDF
- 💾 Store meeting history
- 🔍 Search previous meetings
- 📱 Responsive and user-friendly interface

---

## 🛠️ Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript
- Bootstrap

### Backend
- Python
- Flask

### Database
- MySQL

### AI Services
- OpenAI Whisper API
- OpenAI GPT API

### Additional Libraries
- ReportLab
- python-dotenv
- mysql-connector-python

---

## 📂 Project Structure

```
meeting-summarizer/
│
├── app.py
├── config.py
├── database.py
├── requirements.txt
├── .env
│
├── uploads/
├── generated_pdf/
│
├── templates/
│   ├── index.html
│   └── history.html
│
├── static/
│   ├── css/
│   ├── js/
│   └── images/
│
└── README.md
```

---

## ⚙️ Installation

### Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/meeting-summarizer.git
```

### Navigate to the project

```bash
cd meeting-summarizer
```

### Create a virtual environment

```bash
python -m venv venv
```

### Activate the virtual environment

Windows

```bash
venv\Scripts\activate
```

Linux/macOS

```bash
source venv/bin/activate
```

### Install dependencies

```bash
pip install -r requirements.txt
```

### Configure environment variables

Create a `.env` file and add:

```env
OPENAI_API_KEY=your_openai_api_key
MYSQL_HOST=localhost
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=meeting_summarizer
```

### Run the application

```bash
python app.py
```

Open your browser:

```
http://127.0.0.1:5000
```

---

## 🔄 Application Workflow

1. Upload an audio recording.
2. Convert speech to text using Whisper.
3. Generate a meeting summary with GPT.
4. Extract action items and deadlines.
5. Save results to the database.
6. Generate a downloadable PDF report.

---

## 📸 Screenshots

Add screenshots here.

Example:

- Home Page
- Upload Page
- Meeting Summary
- PDF Report

---

## 🔮 Future Enhancements

- Live meeting transcription
- Speaker identification
- Zoom and Google Meet integration
- Microsoft Teams integration
- Email meeting summaries
- Calendar integration
- AI chatbot for meeting Q&A
- Multi-language support
- Sentiment analysis
- Cloud deployment

---

## 👨‍💻 Author

**Vignesh**

Final Year Electronics and Communication Engineering (ECE)

---

## 📄 License

This project is developed for educational and portfolio purposes.
