// --- DATA & STATE ---
let logs = JSON.parse(localStorage.getItem('skinLogs')) || [];

document.addEventListener('DOMContentLoaded', () => {
    renderLogs();
    initDateTimeInputs();
});

// --- CORE FUNCTIONS ---

function addLog(type) {
    let newLog = {
        id: Date.now(),
        type: type,
        timestamp: null, // milliseconds
        details: {}
    };

    if (type === 'food') {
        const name = document.getElementById('food-name').value;
        const timeStr = document.getElementById('food-time').value;
        
        if (!name || !timeStr) return alert("Isi nama makanan dan waktu!");
        
        newLog.timestamp = new Date(timeStr).getTime();
        newLog.details = { name: name };
        
    } else if (type === 'reaction') {
        const reaction = document.getElementById('reaction-type').value;
        const severity = document.querySelector('input[name="severity"]:checked').value;
        const timeStr = document.getElementById('reaction-time').value;

        if (!timeStr) return alert("Isi waktu reaksi!");

        newLog.timestamp = new Date(timeStr).getTime();
        newLog.details = { name: reaction, severity: severity };
    }

    logs.push(newLog);
    // Urutkan berdasarkan waktu terbaru
    logs.sort((a, b) => b.timestamp - a.timestamp);
    
    saveData();
    closeModal(type === 'food' ? 'modal-food' : 'modal-reaction');
    renderLogs();
    
    // Reset inputs
    document.getElementById('food-name').value = '';
}

function deleteLog(id) {
    if(confirm("Hapus catatan ini?")) {
        logs = logs.filter(log => log.id !== id);
        saveData();
        renderLogs();
    }
}

function saveData() {
    localStorage.setItem('skinLogs', JSON.stringify(logs));
}

// --- RENDERING ---

function renderLogs() {
    const container = document.getElementById('log-list');
    container.innerHTML = '';

    if (logs.length === 0) {
        container.innerHTML = '<div class="empty-state" style="text-align:center; padding:20px; color:#94a3b8;">Belum ada catatan.<br>Mulai catat makananmu!</div>';
        return;
    }

    logs.forEach(log => {
        const dateObj = new Date(log.timestamp);
        const timeStr = dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        const dateStr = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

        let icon = log.type === 'food' ? '<i class="fa-solid fa-bowl-food"></i>' : '<i class="fa-solid fa-triangle-exclamation"></i>';
        let title = log.details.name;
        let subtitle = log.type === 'food' ? 'Konsumsi' : `Tingkat: ${log.details.severity}`;

        container.innerHTML += `
        <div class="log-item type-${log.type}">
            <div class="log-time">
                ${timeStr}<br><span style="font-size:0.7em; font-weight:400">${dateStr}</span>
            </div>
            <div class="log-content" style="flex:1">
                <h4>${icon} ${title}</h4>
                <p>${subtitle}</p>
            </div>
            <button class="btn-delete" onclick="deleteLog(${log.id})"><i class="fa-solid fa-trash"></i></button>
        </div>
        `;
    });
}

// --- PATTERN ANALYSIS LOGIC (THE BRAIN) ---

function analyzePatterns() {
    const container = document.getElementById('suspect-list');
    container.innerHTML = '<p style="text-align:center; color:#94a3b8;">Menganalisis data...</p>';

    // 1. Ambil semua log Reaksi
    const reactions = logs.filter(l => l.type === 'reaction');

    if (reactions.length === 0) {
        container.innerHTML = '<p style="text-align:center; margin-top:20px;">Belum ada data reaksi alergi untuk dianalisis.</p>';
        return;
    }

    let foodSuspects = {}; // Object untuk menghitung frekuensi: { "Telur": 2, "Udang": 1 }

    // 2. Loop setiap reaksi
    reactions.forEach(reaction => {
        const reactionTime = reaction.timestamp;
        
        // 3. Cari makanan yang dimakan 12 JAM SEBELUM reaksi terjadi
        // 12 jam = 12 * 60 * 60 * 1000 ms
        const timeWindow = 12 * 60 * 60 * 1000; 

        const foodsBefore = logs.filter(l => 
            l.type === 'food' && 
            l.timestamp < reactionTime && 
            l.timestamp >= (reactionTime - timeWindow)
        );

        // 4. Hitung kemunculan makanan
        foodsBefore.forEach(food => {
            // Bersihkan nama makanan (lowercase & trim) agar "Telur" dan "telur " dianggap sama
            const foodName = food.details.name.toLowerCase().trim();
            if (foodSuspects[foodName]) {
                foodSuspects[foodName]++;
            } else {
                foodSuspects[foodName] = 1;
            }
        });
    });

    // 5. Ubah ke Array dan Sortir dari yang terbanyak
    let sortedSuspects = Object.keys(foodSuspects).map(key => {
        return { name: key, count: foodSuspects[key] };
    }).sort((a, b) => b.count - a.count);

    // 6. Render Hasil
    container.innerHTML = '';
    if (sortedSuspects.length === 0) {
        container.innerHTML = '<p>Tidak ditemukan data makanan dalam 12 jam sebelum reaksi.</p>';
    } else {
        sortedSuspects.forEach(item => {
            // Kapitalisasi huruf awal
            const displayName = item.name.charAt(0).toUpperCase() + item.name.slice(1);
            
            container.innerHTML += `
            <div class="suspect-card">
                <span>${displayName}</span>
                <div class="suspect-count">${item.count}x Terdeteksi</div>
            </div>
            `;
        });
    }
}

// --- UTILS ---

function switchTab(tab) {
    document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    
    document.getElementById(`view-${tab}`).classList.add('active');
    
    // Update active nav styling (simple index check)
    if(tab === 'journal') document.querySelectorAll('.nav-item')[0].classList.add('active');
    if(tab === 'analysis') {
        document.querySelectorAll('.nav-item')[1].classList.add('active');
        analyzePatterns(); // Jalankan analisis saat tab dibuka
    }
}

function openModal(id) {
    document.getElementById(id).classList.add('open');
    initDateTimeInputs(); // Refresh waktu saat buka
}

function closeModal(id) {
    document.getElementById(id).classList.remove('open');
}

function initDateTimeInputs() {
    // Set default value input datetime-local ke waktu sekarang
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    const isoString = now.toISOString().slice(0, 16);
    
    document.getElementById('food-time').value = isoString;
    document.getElementById('reaction-time').value = isoString;
}