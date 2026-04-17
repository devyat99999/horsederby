let currentUser = checkAuth();
if (!currentUser) {
    window.location.href = 'index.html';
}

let horses = loadHorses();
let pendingHorses = loadPendingHorses();
let raceData = loadRaceData();
let userStats = loadUserStats(currentUser.login);
let currentPrediction = getUserPrediction(currentUser.login);
let timerInterval = null;

const usernameSpan = document.getElementById('usernameSpan');
const roleSpan = document.getElementById('roleSpan');
const logoutBtn = document.getElementById('logoutBtn');
const profileBtn = document.getElementById('profileBtn');
const adminPanelDiv = document.getElementById('adminPanel');
const userAnnouncePanelDiv = document.getElementById('userAnnouncePanel');
const horsesGrid = document.getElementById('horsesGrid');
const resultArea = document.getElementById('resultArea');
const totalBetsSpan = document.getElementById('totalBets');
const correctBetsSpan = document.getElementById('correctBets');
const accuracySpan = document.getElementById('accuracy');
const horsesCountSpan = document.getElementById('horsesCount');
const winnerSelect = document.getElementById('winnerSelect');
const preselectWinnerBtn = document.getElementById('preselectWinnerBtn');
const clearPreselectBtn = document.getElementById('clearPreselectBtn');
const adminAnnounceBtn = document.getElementById('adminAnnounceBtn');
const userAnnounceBtn = document.getElementById('userAnnounceBtn');
const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
const setDeadlineBtn = document.getElementById('setDeadlineBtn');
const raceEndTimeInput = document.getElementById('raceEndTime');
const timerDisplay = document.getElementById('timerDisplay');
const timerValueSpan = document.getElementById('timerValue');
const raceStatusTextSpan = document.getElementById('raceStatusText');
const presetWinnerInfo = document.getElementById('presetWinnerInfo');
const horseModal = document.getElementById('horseModal');
const modalContent = document.getElementById('modalContent');
const profileModal = document.getElementById('profileModal');
const profileModalContent = document.getElementById('profileModalContent');
const jockeyProfileModal = document.getElementById('jockeyProfileModal');
const jockeyProfileModalContent = document.getElementById('jockeyProfileModalContent');
const jockeyRequestSelect = document.getElementById('jockeyRequestSelect');
const approveJockeyBtn = document.getElementById('approveJockeyBtn');
const rejectJockeyBtn = document.getElementById('rejectJockeyBtn');
const horseProposalSelect = document.getElementById('horseProposalSelect');
const approveHorseBtn = document.getElementById('approveHorseBtn');
const rejectHorseBtn = document.getElementById('rejectHorseBtn');
const adminDetailsPanel = document.getElementById('adminDetailsPanel');
const adminDetailsContent = document.getElementById('adminDetailsContent');

function updateStatsUI() {
    totalBetsSpan.innerText = userStats.totalPredictions;
    correctBetsSpan.innerText = userStats.correctPredictions;
    let acc = userStats.totalPredictions === 0 ? 0 : (userStats.correctPredictions / userStats.totalPredictions) * 100;
    accuracySpan.innerText = Math.round(acc) + '%';
    horsesCountSpan.innerText = horses.length;
}

function canMakePrediction() {
    return !raceData.isRaceFinished && raceData.raceDeadline && Date.now() < raceData.raceDeadline && 
           raceData.announcedWinnerId === null && !raceData.pendingAnnounce;
}

function finalizeRace() {
    if (raceData.isRaceFinished && raceData.announcedWinnerId !== null) return false;
    if (horses.length === 0) {
        resultArea.innerHTML = `<span>Нет лошадей для забега</span>`;
        return false;
    }
    
    let finalWinnerId = raceData.preselectedWinnerId;
    if (finalWinnerId === null) {
        let totalWeight = horses.reduce((s,h)=>s+h.form,0);
        let rand = Math.random() * totalWeight;
        let accum = 0;
        for(let h of horses) {
            accum += h.form;
            if(rand <= accum) { finalWinnerId = h.id; break; }
        }
        if(finalWinnerId === null && horses.length) finalWinnerId = horses[0].id;
        resultArea.innerHTML = `<span>Победитель не был выбран администратором. Определён случайно.</span>`;
    }
    
    const winnerHorse = horses.find(h=>h.id===finalWinnerId);
    if(!winnerHorse) return false;
    
    raceData.announcedWinnerId = finalWinnerId;
    raceData.isRaceFinished = true;
    raceData.pendingAnnounce = false;
    saveRaceData(raceData);
    
    let message = '';
    if (currentUser.role === 'user' && currentPrediction !== null) {
        const isCorrect = (currentPrediction === finalWinnerId);
        userStats.totalPredictions += 1;
        if(isCorrect) userStats.correctPredictions += 1;
        saveUserStats(currentUser.login, userStats);
        updateStatsUI();
        message = isCorrect ? `✅ Ваш прогноз оправдался! Вы выбрали ${winnerHorse.name}.` : `❌ Ваш прогноз не совпал. Победитель: ${winnerHorse.name}.`;
        currentPrediction = null;
        savePrediction(currentUser.login, null);
    } else {
        if(currentUser.role === 'user') {
            message = `Вы не сделали прогноз. Победитель: ${winnerHorse.name}.`;
        } else {
            message = `Победитель забега: ${winnerHorse.name} (${winnerHorse.jockey})`;
        }
    }
    
    resultArea.innerHTML = `<div style="font-size:1.2rem;">🏆 ОБЪЯВЛЕНЫ РЕЗУЛЬТАТЫ: ${winnerHorse.name}</div><div>${message}</div>`;
    updateRaceDisplay();
    renderHorses();
    updateAdminSelects();
    return true;
}

