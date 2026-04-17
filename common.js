// Общие функции и данные для всех страниц

function checkAuth() {
    const currentUser = localStorage.getItem('currentUser');
    if (!currentUser) {
        window.location.href = 'index.html';
        return null;
    }
    return JSON.parse(currentUser);
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

function loadUsers() {
    return JSON.parse(localStorage.getItem('derby_users')) || [];
}

function saveUsers(users) {
    localStorage.setItem('derby_users', JSON.stringify(users));
}

function loadHorses() {
    const horses = localStorage.getItem('derby_horses');
    if (horses) {
        return JSON.parse(horses);
    }
    const defaultHorses = [
        { id: 0, name: "Грозовой Вихрь", jockey: "А. Кузнецов", jockeyLogin: "kuznetsov", farm: "Конный завод №1", horseNumber: "GV-001", form: 92, color: "гнедая", gender: "Жеребец", breed: "Чистокровная", photoUrl: "", totalRaces: 24, wins: 12, losses: 12, notes: "Чемпион прошлого сезона" },
        { id: 1, name: "Золотая Стрела", jockey: "Д. Орлов", jockeyLogin: "orlov", farm: "Элит Студ", horseNumber: "ZS-002", form: 88, color: "рыжая", gender: "Кобыла", breed: "Арабская", photoUrl: "", totalRaces: 18, wins: 8, losses: 10, notes: "Любит короткие дистанции" },
        { id: 2, name: "Полночный Призрак", jockey: "И. Соколов", jockeyLogin: "sokolov", farm: "Ночная ферма", horseNumber: "PP-003", form: 79, color: "ворона", gender: "Жеребец", breed: "Ахалтекинская", photoUrl: "", totalRaces: 31, wins: 10, losses: 21, notes: "Ночной бегун" },
        { id: 3, name: "Королевский Марш", jockey: "Е. Белова", jockeyLogin: "belova", farm: "Королевские скачки", horseNumber: "KM-004", form: 94, color: "караковая", gender: "Жеребец", breed: "Ганноверская", photoUrl: "", totalRaces: 27, wins: 15, losses: 12, notes: "Лидер по скорости" }
    ];
    localStorage.setItem('derby_horses', JSON.stringify(defaultHorses));
    
    // Создаем профили жокеев для существующих лошадей
    const jockeysData = {
        "kuznetsov": {
            isJockey: true,
            name: "Александр Кузнецов",
            email: "kuznetsov@derby.ru",
            photo: "",
            bio: "Заслуженный жокей России. Победитель множества международных турниров. Стаж работы - 15 лет. Специализация - классические дистанции. Любимая лошадь - Грозовой Вихрь.",
            approvedAt: new Date().toISOString()
        },
        "orlov": {
            isJockey: true,
            name: "Дмитрий Орлов",
            email: "orlov@derby.ru",
            photo: "",
            bio: "Мастер спорта международного класса. Чемпион Европы 2022 года. Предпочитает работать с арабскими скакунами. Обладатель Кубка России 2023.",
            approvedAt: new Date().toISOString()
        },
        "sokolov": {
            isJockey: true,
            name: "Иван Соколов",
            email: "sokolov@derby.ru",
            photo: "",
            bio: "Опытный жокей с 10-летним стажем. Специализируется на ночных забегах. Победитель турнира 'Ночной приз' 3 года подряд. Рекордсмен по количеству побед в ночное время.",
            approvedAt: new Date().toISOString()
        },
        "belova": {
            isJockey: true,
            name: "Елена Белова",
            email: "belova@derby.ru",
            photo: "",
            bio: "Первая женщина-жокей, выигравшая 'Королевские скачки'. Обладательница титула 'Лучший жокей года' 2023. Отличается уникальной техникой управления. Воспитанница легендарного тренера Сергея Петрова.",
            approvedAt: new Date().toISOString()
        }
    };
    
    // Сохраняем профили жокеев
    for (const [login, data] of Object.entries(jockeysData)) {
        saveJockeyData(login, data);
    }
    
    return defaultHorses;
}

function saveHorses(horses) {
    localStorage.setItem('derby_horses', JSON.stringify(horses));
}

function loadPendingHorses() {
    const pending = localStorage.getItem('derby_pending_horses');
    return pending ? JSON.parse(pending) : [];
}

function savePendingHorses(pending) {
    localStorage.setItem('derby_pending_horses', JSON.stringify(pending));
}

function loadPendingJockeys() {
    const pending = localStorage.getItem('derby_pending_jockeys');
    return pending ? JSON.parse(pending) : [];
}

function savePendingJockeys(pending) {
    localStorage.setItem('derby_pending_jockeys', JSON.stringify(pending));
}

function loadUserStats(login) {
    const stats = localStorage.getItem(`stats_${login}`);
    return stats ? JSON.parse(stats) : { totalPredictions: 0, correctPredictions: 0 };
}

function saveUserStats(login, stats) {
    localStorage.setItem(`stats_${login}`, JSON.stringify(stats));
}

function loadRaceData() {
    const raceData = localStorage.getItem('derby_race');
    if (raceData) {
        return JSON.parse(raceData);
    }
    return {
        raceDeadline: null,
        isRaceFinished: false,
        preselectedWinnerId: null,
        announcedWinnerId: null,
        pendingAnnounce: false
    };
}

function saveRaceData(raceData) {
    localStorage.setItem('derby_race', JSON.stringify(raceData));
}

function loadPredictions() {
    const predictions = localStorage.getItem('derby_predictions');
    return predictions ? JSON.parse(predictions) : {};
}

function savePrediction(login, horseId) {
    const predictions = loadPredictions();
    predictions[login] = horseId;
    localStorage.setItem('derby_predictions', JSON.stringify(predictions));
}

function getUserPrediction(login) {
    const predictions = loadPredictions();
    return predictions[login] || null;
}

function loadJockeyData(login) {
    const jockeys = localStorage.getItem('derby_jockeys');
    const allJockeys = jockeys ? JSON.parse(jockeys) : {};
    return allJockeys[login] || null;
}

function saveJockeyData(login, jockeyData) {
    const jockeys = localStorage.getItem('derby_jockeys');
    const allJockeys = jockeys ? JSON.parse(jockeys) : {};
    allJockeys[login] = jockeyData;
    localStorage.setItem('derby_jockeys', JSON.stringify(allJockeys));
}

function isJockey(login) {
    const jockeyData = loadJockeyData(login);
    return jockeyData && jockeyData.isJockey === true;
}

function getNextId() {
    const horses = loadHorses();
    if (horses.length === 0) return 0;
    const maxId = Math.max(...horses.map(h => h.id));
    return maxId + 1;
}

function getAllJockeys() {
    const jockeys = localStorage.getItem('derby_jockeys');
    const allJockeys = jockeys ? JSON.parse(jockeys) : {};
    return Object.entries(allJockeys)
        .filter(([login, data]) => data.isJockey === true)
        .map(([login, data]) => ({ login, ...data }));
}

function getJockeyHorses(jockeyLogin) {
    const horses = loadHorses();
    return horses.filter(horse => horse.jockeyLogin === jockeyLogin);
}