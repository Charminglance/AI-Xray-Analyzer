const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const uploadContent = document.getElementById('uploadContent');
const preview = document.getElementById('preview');
const analyzeBtn = document.getElementById('analyzeBtn');
const results = document.getElementById('results');
const resultsBody = document.getElementById('resultsBody');
const pdfBtn = document.getElementById('pdfBtn');
const historySection = document.getElementById('historySection');
const historyList = document.getElementById('historyList');
const newBtn = document.getElementById('newBtn');

let selectedFile = null;
let currentResult = null;
let currentImageDataUrl = null;

// Upload handlers
uploadZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));

uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});
uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('dragover'));
uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    handleFile(e.dataTransfer.files[0]);
});

newBtn.addEventListener('click', () => {
    selectedFile = null;
    currentResult = null;
    currentImageDataUrl = null;
    preview.classList.add('hidden');
    uploadContent.classList.remove('hidden');
    analyzeBtn.classList.add('hidden');
    results.classList.add('hidden');
    fileInput.value = '';
    newBtn.classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

function handleFile(file) {
    if (!file) return;
    selectedFile = file;

    const reader = new FileReader();
    reader.onload = (e) => {
        currentImageDataUrl = e.target.result;
        preview.src = currentImageDataUrl;
        preview.classList.remove('hidden');
        uploadContent.classList.add('hidden');
    };
    reader.readAsDataURL(file);

    analyzeBtn.classList.remove('hidden');
    newBtn.classList.remove('hidden');
    results.classList.add('hidden');
}

// Analyze
analyzeBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    analyzeBtn.disabled = true;
    analyzeBtn.textContent = 'Analyzing...';
    results.classList.remove('hidden');
    resultsBody.innerHTML = '<div class="loading">Running AI analysis — this may take 20–60 seconds</div>';

    try {
        const formData = new FormData();
        formData.append('xray', selectedFile);

        const response = await fetch('/analyze', {
            method: 'POST',
            body: formData,
        });

        const data = await response.json();

        if (data.success) {
            currentResult = data.result;
            renderResult(data.result);
            saveToHistory(data.result, currentImageDataUrl);
        } else {
            resultsBody.innerHTML = `<div style="color:#e53935">Error: ${data.error}</div>`;
        }

    } catch (err) {
        resultsBody.innerHTML = `<div style="color:#e53935">Something went wrong: ${err.message}</div>`;
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = 'Analyze X-Ray';
    }
});

// Render result as structured sections
function renderResult(text) {
    const sections = parseReport(text);
    let html = '';

    const sectionOrder = [
        'Body Region',
        'Image Quality', 
        'Findings',
        'Possible Diagnoses',
        'Impressions & Possible Diagnoses',
        'Severity Assessment',
        'Severity',
        'Clinical Recommendation',
        'Recommendation'
    ];

    const rendered = new Set();

    for (const key of sectionOrder) {
        if (sections[key] && !rendered.has(key)) {
            rendered.add(key);
            const label = key.replace('Impressions & Possible Diagnoses', 'Possible Diagnoses')
                            .replace('Severity Assessment', 'Severity')
                            .replace('Clinical Recommendation', 'Recommendation');

            if (label === 'Severity') {
                html += `
                    <div class="report-section">
                        <div class="report-label">${label}</div>
                        <div class="report-value">${renderSeverity(sections[key])}</div>
                    </div>
                    <div class="divider"></div>
                `;
            } else {
                html += `
                    <div class="report-section">
                        <div class="report-label">${label}</div>
                        <div class="report-value">${sections[key]}</div>
                    </div>
                    <div class="divider"></div>
                `;
            }
        }
    }

    // If parsing failed, just show raw text cleanly
    if (!html) {
        html = `<div class="report-value">${text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>')}</div>`;
    }

    resultsBody.innerHTML = html;
}

function parseReport(text) {
    const sections = {};
    // Match numbered sections like "1. **Body Region**:" or "1. Body Region:"
    const regex = /\d+\.\s+\*{0,2}([^*\n:]+)\*{0,2}\s*:?\*{0,2}\s*\n?([\s\S]*?)(?=\d+\.\s+|\n\d+\.|$)/g;
    let match;
    while ((match = regex.exec(text)) !== null) {
        const key = match[1].trim();
        const value = match[2].trim()
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/^\s*[\*\-]\s+/gm, '• ')
            .replace(/\n/g, '<br>');
        sections[key] = value;
    }
    return sections;
}