function adminScheduleAnnounce() {
    if (currentUser.role !== 'admin') {
        resultArea.innerHTML = `<span>Только администратор может использовать эту функцию.</span>`;
        return;
    }
    if (raceData.isRaceFinished && raceData.announcedWinnerId !== null) {
        resultArea.innerHTML = `<span>Забег уже завершён.</span>`;
        return;
    }
    if (!raceData.raceDeadline) {
        resultArea.innerHTML = `<span>Сначала установите время забега!</span>`;
        return;
    }
    if (raceData.preselectedWinnerId === null) {
        resultArea.innerHTML = `<span>⚠️ Сначала выберите победителя из списка!</span>`;
        return;
    }
    
    const now = Date.now();
    if (now >= raceData.raceDeadline) {
        finalizeRace();
    } else {
        raceData.pendingAnnounce = true;
        saveRaceData(raceData);
        const winnerName = horses.find(h=>h.id===raceData.preselectedWinnerId)?.name;
        resultArea.innerHTML = `<span>⏳ Объявление результатов запланировано после окончания таймера. Победитель: ${winnerName}</span>`;
        updateRaceDisplay();
        renderHorses();
    }
}

function userFinalizeRace() {
    if (currentUser.role !== 'user') {
        resultArea.innerHTML = `<span>Доступно только для пользователей.</span>`;
        return;
    }
    if (raceData.isRaceFinished && raceData.announcedWinnerId !== null) {
        resultArea.innerHTML = `<span>Забег уже завершён.</span>`;
        return;
    }
    if (!raceData.raceDeadline) {
        resultArea.innerHTML = `<span>Администратор ещё не установил время забега.</span>`;
        return;
    }
    
    const now = Date.now();
    if (now < raceData.raceDeadline) {
        resultArea.innerHTML = `<span>⏰ Таймер ещё не истёк! Дождитесь окончания времени приёма прогнозов (осталось ${Math.floor((raceData.raceDeadline-now)/1000)} сек).</span>`;
        return;
    }
    
    if (raceData.preselectedWinnerId === null) {
        resultArea.innerHTML = `<span>Администратор ещё не выбрал победителя. Результат будет определён случайно.</span>`;
    }
    finalizeRace();
}

function updateRaceDisplay() {
    if(raceData.isRaceFinished && raceData.announcedWinnerId !== null) {
        raceStatusTextSpan.innerHTML = `ЗАБЕГ ЗАВЕРШЁН • ПОБЕДИТЕЛЬ ОБЪЯВЛЕН`;
        timerDisplay.style.display = 'none';
        presetWinnerInfo.innerHTML = '';
        return;
    }
    if(!raceData.raceDeadline) {
        raceStatusTextSpan.innerHTML = `Забег не активен.`;
        timerDisplay.style.display = 'none';
        presetWinnerInfo.innerHTML = '';
        return;
    }
    const now = Date.now();
    if(now < raceData.raceDeadline) {
        let statusText = `ПРИЁМ ПРОГНОЗОВ АКТИВЕН! Окончание: ${new Date(raceData.raceDeadline).toLocaleString()}`;
        if(raceData.pendingAnnounce) statusText += ` (объявление результатов запланировано)`;
        raceStatusTextSpan.innerHTML = statusText;
        timerDisplay.style.display = 'block';
    } else {
        if(!raceData.isRaceFinished) {
            if(raceData.pendingAnnounce) {
                finalizeRace();
            } else {
                raceStatusTextSpan.innerHTML = `ВРЕМЯ ИСТЕКЛО! Нажмите кнопку «Объявить результаты», чтобы завершить забег.`;
            }
        } else {
            raceStatusTextSpan.innerHTML = `ЗАБЕГ ЗАВЕРШЁН`;
        }
        timerDisplay.style.display = 'none';
    }
    
    let infoHtml = '';
    if(raceData.preselectedWinnerId !== null && !raceData.isRaceFinished && raceData.announcedWinnerId === null) {
        const winnerHorse = horses.find(h => h.id === raceData.preselectedWinnerId);
        if(winnerHorse) {
            infoHtml = `<div class="preset-winner-badge">Выбран победитель: ${winnerHorse.name}</div>`;
            if(raceData.pendingAnnounce) {
                infoHtml += `<div class="preset-winner-badge" style="background:#2e7d32;">Ожидание окончания таймера для объявления...</div>`;
            }
        }
    } else if(raceData.preselectedWinnerId === null && raceData.raceDeadline && !raceData.isRaceFinished && !raceData.pendingAnnounce && raceData.announcedWinnerId === null) {
        infoHtml = `<div class="preset-winner-badge" style="background:#5f6a5c;">Администратор ещё не выбрал победителя.</div>`;
    }
    presetWinnerInfo.innerHTML = infoHtml;
}

