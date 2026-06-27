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
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pw = doc.internal.pageSize.getWidth();
    const ph = doc.internal.pageSize.getHeight();
    const margin = 20;
    let y = 0;

    // ── BACKGROUND ───────────────────────────────────────────
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, pw, ph, 'F');

    // ── TOP ACCENT LINE ──────────────────────────────────────
    doc.setFillColor(44, 123, 229);
    doc.rect(0, 0, pw, 1.2, 'F');

    // ── LOGO / TITLE AREA ────────────────────────────────────
    y = 14;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(44, 123, 229);
    doc.text('MEDGEMMA AI', margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(180, 180, 180);
    doc.text('Radiology Report', margin + 28, y);

    // Date top right
    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.text(new Date().toLocaleString(), pw - margin, y, { align: 'right' });

    // Thin line under header
    y += 5;
    doc.setDrawColor(235, 235, 235);
    doc.setLineWidth(0.4);
    doc.line(margin, y, pw - margin, y);

    y += 10;

    // ── BIG TITLE ────────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(15, 15, 15);
    doc.text('X-Ray Analysis', margin, y);

    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(160, 160, 160);
    doc.text('AI-powered radiology report · For educational purposes only · Not a substitute for medical advice', margin, y);

    y += 12;

    // ── X-RAY IMAGE ──────────────────────────────────────────
    if (currentImageDataUrl) {
        const imgW = 60;
        const imgH = 55;
        const imgX = pw - margin - imgW;
        const imgY = 24;

        doc.setDrawColor(235, 235, 235);
        doc.setLineWidth(0.3);
        doc.roundedRect(imgX - 1, imgY - 1, imgW + 2, imgH + 2, 2, 2);

        try {
            doc.addImage(currentImageDataUrl, 'JPEG', imgX, imgY, imgW, imgH, '', 'FAST');
        } catch(e) {
            doc.addImage(currentImageDataUrl, 'PNG', imgX, imgY, imgW, imgH, '', 'FAST');
        }

        doc.setFontSize(7);
        doc.setTextColor(180, 180, 180);
        doc.text('Uploaded X-Ray', imgX + imgW / 2, imgY + imgH + 4, { align: 'center' });
    }

    // ── SECTIONS ─────────────────────────────────────────────
    const sections = parseReport(currentResult);
    const sectionOrder = [
        ['Body Region', 'Body Region', false],
        ['Image Quality', 'Image Quality', false],
        ['Findings', 'Findings', false],
        ['Possible Diagnoses', 'Possible Diagnoses', false],
        ['Impressions & Possible Diagnoses', 'Possible Diagnoses', false],
        ['Severity', 'Severity', true],
        ['Severity Assessment', 'Severity', true],
        ['Recommendation', 'Recommendation', false],
        ['Clinical Recommendation', 'Recommendation', false],
    ];

    const rendered = new Set();

    const severityColors = {
        normal:   { bg: [232, 245, 233], text: [27, 94, 32],   badge: [46, 125, 50] },
        mild:     { bg: [255, 253, 231], text: [130, 100, 0],   badge: [249, 168, 37] },
        moderate: { bg: [255, 243, 224], text: [130, 60, 0],    badge: [239, 108, 0] },
        severe:   { bg: [255, 235, 238], text: [130, 0, 30],    badge: [198, 40, 40] },
        critical: { bg: [243, 229, 245], text: [74, 0, 130],    badge: [106, 27, 154] },
    };

    for (const [key, label, isSeverity] of sectionOrder) {
        if (!sections[key] || rendered.has(label)) continue;
        rendered.add(label);

        const clean = sections[key].replace(/<[^>]+>/g, '').replace(/•\s*/g, '\n• ').trim();
        const lines = doc.splitTextToSize(clean, pw - margin * 2 - 8);
        const blockH = isSeverity ? 18 : lines.length * 5 + 14;

        if (y + blockH > ph - 22) {
            doc.addPage();
            doc.setFillColor(255, 255, 255);
            doc.rect(0, 0, pw, ph, 'F');
            y = 20;
        }

        // Section label
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(120, 120, 120);
        doc.text(label.toUpperCase(), margin, y);
        y += 5;

        if (isSeverity) {
            const sev = clean.toLowerCase();
            let colorKey = 'normal';
            if (sev.includes('critical')) colorKey = 'critical';
            else if (sev.includes('severe')) colorKey = 'severe';
            else if (sev.includes('moderate')) colorKey = 'moderate';
            else if (sev.includes('mild')) colorKey = 'mild';

            const c = severityColors[colorKey];

            // Badge background
            doc.setFillColor(...c.bg);
            doc.roundedRect(margin, y - 1, 40, 8, 2, 2, 'F');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            doc.setTextColor(...c.badge);
            doc.text(clean.trim(), margin + 20, y + 4, { align: 'center' });
            y += 14;

        } else {
            // Content box
            doc.setFillColor(249, 250, 252);
            doc.roundedRect(margin, y - 1, pw - margin * 2, blockH - 6, 2, 2, 'F');

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.setTextColor(30, 30, 30);
            doc.text(lines, margin + 4, y + 4);
            y += blockH - 2;
        }

        // Thin separator
        doc.setDrawColor(240, 240, 240);
        doc.setLineWidth(0.3);
        doc.line(margin, y, pw - margin, y);
        y += 7;
    }

    // ── FOOTER ───────────────────────────────────────────────
    doc.setDrawColor(235, 235, 235);
    doc.setLineWidth(0.4);
    doc.line(margin, ph - 14, pw - margin, ph - 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(180, 180, 180);
    doc.text('MedGemma AI · Not for clinical use · Always consult a qualified physician', pw / 2, ph - 8, { align: 'center' });

    doc.setFillColor(44, 123, 229);
    doc.rect(0, ph - 1.2, pw, 1.2, 'F');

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
    historyList.innerHTML = history.map((item, i) => {
        const sections = parseReport(item.result);
        const region = sections['Body Region'] || 'X-Ray';
        const diagnoses = sections['Possible Diagnoses'] || sections['Impressions & Possible Diagnoses'] || '';
        const severity = sections['Severity'] || sections['Severity Assessment'] || '';
        const cleanDiagnoses = diagnoses.replace(/<[^>]+>/g, '').replace(/•/g, '').substring(0, 60).trim();

        return `
        <div class="history-item" onclick="loadHistory(${i})">
            <img class="history-thumb" src="${item.image}" alt="xray thumbnail">
            <div class="history-meta">
                <div class="history-date">${item.date}</div>
                <div class="history-preview"><strong>${region}</strong> · ${cleanDiagnoses}...</div>
            </div>
            ${severity ? `<span class="severity-badge ${getSeverityClass(severity.replace(/<[^>]+>/g, '').trim())}" style="font-size:0.7rem;padding:0.2rem 0.6rem;flex-shrink:0">${severity.replace(/<[^>]+>/g, '').trim()}</span>` : ''}
        </div>`;
    }).join('');
}

function getSeverityClass(text) {
    const s = text.toLowerCase();
    if (s.includes('critical')) return 'severity-critical';
    if (s.includes('severe')) return 'severity-severe';
    if (s.includes('moderate')) return 'severity-moderate';
    if (s.includes('mild')) return 'severity-mild';
    return 'severity-normal';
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