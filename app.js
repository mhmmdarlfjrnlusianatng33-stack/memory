document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const memoryGrid = document.getElementById('memoryGrid');
    const sortSelect = document.getElementById('sortMemories');
    
    // Upload Modal
    const uploadModal = document.getElementById('uploadModal');
    const openUploadBtn = document.getElementById('openUploadModal');
    const closeUploadBtn = document.getElementById('closeUploadModal');
    const uploadForm = document.getElementById('uploadForm');
    const fileDropArea = document.getElementById('fileDropArea');
    const mediaInput = document.getElementById('mediaInput');
    const mediaPreview = document.getElementById('mediaPreview');
    
    // Voice Note
    const recordBtn = document.getElementById('recordBtn');
    const uploadAudioBtn = document.getElementById('uploadAudioBtn');
    const audioUpload = document.getElementById('audioUpload');
    const recordingStatus = document.getElementById('recordingStatus');
    const recordingTime = document.getElementById('recordingTime');
    const audioPreviewContainer = document.getElementById('audioPreviewContainer');
    const audioPreview = document.getElementById('audioPreview');
    const removeAudioBtn = document.getElementById('removeAudio');

    // Lightbox Modal
    const lightboxModal = document.getElementById('lightboxModal');
    const closeLightboxBtn = document.getElementById('closeLightbox');
    const lightboxMedia = document.getElementById('lightboxMedia');
    const lightboxDate = document.getElementById('lightboxDate');
    const lightboxDesc = document.getElementById('lightboxDesc');
    const lightboxAudioContainer = document.getElementById('lightboxAudioContainer');

    // State
    let memories = [];
    let currentMediaDataUrl = null;
    let currentMediaType = null;
    let currentAudioDataUrl = null;
    
    // Recording state
    let mediaRecorder = null;
    let audioChunks = [];
    let isRecording = false;
    let recordInterval = null;
    let recordSeconds = 0;
    let currentlyPlayingAudio = null;

    // Load initial data (dummy data for visual)
    const loadInitialData = async () => {
        const storedMemories = localStorage.getItem('golden_memories');
        if (storedMemories) {
            memories = JSON.parse(storedMemories);
        } else {
            // Load dummy data
            memories = [
                {
                    id: Date.now() + 1,
                    mediaUrl: 'C:\\Users\\LENOVO\\.gemini\\antigravity\\brain\\6481e8cb-081e-44d5-ad94-5c600f896125\\memory_picnic_1777614818367.png',
                    mediaType: 'image',
                    date: '2023-05-14',
                    desc: 'Hari Minggu yang hangat bersama keluarga. Tawa riang mengiringi piknik kecil kita di taman. Angin sepoi-sepoi dan hangatnya sinar matahari membuat momen ini tak terlupakan.',
                    audioUrl: null,
                    uploadTime: Date.now() - 100000
                },
                {
                    id: Date.now() + 2,
                    mediaUrl: 'C:\\Users\\LENOVO\\.gemini\\antigravity\\brain\\6481e8cb-081e-44d5-ad94-5c600f896125\\memory_beach_1777614884880.png',
                    mediaType: 'image',
                    date: '2022-08-20',
                    desc: 'Liburan musim panas yang penuh tawa. Matahari terbenam menjadi saksi bisu kebersamaan kita. Semoga persahabatan ini terus abadi seperti deburan ombak.',
                    audioUrl: null, // We could mock audio here if needed
                    uploadTime: Date.now() - 50000
                },
                {
                    id: Date.now() + 3,
                    mediaUrl: 'C:\\Users\\LENOVO\\.gemini\\antigravity\\brain\\6481e8cb-081e-44d5-ad94-5c600f896125\\memory_coffee_1777614919630.png',
                    mediaType: 'image',
                    date: '2024-02-10',
                    desc: 'Obrolan panjang yang intim di sudut kafe favorit. Aroma kopi yang khas menemani cerita-cerita kita tentang masa depan dan impian.',
                    audioUrl: null,
                    uploadTime: Date.now()
                }
            ];
            saveMemories();
        }
        renderMemories();
    };

    // Format Date string
    const formatDate = (dateString) => {
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('id-ID', options);
    };

    // Render Memories to Grid
    const renderMemories = () => {
        memoryGrid.innerHTML = '';
        
        // Sort logic
        const sortMode = sortSelect.value;
        const sortedMemories = [...memories].sort((a, b) => {
            if (sortMode === 'newest_upload') {
                return b.uploadTime - a.uploadTime;
            } else {
                return new Date(b.date) - new Date(a.date);
            }
        });

        sortedMemories.forEach(memory => {
            const card = document.createElement('div');
            card.className = 'memory-card';
            card.dataset.id = memory.id;
            
            let mediaHtml = '';
            if (memory.mediaType === 'image') {
                mediaHtml = `<img src="${memory.mediaUrl}" alt="Memory" class="card-media">`;
            } else if (memory.mediaType === 'video') {
                mediaHtml = `<video src="${memory.mediaUrl}" class="card-media" muted loop autoplay></video>`;
            }

            let audioIconHtml = '';
            if (memory.audioUrl) {
                audioIconHtml = `
                    <div class="card-overlay">
                        <button class="mini-play-btn" data-audio="${memory.audioUrl}" aria-label="Play Voice Note">
                            <i class="ph-fill ph-play"></i>
                        </button>
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="card-media-wrapper">
                    ${mediaHtml}
                    ${audioIconHtml}
                </div>
                <div class="card-content">
                    <span class="card-date">${formatDate(memory.date)}</span>
                    <p class="card-desc">${memory.desc}</p>
                </div>
            `;
            
            // Add click event for lightbox (except when clicking the audio play button)
            card.addEventListener('click', (e) => {
                const playBtn = e.target.closest('.mini-play-btn');
                if (playBtn) {
                    e.stopPropagation();
                    handleMiniAudioPlay(playBtn, memory.audioUrl);
                } else {
                    openLightbox(memory);
                }
            });

            memoryGrid.appendChild(card);
        });
    };

    // Handle Mini Audio Play
    const handleMiniAudioPlay = (btn, audioUrl) => {
        if (currentlyPlayingAudio && currentlyPlayingAudio.src === audioUrl) {
            // Toggle play/pause
            if (currentlyPlayingAudio.paused) {
                currentlyPlayingAudio.play();
                btn.innerHTML = '<i class="ph-fill ph-pause"></i>';
                btn.classList.add('playing');
            } else {
                currentlyPlayingAudio.pause();
                btn.innerHTML = '<i class="ph-fill ph-play"></i>';
                btn.classList.remove('playing');
            }
            return;
        }

        if (currentlyPlayingAudio) {
            currentlyPlayingAudio.pause();
            // Reset all icons
            document.querySelectorAll('.mini-play-btn').forEach(b => {
                b.innerHTML = '<i class="ph-fill ph-play"></i>';
                b.classList.remove('playing');
            });
        }

        currentlyPlayingAudio = new Audio(audioUrl);
        currentlyPlayingAudio.play();
        btn.innerHTML = '<i class="ph-fill ph-pause"></i>';
        btn.classList.add('playing');

        currentlyPlayingAudio.onended = () => {
            btn.innerHTML = '<i class="ph-fill ph-play"></i>';
            btn.classList.remove('playing');
            currentlyPlayingAudio = null;
        };
    };

    // Save to LocalStorage
    const saveMemories = () => {
        localStorage.setItem('golden_memories', JSON.stringify(memories));
    };

    // --- Modal Logic ---
    openUploadBtn.addEventListener('click', () => {
        uploadModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    });

    closeUploadBtn.addEventListener('click', () => {
        uploadModal.classList.remove('active');
        document.body.style.overflow = 'auto';
        resetForm();
    });

    const resetForm = () => {
        uploadForm.reset();
        currentMediaDataUrl = null;
        currentMediaType = null;
        currentAudioDataUrl = null;
        mediaPreview.innerHTML = '';
        mediaPreview.classList.add('hidden');
        fileDropArea.style.display = 'block';
        audioPreviewContainer.classList.add('hidden');
        audioPreview.src = '';
        
        if (isRecording) stopRecording();
    };

    // --- File Upload Logic (Media) ---
    const handleMediaFile = (file) => {
        if (!file) return;
        
        if (file.type.startsWith('image/')) {
            currentMediaType = 'image';
        } else if (file.type.startsWith('video/')) {
            currentMediaType = 'video';
        } else {
            alert('Format tidak didukung. Harap unggah foto atau video.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            currentMediaDataUrl = e.target.result;
            fileDropArea.style.display = 'none';
            mediaPreview.classList.remove('hidden');
            
            if (currentMediaType === 'image') {
                mediaPreview.innerHTML = `<img src="${currentMediaDataUrl}" alt="Preview">`;
            } else {
                mediaPreview.innerHTML = `<video src="${currentMediaDataUrl}" controls></video>`;
            }
        };
        reader.readAsDataURL(file);
    };

    mediaInput.addEventListener('change', (e) => {
        handleMediaFile(e.target.files[0]);
    });

    fileDropArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        fileDropArea.classList.add('dragover');
    });

    fileDropArea.addEventListener('dragleave', () => {
        fileDropArea.classList.remove('dragover');
    });

    fileDropArea.addEventListener('drop', (e) => {
        e.preventDefault();
        fileDropArea.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) {
            handleMediaFile(e.dataTransfer.files[0]);
        }
    });

    // --- Voice Note Logic ---
    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream);
            audioChunks = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunks.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.onload = (e) => {
                    currentAudioDataUrl = e.target.result;
                    audioPreview.src = currentAudioDataUrl;
                    audioPreviewContainer.classList.remove('hidden');
                };
                reader.readAsDataURL(audioBlob);
                
                // Stop all tracks to release microphone
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            isRecording = true;
            recordBtn.innerHTML = '<i class="ph-fill ph-stop"></i> Stop Rekam';
            recordBtn.classList.add('recording');
            recordingStatus.classList.add('active');
            recordSeconds = 0;
            recordingTime.textContent = formatTime(0);
            
            recordInterval = setInterval(() => {
                recordSeconds++;
                recordingTime.textContent = formatTime(recordSeconds);
            }, 1000);

        } catch (err) {
            console.error('Error accessing microphone:', err);
            alert('Tidak dapat mengakses mikrofon. Pastikan Anda telah memberikan izin.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorder && isRecording) {
            mediaRecorder.stop();
            isRecording = false;
            clearInterval(recordInterval);
            recordBtn.innerHTML = '<i class="ph ph-microphone"></i> Rekam Suara';
            recordBtn.classList.remove('recording');
            recordingStatus.classList.remove('active');
        }
    };

    recordBtn.addEventListener('click', () => {
        if (!isRecording) {
            startRecording();
        } else {
            stopRecording();
        }
    });

    uploadAudioBtn.addEventListener('click', () => {
        audioUpload.click();
    });

    audioUpload.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('audio/')) {
            const reader = new FileReader();
            reader.onload = (ev) => {
                currentAudioDataUrl = ev.target.result;
                audioPreview.src = currentAudioDataUrl;
                audioPreviewContainer.classList.remove('hidden');
            };
            reader.readAsDataURL(file);
        }
    });

    removeAudioBtn.addEventListener('click', () => {
        currentAudioDataUrl = null;
        audioPreview.src = '';
        audioPreviewContainer.classList.add('hidden');
    });

    // --- Form Submission ---
    uploadForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (!currentMediaDataUrl) {
            alert('Harap unggah foto atau video.');
            return;
        }

        const date = document.getElementById('dateInput').value;
        const desc = document.getElementById('descInput').value;

        const newMemory = {
            id: Date.now(),
            mediaUrl: currentMediaDataUrl,
            mediaType: currentMediaType,
            date: date,
            desc: desc,
            audioUrl: currentAudioDataUrl,
            uploadTime: Date.now()
        };

        memories.unshift(newMemory);
        saveMemories();
        renderMemories();
        
        uploadModal.classList.remove('active');
        document.body.style.overflow = 'auto';
        resetForm();
    });

    // --- Sort Handling ---
    sortSelect.addEventListener('change', () => {
        renderMemories();
    });

    // --- Lightbox Logic ---
    const openLightbox = (memory) => {
        lightboxModal.classList.add('active');
        document.body.style.overflow = 'hidden';

        // Set Media
        if (memory.mediaType === 'image') {
            lightboxMedia.innerHTML = `<img src="${memory.mediaUrl}" alt="Memory">`;
        } else {
            lightboxMedia.innerHTML = `<video src="${memory.mediaUrl}" controls autoplay></video>`;
        }

        // Set Info
        lightboxDate.textContent = formatDate(memory.date);
        lightboxDesc.textContent = memory.desc;

        // Set Audio
        if (memory.audioUrl) {
            lightboxAudioContainer.innerHTML = `
                <p style="margin-bottom: 0.5rem; font-weight: 500;">Voice Note</p>
                <audio src="${memory.audioUrl}" controls autoplay></audio>
            `;
            // Stop mini audio if playing
            if (currentlyPlayingAudio) {
                currentlyPlayingAudio.pause();
                document.querySelectorAll('.mini-play-btn').forEach(b => {
                    b.innerHTML = '<i class="ph-fill ph-play"></i>';
                    b.classList.remove('playing');
                });
            }
        } else {
            lightboxAudioContainer.innerHTML = '';
        }
    };

    closeLightboxBtn.addEventListener('click', () => {
        lightboxModal.classList.remove('active');
        document.body.style.overflow = 'auto';
        // Stop any playing audio/video in lightbox
        lightboxMedia.innerHTML = '';
        lightboxAudioContainer.innerHTML = '';
    });

    // Close modals on clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === uploadModal) {
            closeUploadBtn.click();
        }
        if (e.target === lightboxModal) {
            closeLightboxBtn.click();
        }
    });

    // Initialize
    loadInitialData();
});
