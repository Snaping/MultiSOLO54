const API_BASE_URL = 'http://localhost:5000/api';

let currentTaskId = null;
let selectedFile = null;

const uploadSection = document.getElementById('uploadSection');
const fileInput = document.getElementById('fileInput');
const transcribeBtn = document.getElementById('transcribeBtn');
const statusSection = document.getElementById('statusSection');
const resultSection = document.getElementById('resultSection');
const progressFill = document.getElementById('progressFill');
const statusText = document.getElementById('statusText');
const fullText = document.getElementById('fullText');
const segmentsList = document.getElementById('segmentsList');

uploadSection.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadSection.classList.add('dragover');
});

uploadSection.addEventListener('dragleave', () => {
    uploadSection.classList.remove('dragover');
});

uploadSection.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadSection.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFileSelect(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFileSelect(e.target.files[0]);
    }
});

function handleFileSelect(file) {
    const validTypes = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-flac', 'audio/ogg', 'audio/x-ms-wma', 'audio/aac'];
    const extension = file.name.split('.').pop().toLowerCase();
    const validExtensions = ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'wma', 'aac'];

    if (!validExtensions.includes(extension)) {
        alert('不支持的文件格式！请上传音频文件。');
        return;
    }

    if (file.size > 100 * 1024 * 1024) {
        alert('文件太大！最大支持 100MB。');
        return;
    }

    selectedFile = file;
    transcribeBtn.disabled = false;

    statusText.textContent = `已选择文件: ${file.name} (${formatFileSize(file.size)})`;
    statusSection.classList.add('active');
    resultSection.classList.remove('active');
}

async function startTranscription() {
    if (!selectedFile) {
        alert('请先选择音频文件');
        return;
    }

    const language = document.getElementById('language').value;
    const denoise = document.getElementById('denoise').checked;

    try {
        transcribeBtn.disabled = true;
        transcribeBtn.textContent = '⏳ 上传中...';

        updateProgress(10, '上传音频文件...');
        const formData = new FormData();
        formData.append('file', selectedFile);

        const uploadResponse = await fetch(`${API_BASE_URL}/upload`, {
            method: 'POST',
            body: formData
        });

        if (!uploadResponse.ok) {
            throw new Error('文件上传失败');
        }

        const uploadResult = await uploadResponse.json();
        currentTaskId = uploadResult.task_id;

        updateProgress(30, '开始转写...');
        transcribeBtn.textContent = '🎙️ 转写中...';

        const transcribeResponse = await fetch(`${API_BASE_URL}/transcribe/${currentTaskId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ language, denoise })
        });

        if (!transcribeResponse.ok) {
            throw new Error('转写失败');
        }

        updateProgress(90, '处理完成...');
        const transcribeResult = await transcribeResponse.json();

        displayResult(transcribeResult.result);

        updateProgress(100, '完成！');
        statusSection.classList.remove('active');
        resultSection.classList.add('active');

    } catch (error) {
        console.error('Transcription error:', error);
        alert('转写过程中出错: ' + error.message);
        transcribeBtn.disabled = false;
        transcribeBtn.textContent = '🎙️ 开始转写';
    }
}

function updateProgress(percent, text) {
    progressFill.style.width = percent + '%';
    statusText.textContent = text;
}

function displayResult(result) {
    if (!result) {
        alert('没有返回结果');
        return;
    }

    fullText.textContent = result.text || '无文本内容';

    segmentsList.innerHTML = '';

    const segments = result.segments || [];
    if (segments.length === 0) {
        segmentsList.innerHTML = '<p style="text-align: center; color: #999;">无时间戳分段</p>';
        return;
    }

    segments.forEach((segment, index) => {
        const segmentDiv = document.createElement('div');
        segmentDiv.className = 'segment-item';

        const timeDiv = document.createElement('div');
        timeDiv.className = 'segment-time';
        timeDiv.textContent = formatTime(segment.start) + ' --> ' + formatTime(segment.end);

        const textDiv = document.createElement('div');
        textDiv.className = 'segment-text';
        textDiv.textContent = segment.text || '';

        segmentDiv.appendChild(timeDiv);
        segmentDiv.appendChild(textDiv);
        segmentsList.appendChild(segmentDiv);
    });
}

function formatTime(seconds) {
    if (typeof seconds !== 'number' || isNaN(seconds)) {
        return '00:00:00';
    }

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    return [hours, minutes, secs]
        .map(v => v.toString().padStart(2, '0'))
        .join(':');
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

async function exportResult(format) {
    if (!currentTaskId) {
        alert('没有可导出的结果');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/export/${currentTaskId}?format=${format}`);

        if (!response.ok) {
            throw new Error('导出失败');
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `transcription_${currentTaskId}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

    } catch (error) {
        console.error('Export error:', error);
        alert('导出失败: ' + error.message);
    }
}

function copyResult() {
    const text = fullText.textContent;
    if (!text) {
        alert('没有文本可复制');
        return;
    }

    navigator.clipboard.writeText(text).then(() => {
        alert('文本已复制到剪贴板！');
    }).catch(err => {
        console.error('Copy error:', err);
        alert('复制失败');
    });
}

async function checkHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        if (response.ok) {
            console.log('API服务正常');
        }
    } catch (error) {
        console.warn('API服务未启动或不可用');
    }
}

checkHealth();
