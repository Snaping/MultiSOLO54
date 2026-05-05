const API_BASE = 'http://localhost:8001/api';

let currentResult = null;
let currentFileId = null;
let currentEditingSegment = null;
let audioPlayer = null;
let isPlaying = false;

const SPEAKER_COLORS = [
    '#ef4444', '#f97316', '#eab308', '#22c55e',
    '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
];

document.getElementById('fileInput').addEventListener('change', handleFileUpload);
document.getElementById('uploadArea').addEventListener('dragover', handleDragOver);
document.getElementById('uploadArea').addEventListener('dragleave', handleDragLeave);
document.getElementById('uploadArea').addEventListener('drop', handleDrop);

function handleDragOver(e) {
    e.preventDefault();
    document.getElementById('uploadArea').classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    document.getElementById('uploadArea').classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    document.getElementById('uploadArea').classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        uploadFile(files[0]);
    }
}

async function handleFileUpload(e) {
    const file = e.target.files[0];
    if (file) {
        uploadFile(file);
    }
}

async function uploadFile(file) {
    const formData = new FormData();
    formData.append('file', file);

    document.getElementById('uploadArea').style.display = 'none';
    document.getElementById('uploadProgress').style.display = 'block';
    document.getElementById('resultsSection').style.display = 'none';

    try {
        updateProgress(10, '正在上传文件...');

        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error('上传失败');
        }

        updateProgress(70, '正在分离说话人...');

        const result = await response.json();
        currentResult = result;
        currentFileId = result.file_id;

        updateProgress(100, '处理完成!');

        setTimeout(() => {
            displayResults(result, file.name);
        }, 500);

    } catch (error) {
        console.error('Error:', error);
        alert('处理失败: ' + error.message);
        resetUploadArea();
    }
}

function updateProgress(percent, text) {
    document.getElementById('progressFill').style.width = percent + '%';
    document.getElementById('progressText').textContent = text;
}

function resetUploadArea() {
    document.getElementById('uploadArea').style.display = 'block';
    document.getElementById('uploadProgress').style.display = 'none';
    document.getElementById('progressFill').style.width = '0%';
    document.getElementById('fileInput').value = '';
}

function displayResults(result, fileName) {
    document.getElementById('uploadProgress').style.display = 'none';
    document.getElementById('resultsSection').style.display = 'block';

    document.getElementById('fileName').textContent = fileName;
    document.getElementById('duration').textContent = formatDuration(result.duration);

    displaySpeakersSummary(result.speakers);
    displayTimeline(result);
    displaySegments(result.segments, result.speakers);
}

function displaySpeakersSummary(speakers) {
    const container = document.getElementById('speakersSummary');
    container.innerHTML = speakers.map((speaker, index) => `
        <div class="speaker-badge">
            <span class="speaker-color" style="background: ${SPEAKER_COLORS[index % SPEAKER_COLORS.length]}"></span>
            <span>${speaker}</span>
        </div>
    `).join('');
}

function displayTimeline(result) {
    const container = document.getElementById('timeline');
    container.innerHTML = '';

    result.segments.forEach((segment, index) => {
        const width = ((segment.end - segment.start) / result.duration) * 100;
        const left = (segment.start / result.duration) * 100;
        const speakerIndex = result.speakers.indexOf(segment.speaker);
        const color = SPEAKER_COLORS[speakerIndex % SPEAKER_COLORS.length];

        const div = document.createElement('div');
        div.className = 'timeline-segment';
        div.style.width = width + '%';
        div.style.left = left + '%';
        div.style.background = color;
        div.textContent = segment.speaker;
        div.onclick = () => openAnnotationModal(index);
        container.appendChild(div);
    });
}

function displaySegments(segments, speakers) {
    const container = document.getElementById('segmentsList');
    container.innerHTML = segments.map((segment, index) => {
        const speakerIndex = speakers.indexOf(segment.speaker);
        const color = SPEAKER_COLORS[speakerIndex % SPEAKER_COLORS.length];

        return `
            <div class="segment-card" onclick="openAnnotationModal(${index})">
                <div class="segment-time">${formatTime(segment.start)} - ${formatTime(segment.end)}</div>
                <div class="segment-speaker">
                    <span class="speaker-color" style="background: ${color}"></span>
                    <span>${segment.speaker}</span>
                </div>
                <div class="segment-content">${segment.text || '点击添加文本标注...'}</div>
                <div class="segment-edit">✏️</div>
            </div>
        `;
    }).join('');
}

function openAnnotationModal(index) {
    currentEditingSegment = index;
    const segment = currentResult.segments[index];

    document.getElementById('segmentTime').value =
        `${formatTime(segment.start)} - ${formatTime(segment.end)}`;

    const speakerSelect = document.getElementById('speakerSelect');
    speakerSelect.innerHTML = '<option value="">选择说话人</option>' +
        currentResult.speakers.map(s =>
            `<option value="${s}" ${s === segment.speaker ? 'selected' : ''}>${s}</option>`
        ).join('');

    document.getElementById('customSpeaker').value = '';
    document.getElementById('segmentText').value = segment.text || '';

    document.getElementById('annotationModal').classList.add('active');
}

function closeModal() {
    document.getElementById('annotationModal').classList.remove('active');
    currentEditingSegment = null;
}

async function saveAnnotation() {
    if (currentEditingSegment === null) return;

    const speakerSelect = document.getElementById('speakerSelect').value;
    const customSpeaker = document.getElementById('customSpeaker').value.trim();
    const text = document.getElementById('segmentText').value.trim();

    const speaker = customSpeaker || speakerSelect;

    try {
        const response = await fetch(`${API_BASE}/annotate/${currentFileId}`, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                segment_index: currentEditingSegment,
                speaker: speaker || undefined,
                text: text || undefined
            })
        });

        if (!response.ok) {
            throw new Error('保存失败');
        }

        currentResult = await response.json();
        displayResults(currentResult, document.getElementById('fileName').textContent);
        closeModal();

    } catch (error) {
        console.error('Error:', error);
        alert('保存失败: ' + error.message);
    }
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
}

function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `总时长: ${mins}分${secs}秒`;
}

function playAll() {
    if (isPlaying) {
        stopPlayback();
        return;
    }

    isPlaying = true;
    alert('播放功能需要后端支持音频流服务');
    isPlaying = false;
}

function stopPlayback() {
    isPlaying = false;
    if (audioPlayer) {
        audioPlayer.pause();
        audioPlayer = null;
    }
}

function exportResults() {
    if (!currentResult) return;

    const exportData = {
        file: document.getElementById('fileName').textContent,
        duration: currentResult.duration,
        speakers: currentResult.speakers,
        segments: currentResult.segments.map((seg, i) => ({
            index: i + 1,
            start: seg.start,
            end: seg.end,
            duration: (seg.end - seg.start).toFixed(2),
            speaker: seg.speaker,
            text: seg.text || ''
        }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `diarization_${currentFileId}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

setInterval(async () => {
    try {
        const response = await fetch(`${API_BASE}/health`);
        const data = await response.json();
        console.log('API状态:', data);
    } catch (error) {
        console.log('API未连接，请确保后端服务已启动');
    }
}, 30000);
