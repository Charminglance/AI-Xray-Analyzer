const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const uploadContent = document.getElementById('uploadContent');
const preview = document.getElementById('preview');
const analyzeBtn = document.getElementById('analyzeBtn');
const results = document.getElementById('results');
const resultsBody = document.getElementById('resultsBody');

let selectedFile = null;

// Click to upload
uploadZone.addEventListener('click', () => fileInput.click());

// File selected
fileInput.addEventListener('change', (e) => {
    handleFile(e.target.files[0]);
});

// Drag and drop
uploadZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('dragover');
});

uploadZone.addEventListener('dragleave', () => {
    uploadZone.classList.remove('dragover');
});

uploadZone.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadZone.classList.remove('dragover');
    handleFile(e.dataTransfer.files[0]);
});

function handleFile(file) {
    if (!file) return;
    selectedFile = file;

    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
        preview.src = e.target.result;
        preview.classList.remove('hidden');
        uploadContent.classList.add('hidden');
    };
    reader.readAsDataURL(file);

    // Show analyze button
    analyzeBtn.classList.remove('hidden');

    // Hide old results
    results.classList.add('hidden');
}

// Analyze button
analyzeBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    // UI: loading state
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = 'Analyzing...';
    results.classList.remove('hidden');
    resultsBody.innerHTML = '<div class="loading">Running AI analysis — this may take 15–30 seconds</div>';

    try {
        const formData = new FormData();
        formData.append('xray', selectedFile);

        const response = await fetch('/analyze', {
            method: 'POST',
            body: formData,
        });

        const data = await response.json();

        if (data.success) {
            resultsBody.textContent = data.result;
        } else {
            resultsBody.textContent = 'Error: ' + data.error;
        }

    } catch (err) {
        resultsBody.textContent = 'Something went wrong: ' + err.message;
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = 'Analyze X-Ray';
    }
});