function renderSeverity(text) {
    const raw = text.toLowerCase();
    let cls = 'severity-normal';
    if (raw.includes('critical')) cls = 'severity-critical';
    else if (raw.includes('severe')) cls = 'severity-severe';
    else if (raw.includes('moderate')) cls = 'severity-moderate';
    else if (raw.includes('mild')) cls = 'severity-mild';
    return `<span class="severity-badge ${cls}">${text.replace(/<[^>]+>/g, '')}</span>`;
}

// PDF Export
pdfBtn.addEventListener('click', () => {
    if (!currentResult) return;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    // Header bar
    doc.setFillColor(26, 26, 26);
    doc.rect(0, 0, pageWidth, 28, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(255, 255, 255);
    doc.text('X-RAY ANALYSIS REPORT', 20, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.text('Powered by MedGemma 4B · For educational purposes only', 20, 21);

    // Meta info
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 38);

    // Divider
    doc.setDrawColor(235, 235, 235);
    doc.line(20, 43, pageWidth - 20, 43);

    // Parse and render sections
    const sections = parseReport(currentResult);
    const sectionOrder = [
        ['Body Region', 'BODY REGION'],
        ['Image Quality', 'IMAGE QUALITY'],
        ['Findings', 'FINDINGS'],
        ['Possible Diagnoses', 'POSSIBLE DIAGNOSES'],
        ['Impressions & Possible Diagnoses', 'POSSIBLE DIAGNOSES'],
        ['Severity', 'SEVERITY ASSESSMENT'],
        ['Severity Assessment', 'SEVERITY ASSESSMENT'],
        ['Recommendation', 'RECOMMENDATION'],
        ['Clinical Recommendation', 'RECOMMENDATION'],
    ];

    let y = 54;
    const rendered = new Set();

    for (const [key, label] of sectionOrder) {
        if (!sections[key] || rendered.has(label)) continue;
        rendered.add(label);

        // Section label
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(170, 170, 170);
        doc.text(label, 20, y);
        y += 5;

        // Section value
        const clean = sections[key].replace(/<[^>]+>/g, '').replace(/•/g, '-');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(30, 30, 30);
        const lines = doc.splitTextToSize(clean, pageWidth - 40);
        
        // Page break check
        if (y + lines.length * 5.5 > pageHeight - 20) {
            doc.addPage();
            y = 20;
        }

        doc.text(lines, 20, y);
        y += lines.length * 5.5 + 4;

        // Divider
        doc.setDrawColor(240, 240, 240);
        doc.line(20, y, pageWidth - 20, y);
        y += 8;
    }

    // Footer
    doc.setFillColor(248, 248, 248);
    doc.rect(0, pageHeight - 16, pageWidth, 16, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(180, 180, 180);
    doc.text('This report is generated by AI and is not a substitute for professional medical diagnosis.', 20, pageHeight - 6);

    doc.save(`xray-report-${Date.now()}.pdf`);
});

// History
function saveToHistory(result, imageDataUrl) {
    const history = JSON.parse(localStorage.getItem('xray-history') || '[]');
    history.unshift({
        result,
        image: imageDataUrl,
        date: new Date().toLocaleString()
    });
    // Keep only last 10
    if (history.length > 10) history.pop();
    localStorage.setItem('xray-history', JSON.stringify(history));
    renderHistory();
}

function renderHistory() {
    const history = JSON.parse(localStorage.getItem('xray-history') || '[]');
    if (history.length === 0) return;

    historySection.style.display = 'block';
    historyList.innerHTML = history.map((item, i) => `
        <div class="history-item" onclick="loadHistory(${i})">
            <img class="history-thumb" src="${item.image}" alt="xray thumbnail">
            <div class="history-meta">
                <div class="history-date">${item.date}</div>
                <div class="history-preview">${item.result.replace(/\*\*/g, '').substring(0, 120)}...</div>
            </div>
        </div>
    `).join('');
}

function loadHistory(index) {
    const history = JSON.parse(localStorage.getItem('xray-history') || '[]');
    const item = history[index];
    currentResult = item.result;
    preview.src = item.image;
    preview.classList.remove('hidden');
    uploadContent.classList.add('hidden');
    analyzeBtn.classList.add('hidden');
    newBtn.classList.remove('hidden');
    results.classList.remove('hidden');
    renderResult(item.result);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Load history on page load
renderHistory();