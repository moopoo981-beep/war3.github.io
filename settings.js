document.addEventListener('DOMContentLoaded', () => {
    console.log("settings.js: DOMContentLoaded fired.");
    const settingsModal = document.getElementById('settings-modal');
    const settingsBtn = document.getElementById('settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings-btn');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const logoutBtn = document.getElementById('logout-btn');

    const currentNicknameSpan = document.getElementById('current-nickname');
    const editNicknameInput = document.getElementById('edit-nickname-input');
    const saveNicknameBtn = document.getElementById('save-nickname-btn');
    const toggleMusicBtn = document.getElementById('toggle-music-btn');
    const musicStatusSpan = document.getElementById('music-status');

    console.log("settings.js: settingsModal found?", settingsModal);
    console.log("settings.js: settingsBtn found?", settingsBtn);

    // Default settings
    let nickname = localStorage.getItem('nickname') || 'ผู้เล่น';
    let musicEnabled = localStorage.getItem('musicEnabled') === 'true'; // Default to false if not set

    // --- Functions to update UI based on settings ---
    function updateSettingsUI() {
        if (currentNicknameSpan) currentNicknameSpan.textContent = nickname;
        if (editNicknameInput) editNicknameInput.value = nickname;
        if (musicStatusSpan) musicStatusSpan.textContent = musicEnabled ? 'เปิด' : 'ปิด';
    }

    // --- Event Listeners ---
    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            console.log("settings.js: Settings button clicked!");
            if (settingsModal) {
                settingsModal.classList.remove('hidden');
                updateSettingsUI(); // Update UI when opening modal
            } else {
                console.error("settings.js: settingsModal is null on click.");
            }
        });
    } else {
        console.error("settings.js: settingsBtn not found.");
    }

    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', () => {
            console.log("settings.js: Close button clicked!");
            if (settingsModal) {
                settingsModal.classList.add('hidden');
            } else {
                console.error("settings.js: settingsModal is null on close click.");
            }
        });
    }

    if (saveNicknameBtn) {
        saveNicknameBtn.addEventListener('click', () => {
            console.log("settings.js: Save Nickname button clicked!");
            if (editNicknameInput && editNicknameInput.value.trim() !== '') {
                nickname = editNicknameInput.value.trim();
                localStorage.setItem('nickname', nickname);
                updateSettingsUI();
                alert('บันทึกชื่อเล่นแล้ว!');
            } else {
                alert('โปรดป้อนชื่อเล่นที่ถูกต้อง');
            }
        });
    }

    if (toggleMusicBtn) {
        toggleMusicBtn.addEventListener('click', () => {
            console.log("settings.js: Toggle Music button clicked!");
            musicEnabled = !musicEnabled;
            localStorage.setItem('musicEnabled', musicEnabled);
            updateSettingsUI();
            alert(`เสียงดนตรี: ${musicEnabled ? 'เปิด' : 'ปิด'}`);
            // TODO: Implement actual music playback logic here
        });
    }

    if (saveSettingsBtn) {
        saveSettingsBtn.addEventListener('click', () => {
            console.log("settings.js: Save Settings button clicked!");
            alert('การตั้งค่าทั้งหมดถูกบันทึกแล้ว!');
            if (settingsModal) {
                settingsModal.classList.add('hidden');
            } else {
                console.error("settings.js: settingsModal is null on save click.");
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            console.log("settings.js: Logout button clicked!");
            localStorage.removeItem('nickname'); // Clear local nickname on logout
            localStorage.removeItem('musicEnabled'); // Clear music setting on logout
            alert('ออกจากระบบแล้ว!');
            // Redirect to main menu or login page
            if (window.location.pathname.includes('game.html')) {
                window.location.href = 'main_menu.html';
            } else {
                window.location.reload(); // Reload main menu
            }
        });
    }

    updateSettingsUI(); // Initial UI update on load
    console.log("settings.js: Initial UI update called.");
});
