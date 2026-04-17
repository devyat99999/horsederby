let currentUser = checkAuth();
if (!currentUser || currentUser.role !== 'user') {
    window.location.href = 'index.html';
}

if(!isJockey(currentUser.login)) {
    const pendingJockeys = loadPendingJockeys();
    const pendingRequest = pendingJockeys.find(j => j.login === currentUser.login && j.status === 'pending');
    
    if(pendingRequest) {
        alert('Ваша заявка на регистрацию жокея ожидает подтверждения администратора');
    } else {
        alert('Сначала зарегистрируйтесь как жокей через профиль!');
    }
    window.location.href = 'main.html';
}

let pendingHorses = loadPendingHorses();
let myProposals = pendingHorses.filter(p => p.jockeyLogin === currentUser.login);
let allHorses = loadHorses();
let jockeyData = loadJockeyData(currentUser.login);

const jockeyNameSpan = document.getElementById('jockeyNameSpan');
const logoutBtn = document.getElementById('logoutBtn');
const backBtn = document.getElementById('backBtn');
const submitHorseBtn = document.getElementById('submitHorseBtn');
const proposalsContainer = document.getElementById('proposalsContainer');
const resultArea = document.getElementById('resultArea');
const totalHorsesSpan = document.getElementById('totalHorses');
const myProposalsSpan = document.getElementById('myProposals');
const jockeyNameInput = document.getElementById('jockeyName');

if(jockeyNameInput) {
    jockeyNameInput.value = jockeyData?.name || currentUser.login;
}
jockeyNameSpan.innerText = jockeyData?.name || currentUser.login;

function updateStats() {
    totalHorsesSpan.innerText = allHorses.length;
    myProposalsSpan.innerText = myProposals.length;
}

function renderMyProposals() {
    if (myProposals.length === 0) {
        proposalsContainer.innerHTML = 'Нет активных предложений';
        return;
    }
    
    proposalsContainer.innerHTML = '';
    myProposals.forEach(proposal => {
        const div = document.createElement('div');
        div.className = 'pending-item';
        div.innerHTML = `
            <span><strong>${proposal.name}</strong> (${proposal.farm || 'ферма не указана'}) - Ожидает одобрения администратора</span>
            <button class="cancel-proposal-btn" data-id="${proposal.id}">Отменить</button>
        `;
        proposalsContainer.appendChild(div);
    });
    
    document.querySelectorAll('.cancel-proposal-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(btn.dataset.id);
            cancelProposal(id);
        });
    });
}

function cancelProposal(id) {
    const index = myProposals.findIndex(p => p.id === id);
    if (index !== -1) {
        myProposals.splice(index, 1);
        const allPending = loadPendingHorses();
        const updatedPending = allPending.filter(p => p.id !== id);
        savePendingHorses(updatedPending);
        
        pendingHorses = updatedPending;
        myProposals = pendingHorses.filter(p => p.jockeyLogin === currentUser.login);
        renderMyProposals();
        updateStats();
        resultArea.innerHTML = `✅ Предложение отменено`;
    }
}

function submitHorseProposal() {
    const name = document.getElementById('horseName').value.trim();
    const jockey = document.getElementById('jockeyName').value.trim();
    const farm = document.getElementById('horseFarm').value.trim();
    const horseNumber = document.getElementById('horseNumber').value.trim();
    
    if (!name || !jockey) {
        resultArea.innerHTML = `<span>❌ Заполните кличку лошади и имя жокея</span>`;
        return;
    }
    
    if (!farm) {
        resultArea.innerHTML = `<span>❌ Укажите ферму / конный завод</span>`;
        return;
    }
    
    if (!horseNumber) {
        resultArea.innerHTML = `<span>❌ Укажите номер лошади (тавро)</span>`;
        return;
    }
    
    const proposal = {
        id: Date.now(),
        name: name,
        jockey: jockey,
        jockeyLogin: currentUser.login,
        farm: farm,
        horseNumber: horseNumber,
        color: document.getElementById('horseColor').value,
        gender: document.getElementById('horseGender').value,
        breed: document.getElementById('horseBreed').value,
        photoUrl: document.getElementById('horsePhotoUrl').value,
        totalRaces: parseInt(document.getElementById('horseRaces').value) || 0,
        wins: parseInt(document.getElementById('horseWins').value) || 0,
        losses: parseInt(document.getElementById('horseLosses').value) || 0,
        notes: document.getElementById('horseNotes').value,
        status: 'pending',
        submittedAt: new Date().toISOString()
    };
    
    const allPending = loadPendingHorses();
    allPending.push(proposal);
    savePendingHorses(allPending);
    
    pendingHorses = allPending;
    myProposals = pendingHorses.filter(p => p.jockeyLogin === currentUser.login);
    
    document.getElementById('horseName').value = '';
    document.getElementById('horseFarm').value = '';
    document.getElementById('horseNumber').value = '';
    document.getElementById('horseColor').value = '';
    document.getElementById('horsePhotoUrl').value = '';
    document.getElementById('horseRaces').value = '0';
    document.getElementById('horseWins').value = '0';
    document.getElementById('horseLosses').value = '0';
    document.getElementById('horseNotes').value = '';
    
    renderMyProposals();
    updateStats();
    resultArea.innerHTML = `✅ Предложение "${name}" (ферма: ${farm}, номер: ${horseNumber}) отправлено администратору на рассмотрение!`;
}

updateStats();
renderMyProposals();

logoutBtn.onclick = logout;
backBtn.onclick = () => {
    window.location.href = 'main.html';
};
submitHorseBtn.onclick = submitHorseProposal;

const inputs = document.querySelectorAll('input, select, textarea');
inputs.forEach(input => {
    input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && input.type !== 'textarea') {
            e.preventDefault();
            submitHorseProposal();
        }
    });
});