function startTimer() {
    if(timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        if(raceData.isRaceFinished) { 
            if(timerDisplay) timerDisplay.style.display = 'none'; 
            updateRaceDisplay(); 
            renderHorses(); 
            return; 
        }
        if(!raceData.raceDeadline) { 
            updateRaceDisplay(); 
            return; 
        }
        const now = Date.now();
        if(now >= raceData.raceDeadline) { 
            timerDisplay.style.display = 'none'; 
            updateRaceDisplay(); 
            renderHorses();
            return; 
        }
        const diff = raceData.raceDeadline - now;
        const hours = Math.floor(diff/3600000), minutes = Math.floor((diff%3600000)/60000), seconds = Math.floor((diff%60000)/1000);
        timerValueSpan.innerText = `${hours.toString().padStart(2,'0')}:${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;
        timerDisplay.style.display = 'block'; 
        updateRaceDisplay();
    }, 1000);
}

function preselectWinner() {
    if(currentUser.role !== 'admin') { 
        resultArea.innerHTML = `<span>Только администратор может выбирать победителя</span>`; 
        return; 
    }
    if(raceData.isRaceFinished) { 
        resultArea.innerHTML = `<span>Забег уже завершён</span>`; 
        return; 
    }
    const val = winnerSelect.value;
    if(val && val.startsWith('horse_')) {
        const horseId = parseInt(val.split('_')[1]);
        const horse = horses.find(h=>h.id===horseId);
        if(horse) {
            raceData.preselectedWinnerId = horseId;
            raceData.pendingAnnounce = false;
            saveRaceData(raceData);
            resultArea.innerHTML = `<span>👑 Победитель выбран: ${horse.name}. Нажмите «Объявить результаты».</span>`;
            updateRaceDisplay();
            renderHorses();
        }
    }
}

function clearPreselect() {
    if(currentUser.role !== 'admin') {
        resultArea.innerHTML = `<span>Только администратор</span>`;
        return;
    }
    if(raceData.isRaceFinished) { 
        resultArea.innerHTML = `<span>Забег завершён, сброс невозможен</span>`; 
        return; 
    }
    raceData.preselectedWinnerId = null;
    raceData.pendingAnnounce = false;
    saveRaceData(raceData);
    resultArea.innerHTML = `<span>Выбор победителя сброшен.</span>`;
    updateRaceDisplay();
    renderHorses();
}

function setRaceDeadline() {
    if(currentUser.role !== 'admin') {
        resultArea.innerHTML = `<span>Только администратор может установить время</span>`;
        return;
    }
    const endVal = raceEndTimeInput.value;
    if(!endVal) { 
        resultArea.innerHTML = `<span>Укажите время окончания</span>`; 
        return; 
    }
    const endTime = new Date(endVal).getTime();
    if(endTime <= Date.now()) { 
        resultArea.innerHTML = `<span>Время должно быть в будущем</span>`; 
        return; 
    }
    raceData.raceDeadline = endTime;
    raceData.isRaceFinished = false;
    raceData.announcedWinnerId = null;
    raceData.pendingAnnounce = false;
    raceData.preselectedWinnerId = null;
    saveRaceData(raceData);
    currentPrediction = null;
    savePrediction(currentUser.login, null);
    updateRaceDisplay();
    startTimer();
    renderHorses();
    resultArea.innerHTML = `<span>✅ Установлено время окончания: ${new Date(endTime).toLocaleString()}. Администратор, выберите победителя.</span>`;
    updateAdminSelects();
}

function deleteSelected() {
    if(currentUser.role !== 'admin') return;
    const val = winnerSelect.value;
    if(val && val.startsWith('horse_')){
        const hid = parseInt(val.split('_')[1]);
        const idx = horses.findIndex(h=>h.id===hid);
        if(idx!==-1) { 
            const horseName = horses[idx].name;
            horses.splice(idx,1); 
            saveHorses(horses);
            if(currentPrediction===hid) {
                currentPrediction=null;
                savePrediction(currentUser.login, null);
            }
            if(raceData.preselectedWinnerId === hid) {
                raceData.preselectedWinnerId = null;
                saveRaceData(raceData);
            }
            renderHorses(); 
            updateAdminSelects(); 
            updateStatsUI(); 
            resultArea.innerHTML = `<span>Лошадь "${horseName}" удалена</span>`;
        }
    }
}

function showHorseInfo(horse) {
    let winRate = horse.totalRaces > 0 ? ((horse.wins/horse.totalRaces)*100).toFixed(1) : 0;
    
    const isRegisteredJockey = horse.jockeyLogin && isJockey(horse.jockeyLogin);
    const jockeyDisplay = isRegisteredJockey 
        ? `<span class="jockey-name-link" style="color: #d68b3c; cursor: pointer; text-decoration: underline; font-weight: bold;" onclick="event.stopPropagation(); showJockeyProfile('${horse.jockeyLogin}', '${horse.jockey}')">${horse.jockey} 👆</span>`
        : horse.jockey;
    
    modalContent.innerHTML = `
        <h2>🐴 ${horse.name}</h2>
        ${horse.photoUrl ? `<img src="${horse.photoUrl}" class="horse-photo">` : '<div class="horse-photo" style="font-size:3rem;">🐎</div>'}
        <div class="horse-detail-item"><strong>Жокей:</strong> ${jockeyDisplay}</div>
        <div class="horse-detail-item"><strong>Ферма / Конный завод:</strong> ${horse.farm || '—'}</div>
        <div class="horse-detail-item"><strong>Номер лошади (тавро):</strong> ${horse.horseNumber || '—'}</div>
        <div class="horse-detail-item"><strong>Пол:</strong> ${horse.gender}</div>
        <div class="horse-detail-item"><strong>Порода:</strong> ${horse.breed}</div>
        <div class="horse-detail-item"><strong>Масть:</strong> ${horse.color}</div>
        <div class="horse-detail-item"><strong>Форма:</strong> ${horse.form}</div>
        <div class="horse-detail-item"><strong>Статистика:</strong> ${horse.totalRaces} заг., побед ${horse.wins}, пораж. ${horse.losses} (${winRate}%)</div>
        <div class="horse-detail-item"><strong>Достижения:</strong> ${horse.notes || '—'}</div>
        <div style="margin-top: 20px; text-align: center;">
            <button id="closeHorseModal" class="force-win-btn" style="background: #8b6946;">Закрыть</button>
        </div>
    `;
    
    horseModal.style.display = 'flex';
    
    setTimeout(() => {
        const closeBtn = document.getElementById('closeHorseModal');
        if(closeBtn) {
            closeBtn.onclick = () => {
                horseModal.style.display = 'none';
            };
        }
    }, 100);
}

function showJockeyProfile(jockeyLogin, jockeyName) {
    const jockeyData = loadJockeyData(jockeyLogin);
    const jockeyHorses = getJockeyHorses(jockeyLogin);
    
    let displayName = jockeyName;
    let displayEmail = '';
    let displayPhoto = '';
    let displayBio = '';
    
    if (jockeyData) {
        displayName = jockeyData.name || jockeyName;
        displayEmail = jockeyData.email || '';
        displayPhoto = jockeyData.photo || '';
        displayBio = jockeyData.bio || 'Информация не указана';
    } else {
        displayBio = 'Жокей не зарегистрирован в системе. Информация о профиле отсутствует.';
    }
    
    let horsesHtml = '';
    if (jockeyHorses.length > 0) {
        horsesHtml = '<h3>🐎 Лошади жокея:</h3><div style="margin-top: 15px; max-height: 300px; overflow-y: auto;">';
        jockeyHorses.forEach(horse => {
            let winRate = horse.totalRaces > 0 ? ((horse.wins/horse.totalRaces)*100).toFixed(1) : 0;
            horsesHtml += `
                <div style="background: #f5ede0; border-radius: 20px; padding: 12px; margin-bottom: 10px; cursor: pointer; transition: all 0.2s;" 
                     onmouseover="this.style.transform='translateX(5px)'" 
                     onmouseout="this.style.transform='translateX(0)'"
                     onclick="closeJockeyModalAndShowHorse(${horse.id})">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <div style="font-size: 2rem;">${horse.photoUrl ? '🐴' : '🐎'}</div>
                        <div style="flex: 1;">
                            <strong>${horse.name}</strong><br>
                            <span style="font-size: 12px;">Форма: ${horse.form} | Побед: ${horse.wins} (${winRate}%)</span>
                            ${horse.farm ? `<br><span style="font-size: 11px; color: #8b6946;">Ферма: ${horse.farm}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
        });
        horsesHtml += '</div>';
    } else {
        horsesHtml = '<p style="color: #999;">У этого жокея пока нет лошадей</p>';
    }
    
    jockeyProfileModalContent.innerHTML = `
        <h2>🏇 Профиль жокея</h2>
        <div style="text-align: center;">
            ${displayPhoto ? `<img src="${displayPhoto}" style="width: 120px; height: 120px; border-radius: 50%; object-fit: cover; margin: 10px 0;">` : '<div style="width: 120px; height: 120px; border-radius: 50%; background: #e8dccc; display: flex; align-items: center; justify-content: center; margin: 10px auto; font-size: 3rem;">🏇</div>'}
            <h3>${displayName}</h3>
            ${displayEmail ? `<p style="color: #8b6946;">${displayEmail}</p>` : ''}
        </div>
        <div class="profile-stats">
            <div class="profile-stat-card">
                <div class="profile-stat-value">${jockeyHorses.length}</div>
                <div class="profile-stat-label">Лошадей</div>
            </div>
            <div class="profile-stat-card">
                <div class="profile-stat-value">${jockeyHorses.reduce((sum, h) => sum + h.wins, 0)}</div>
                <div class="profile-stat-label">Всего побед</div>
            </div>
            <div class="profile-stat-card">
                <div class="profile-stat-value">${jockeyHorses.length > 0 ? Math.round(jockeyHorses.reduce((sum, h) => sum + h.wins, 0) / jockeyHorses.length) : 0}</div>
                <div class="profile-stat-label">Ср. побед</div>
            </div>
            <div class="profile-stat-card">
                <div class="profile-stat-value">${jockeyHorses.reduce((sum, h) => sum + h.totalRaces, 0)}</div>
                <div class="profile-stat-label">Всего забегов</div>
            </div>
        </div>
        <div class="horse-detail-item">
            <strong>📝 О себе:</strong><br>
            ${displayBio}
        </div>
        ${horsesHtml}
        <div style="margin-top: 20px; text-align: center;">
            <button id="closeJockeyProfileModal" class="force-win-btn" style="background: #8b6946;">Закрыть</button>
        </div>
    `;
    
    if (horseModal.style.display === 'flex') {
        horseModal.style.display = 'none';
    }
    
    jockeyProfileModal.style.display = 'flex';
    
    setTimeout(() => {
        const closeBtn = document.getElementById('closeJockeyProfileModal');
        if(closeBtn) {
            closeBtn.onclick = () => {
                jockeyProfileModal.style.display = 'none';
            };
        }
    }, 100);
}

function closeJockeyModalAndShowHorse(horseId) {
    const horse = horses.find(h => h.id === horseId);
    if(horse) {
        jockeyProfileModal.style.display = 'none';
        showHorseInfo(horse);
    }
}

window.showJockeyProfile = showJockeyProfile;
window.closeJockeyModalAndShowHorse = closeJockeyModalAndShowHorse;

function renderHorses() {
    horsesGrid.innerHTML = '';
    const canBet = canMakePrediction() && currentUser.role === 'user';
    
    horses.forEach(horse => {
        const card = document.createElement('div'); 
        card.className = 'horse-card';
        if(raceData.preselectedWinnerId === horse.id && !raceData.isRaceFinished && raceData.announcedWinnerId === null) card.classList.add('preselected');
        
        const isRegisteredJockey = horse.jockeyLogin && isJockey(horse.jockeyLogin);
        const jockeyIndicator = isRegisteredJockey ? ' 📋' : '';
        
        card.innerHTML = `
            <div class="horse-info">
                <div class="horse-avatar-img">${horse.photoUrl ? `<img src="${horse.photoUrl}" style="width:65px;height:65px;border-radius:50%;object-fit:cover;">` : '🐴'}</div>
                <div class="details">
                    <h3>${horse.name}${raceData.preselectedWinnerId === horse.id && !raceData.isRaceFinished && raceData.announcedWinnerId === null ? ' 👑' : ''}</h3>
                    <div class="meta">Жокей: ${horse.jockey}${jockeyIndicator} • ${horse.color}</div>
                </div>
            </div>
        `;
        
        const infoBtn = document.createElement('button'); 
        infoBtn.innerText = 'ℹ️'; 
        infoBtn.className = 'info-btn'; 
        infoBtn.onclick = (e) => { e.stopPropagation(); showHorseInfo(horse); };
        
        if(currentUser.role === 'user') {
            const actionDiv = document.createElement('div'); 
            actionDiv.style.display = 'flex'; 
            actionDiv.style.gap = '8px';
            const betBtn = document.createElement('button');
            if(currentPrediction !== null) { 
                betBtn.innerText = currentPrediction === horse.id ? '✅ Прогноз' : '🔒 Прогноз сделан'; 
                betBtn.disabled = true; 
                betBtn.classList.add('disabled'); 
            } else if(!canBet) { 
                betBtn.innerText = 'Недоступно'; 
                betBtn.disabled = true; 
            } else { 
                betBtn.innerText = 'Прогноз'; 
                betBtn.classList.add('bet-btn');
                betBtn.onclick = (e) => { 
                    e.stopPropagation(); 
                    if(canMakePrediction() && currentPrediction === null) { 
                        currentPrediction = horse.id; 
                        savePrediction(currentUser.login, horse.id);
                        renderHorses(); 
                        resultArea.innerHTML = `Прогноз на ${horse.name} принят!`; 
                    } 
                }; 
            }
            actionDiv.appendChild(betBtn); 
            actionDiv.appendChild(infoBtn); 
            card.appendChild(actionDiv);
        } else { 
            const div = document.createElement('div'); 
            div.appendChild(infoBtn); 
            card.appendChild(div); 
        }
        
        card.addEventListener('click', () => showHorseInfo(horse));
        horsesGrid.appendChild(card);
    });
}

function updateAdminSelects() {
    if(!winnerSelect) return;
    
    winnerSelect.innerHTML = '<option value="">-- Выберите лошадь --</option>';
    const currentHorses = loadHorses();
    currentHorses.forEach(h => {
        let opt = document.createElement('option');
        opt.value = `horse_${h.id}`;
        opt.innerText = `${h.name} (${h.jockey}) - форма: ${h.form}`;
        winnerSelect.appendChild(opt);
    });
    
    if(jockeyRequestSelect) {
        const pendingJockeys = loadPendingJockeys();
        const pendingList = pendingJockeys.filter(j => j.status === 'pending');
        jockeyRequestSelect.innerHTML = '<option value="">-- Выберите заявку жокея --</option>';
        pendingList.forEach(j => {
            let opt = document.createElement('option');
            opt.value = j.login;
            opt.innerText = `${j.name} (${j.login}) - ${new Date(j.submittedAt).toLocaleDateString()}`;
            jockeyRequestSelect.appendChild(opt);
        });
        
        jockeyRequestSelect.onchange = () => {
            const login = jockeyRequestSelect.value;
            if(login && adminDetailsPanel) {
                const jockey = pendingList.find(j => j.login === login);
                if(jockey) {
                    adminDetailsPanel.style.display = 'block';
                    adminDetailsContent.innerHTML = `
                        <strong>Имя:</strong> ${jockey.name}<br>
                        <strong>Email:</strong> ${jockey.email}<br>
                        <strong>О себе:</strong> ${jockey.bio || '—'}<br>
                        ${jockey.photo ? `<strong>Фото:</strong><br><img src="${jockey.photo}" style="max-width: 100px; border-radius: 10px; margin-top: 5px;">` : ''}
                        <strong>Дата подачи:</strong> ${new Date(jockey.submittedAt).toLocaleString()}
                    `;
                }
            } else {
                adminDetailsPanel.style.display = 'none';
            }
        };
    }
    
    if(horseProposalSelect) {
        const pendingHorsesList = loadPendingHorses();
        horseProposalSelect.innerHTML = '<option value="">-- Выберите предложение лошади --</option>';
        pendingHorsesList.forEach(ph => {
            let opt = document.createElement('option');
            opt.value = ph.id;
            opt.innerText = `${ph.name} (${ph.jockey}) - ферма: ${ph.farm || '?'} - ожидает одобрения`;
            horseProposalSelect.appendChild(opt);
        });
        
        horseProposalSelect.onchange = () => {
            const id = horseProposalSelect.value;
            if(id && adminDetailsPanel) {
                const proposal = pendingHorsesList.find(ph => ph.id == id);
                if(proposal) {
                    adminDetailsPanel.style.display = 'block';
                    adminDetailsContent.innerHTML = `
                        <strong>Кличка:</strong> ${proposal.name}<br>
                        <strong>Жокей:</strong> ${proposal.jockey}<br>
                        <strong>Ферма:</strong> ${proposal.farm || '—'}<br>
                        <strong>Номер лошади:</strong> ${proposal.horseNumber || '—'}<br>
                        <strong>Пол:</strong> ${proposal.gender}<br>
                        <strong>Порода:</strong> ${proposal.breed}<br>
                        <strong>Масть:</strong> ${proposal.color || '—'}<br>
                        <strong>Статистика:</strong> ${proposal.totalRaces} заг., побед ${proposal.wins}, пораж. ${proposal.losses}<br>
                        <strong>Достижения:</strong> ${proposal.notes || '—'}<br>
                        ${proposal.photoUrl ? `<strong>Фото:</strong><br><img src="${proposal.photoUrl}" style="max-width: 100px; border-radius: 10px; margin-top: 5px;">` : ''}
                        <strong>Дата подачи:</strong> ${new Date(proposal.submittedAt).toLocaleString()}
                    `;
                }
            } else if(!id) {
                adminDetailsPanel.style.display = 'none';
                adminDetailsContent.innerHTML = '';
            }
        };
    }
}

function approveJockey() {
    const login = jockeyRequestSelect.value;
    if(!login) {
        resultArea.innerHTML = '<span>Выберите заявку для подтверждения</span>';
        return;
    }
    
    const pendingJockeys = loadPendingJockeys();
    const index = pendingJockeys.findIndex(j => j.login === login && j.status === 'pending');
    
    if(index !== -1) {
        const jockeyData = {
            isJockey: true,
            name: pendingJockeys[index].name,
            email: pendingJockeys[index].email,
            photo: pendingJockeys[index].photo,
            bio: pendingJockeys[index].bio,
            approvedAt: new Date().toISOString()
        };
        
        saveJockeyData(login, jockeyData);
        pendingJockeys[index].status = 'approved';
        savePendingJockeys(pendingJockeys);
        
        updateAdminSelects();
        resultArea.innerHTML = `<span>✅ Жокей ${pendingJockeys[index].name} подтверждён!</span>`;
        if(adminDetailsPanel) adminDetailsPanel.style.display = 'none';
    }
}

function rejectJockey() {
    const login = jockeyRequestSelect.value;
    if(!login) {
        resultArea.innerHTML = '<span>Выберите заявку для отклонения</span>';
        return;
    }
    
    const pendingJockeys = loadPendingJockeys();
    const index = pendingJockeys.findIndex(j => j.login === login && j.status === 'pending');
    
    if(index !== -1) {
        const rejectedName = pendingJockeys[index].name;
        pendingJockeys.splice(index, 1);
        savePendingJockeys(pendingJockeys);
        
        updateAdminSelects();
        resultArea.innerHTML = `<span>❌ Заявка жокея ${rejectedName} отклонена</span>`;
        if(adminDetailsPanel) adminDetailsPanel.style.display = 'none';
    }
}

function approveHorse() {
    const proposalId = horseProposalSelect.value;
    if(!proposalId) {
        resultArea.innerHTML = '<span>Выберите предложение лошади для одобрения</span>';
        return;
    }
    
    const pendingHorsesList = loadPendingHorses();
    const index = pendingHorsesList.findIndex(ph => ph.id == proposalId);
    
    if(index !== -1) {
        const proposal = pendingHorsesList[index];
        
        const newHorse = {
            id: getNextId(),
            name: proposal.name,
            jockey: proposal.jockey,
            jockeyLogin: proposal.jockeyLogin,
            farm: proposal.farm || '',
            horseNumber: proposal.horseNumber || '',
            form: 75 + Math.random() * 20,
            color: proposal.color || "гнедая",
            gender: proposal.gender,
            breed: proposal.breed,
            photoUrl: proposal.photoUrl || "",
            totalRaces: proposal.totalRaces || 0,
            wins: proposal.wins || 0,
            losses: proposal.losses || 0,
            notes: proposal.notes || ""
        };
        
        let currentHorses = loadHorses();
        currentHorses.push(newHorse);
        saveHorses(currentHorses);
        
        pendingHorsesList.splice(index, 1);
        savePendingHorses(pendingHorsesList);
        
        horses = loadHorses();
        pendingHorses = loadPendingHorses();
        
        renderHorses();
        updateAdminSelects();
        updateStatsUI();
        
        resultArea.innerHTML = `<span>✅ Лошадь "${proposal.name}" (ферма: ${proposal.farm}, номер: ${proposal.horseNumber}) одобрена и добавлена в забег!</span>`;
        
        if(adminDetailsPanel) {
            adminDetailsPanel.style.display = 'none';
            adminDetailsContent.innerHTML = '';
        }
        
        horseProposalSelect.value = '';
    } else {
        resultArea.innerHTML = '<span>❌ Ошибка: предложение не найдено</span>';
    }
}

function rejectHorse() {
    const proposalId = horseProposalSelect.value;
    if(!proposalId) {
        resultArea.innerHTML = '<span>Выберите предложение лошади для отклонения</span>';
        return;
    }
    
    const pendingHorsesList = loadPendingHorses();
    const index = pendingHorsesList.findIndex(ph => ph.id == proposalId);
    
    if(index !== -1) {
        const rejectedName = pendingHorsesList[index].name;
        pendingHorsesList.splice(index, 1);
        savePendingHorses(pendingHorsesList);
        
        pendingHorses = loadPendingHorses();
        
        updateAdminSelects();
        
        resultArea.innerHTML = `<span>❌ Предложение лошади "${rejectedName}" отклонено</span>`;
        
        if(adminDetailsPanel) {
            adminDetailsPanel.style.display = 'none';
            adminDetailsContent.innerHTML = '';
        }
        
        horseProposalSelect.value = '';
    } else {
        resultArea.innerHTML = '<span>❌ Ошибка: предложение не найдено</span>';
    }
}

function showProfile() {
    const isJockeyMember = isJockey(currentUser.login);
    const pendingJockeys = loadPendingJockeys();
    const hasPendingRequest = pendingJockeys.some(j => j.login === currentUser.login && j.status === 'pending');
    
    profileModalContent.innerHTML = `
        <h2>Профиль пользователя</h2>
        <div class="profile-stats">
            <div class="profile-stat-card">
                <div class="profile-stat-value">${userStats.totalPredictions}</div>
                <div class="profile-stat-label">Всего прогнозов</div>
            </div>
            <div class="profile-stat-card">
                <div class="profile-stat-value">${userStats.correctPredictions}</div>
                <div class="profile-stat-label">Точных прогнозов</div>
            </div>
            <div class="profile-stat-card">
                <div class="profile-stat-value">${userStats.totalPredictions === 0 ? '0' : Math.round((userStats.correctPredictions / userStats.totalPredictions) * 100)}%</div>
                <div class="profile-stat-label">Точность</div>
            </div>
            <div class="profile-stat-card">
                <div class="profile-stat-value">${isJockeyMember ? 'Да' : (hasPendingRequest ? 'Ожидает' : 'Нет')}</div>
                <div class="profile-stat-label">Статус жокея</div>
            </div>
        </div>
        ${!isJockeyMember && !hasPendingRequest ? `
            <button id="joinJockeyFromProfile" class="join-jockey-profile-btn">Записаться в жокеи</button>
            <p style="font-size: 12px; color: #666; margin-top: 15px; text-align: center;">
                Став жокеем, вы сможете предлагать новых лошадей для участия в забегах.
            </p>
        ` : hasPendingRequest ? `
            <div style="background: #d68b3c20; padding: 15px; border-radius: 20px; margin-top: 15px;">
                <p style="color: #4a3724;">⏳ Ваша заявка на регистрацию жокея ожидает подтверждения администратора</p>
            </div>
        ` : `
            <div style="background: #4f7a5a20; padding: 15px; border-radius: 20px; margin-top: 15px;">
                <p style="color: #4a3724;">✅ Вы уже зарегистрированы как жокей!</p>
            </div>
            <button id="goToJockeyPage" class="join-jockey-profile-btn" style="background: #d68b3c;">Перейти в панель жокея</button>
        `}
        <div style="margin-top: 20px; text-align: center;">
            <button id="closeProfileModal" class="force-win-btn" style="background: #8b6946;">Закрыть</button>
        </div>
    `;
    
    profileModal.style.display = 'flex';
    
    setTimeout(() => {
        const joinBtn = document.getElementById('joinJockeyFromProfile');
        if(joinBtn) {
            joinBtn.onclick = () => {
                profileModal.style.display = 'none';
                window.location.href = 'jockey-register.html';
            };
        }
        
        const goToJockeyBtn = document.getElementById('goToJockeyPage');
        if(goToJockeyBtn) {
            goToJockeyBtn.onclick = () => {
                profileModal.style.display = 'none';
                window.location.href = 'jockey.html';
            };
        }
        
        const closeBtn = document.getElementById('closeProfileModal');
        if(closeBtn) {
            closeBtn.onclick = () => {
                profileModal.style.display = 'none';
            };
        }
    }, 100);
}

usernameSpan.innerText = currentUser.login;
roleSpan.innerText = currentUser.role === 'admin' ? 'Администратор' : 'Пользователь';
updateStatsUI();
updateRaceDisplay();
startTimer();
renderHorses();

if(currentUser.role === 'admin') {
    adminPanelDiv.style.display = 'block';
    userAnnouncePanelDiv.style.display = 'none';
    profileBtn.style.display = 'none';
    updateAdminSelects();
} else {
    adminPanelDiv.style.display = 'none';
    userAnnouncePanelDiv.style.display = 'block';
    profileBtn.style.display = 'block';
}

logoutBtn.onclick = logout;
profileBtn.onclick = showProfile;
setDeadlineBtn?.addEventListener('click', setRaceDeadline);
preselectWinnerBtn?.addEventListener('click', preselectWinner);
clearPreselectBtn?.addEventListener('click', clearPreselect);
adminAnnounceBtn?.addEventListener('click', adminScheduleAnnounce);
userAnnounceBtn?.addEventListener('click', userFinalizeRace);
deleteSelectedBtn?.addEventListener('click', deleteSelected);
approveJockeyBtn?.addEventListener('click', approveJockey);
rejectJockeyBtn?.addEventListener('click', rejectJockey);
approveHorseBtn?.addEventListener('click', approveHorse);
rejectHorseBtn?.addEventListener('click', rejectHorse);

document.querySelectorAll('.modal-close').forEach(close => {
    close.onclick = () => {
        horseModal.style.display = 'none';
        profileModal.style.display = 'none';
        jockeyProfileModal.style.display = 'none';
    };
});

window.onclick = (e) => { 
    if(e.target === horseModal) horseModal.style.display = 'none';
    if(e.target === profileModal) profileModal.style.display = 'none';
    if(e.target === jockeyProfileModal) jockeyProfileModal.style.display = 'none';
};