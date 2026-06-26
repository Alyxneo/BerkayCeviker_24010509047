/**
 * NoteBazaar — Login / Register Page Logic
 * Handles: tab switching, .edu email validation, password strength,
 * form submission simulation, and visual feedback
 */

(function () {
    'use strict';

    // ===================== DOM REFERENCES =====================
    const DOM = {
        tabLogin: document.getElementById('tabLogin'),
        tabRegister: document.getElementById('tabRegister'),
        tabIndicator: document.getElementById('tabIndicator'),
        panelLogin: document.getElementById('panelLogin'),
        panelRegister: document.getElementById('panelRegister'),

        // Login form
        loginForm: document.getElementById('loginForm'),
        loginEmail: document.getElementById('loginEmail'),
        loginPassword: document.getElementById('loginPassword'),
        loginPasswordToggle: document.getElementById('loginPasswordToggle'),
        loginSubmit: document.getElementById('loginSubmit'),
        loginEmailError: document.getElementById('loginEmailError'),
        loginPasswordError: document.getElementById('loginPasswordError'),

        // Register form
        registerForm: document.getElementById('registerForm'),
        regName: document.getElementById('regName'),
        regEmail: document.getElementById('regEmail'),
        regEmailStatus: document.getElementById('regEmailStatus'),
        regUniversity: document.getElementById('regUniversity'),
        regPassword: document.getElementById('regPassword'),
        regPasswordToggle: document.getElementById('regPasswordToggle'),
        regPasswordConfirm: document.getElementById('regPasswordConfirm'),
        agreeTerms: document.getElementById('agreeTerms'),
        registerSubmit: document.getElementById('registerSubmit'),

        // Register errors
        regNameError: document.getElementById('regNameError'),
        regEmailError: document.getElementById('regEmailError'),
        regPasswordError: document.getElementById('regPasswordError'),
        regPasswordConfirmError: document.getElementById('regPasswordConfirmError'),

        // Password strength
        passwordStrength: document.getElementById('passwordStrength'),
        strengthFill: document.getElementById('strengthFill'),
        strengthText: document.getElementById('strengthText'),
    };

    // ===================== TAB SWITCHING =====================
    function switchTab(tab) {
        if (tab === 'login') {
            DOM.tabLogin.classList.add('auth__tab--active');
            DOM.tabLogin.setAttribute('aria-selected', 'true');
            DOM.tabRegister.classList.remove('auth__tab--active');
            DOM.tabRegister.setAttribute('aria-selected', 'false');
            DOM.tabIndicator.classList.remove('auth__tab-indicator--right');

            DOM.panelLogin.hidden = false;
            DOM.panelLogin.classList.remove('auth__panel--hidden');
            DOM.panelRegister.hidden = true;
            DOM.panelRegister.classList.add('auth__panel--hidden');
        } else {
            DOM.tabRegister.classList.add('auth__tab--active');
            DOM.tabRegister.setAttribute('aria-selected', 'true');
            DOM.tabLogin.classList.remove('auth__tab--active');
            DOM.tabLogin.setAttribute('aria-selected', 'false');
            DOM.tabIndicator.classList.add('auth__tab-indicator--right');

            DOM.panelRegister.hidden = false;
            DOM.panelRegister.classList.remove('auth__panel--hidden');
            DOM.panelLogin.hidden = true;
            DOM.panelLogin.classList.add('auth__panel--hidden');
        }

        // Re-animate panel
        const activePanel = tab === 'login' ? DOM.panelLogin : DOM.panelRegister;
        activePanel.style.animation = 'none';
        activePanel.offsetHeight; // force reflow
        activePanel.style.animation = '';
    }

    DOM.tabLogin.addEventListener('click', () => switchTab('login'));
    DOM.tabRegister.addEventListener('click', () => switchTab('register'));

    // ===================== EMAIL VALIDATION (.edu) =====================
    /**
     * Validates that email contains .edu extension
     * Accepts: .edu, .edu.tr, .edu.xx patterns
     */
    function isEduEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) return false;

        const domain = email.split('@')[1].toLowerCase();
        // Match domains containing .edu (e.g., .edu, .edu.tr, .edu.au, etc.)
        return /\.edu(\.[a-z]{2,})?$/i.test(domain);
    }

    function validateEmail(email) {
        if (!email) return { valid: false, message: '' };

        const basicRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!basicRegex.test(email)) {
            return { valid: false, message: 'Geçerli bir e-posta adresi girin' };
        }

        if (!isEduEmail(email)) {
            return { valid: false, message: 'Sadece üniversite (.edu) e-posta adresleri kabul edilir' };
        }

        return { valid: true, message: '' };
    }

    // Real-time email validation for register
    DOM.regEmail.addEventListener('input', () => {
        const val = DOM.regEmail.value.trim();
        if (!val) {
            DOM.regEmailStatus.className = 'auth-field__status';
            DOM.regEmailStatus.innerHTML = '';
            DOM.regEmailError.textContent = '';
            DOM.regEmail.classList.remove('auth-field__input--error', 'auth-field__input--success');
            return;
        }

        const result = validateEmail(val);
        if (result.valid) {
            DOM.regEmailStatus.className = 'auth-field__status auth-field__status--valid';
            DOM.regEmailStatus.innerHTML = '<span class="material-icons-round" style="font-size:18px;">check_circle</span>';
            DOM.regEmailError.textContent = '';
            DOM.regEmail.classList.remove('auth-field__input--error');
            DOM.regEmail.classList.add('auth-field__input--success');
        } else if (result.message) {
            DOM.regEmailStatus.className = 'auth-field__status auth-field__status--invalid';
            DOM.regEmailStatus.innerHTML = '<span class="material-icons-round" style="font-size:18px;">cancel</span>';
            DOM.regEmailError.textContent = result.message;
            DOM.regEmail.classList.add('auth-field__input--error');
            DOM.regEmail.classList.remove('auth-field__input--success');
        }
    });

    // ===================== PASSWORD STRENGTH =====================
    function evaluatePassword(password) {
        let score = 0;
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[A-Z]/.test(password)) score++;
        if (/[0-9]/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        if (score <= 1) return { level: 'weak', label: 'Zayıf' };
        if (score === 2) return { level: 'fair', label: 'Orta' };
        if (score === 3) return { level: 'good', label: 'İyi' };
        return { level: 'strong', label: 'Güçlü' };
    }

    DOM.regPassword.addEventListener('input', () => {
        const val = DOM.regPassword.value;

        if (!val) {
            DOM.passwordStrength.classList.remove('password-strength--visible');
            return;
        }

        DOM.passwordStrength.classList.add('password-strength--visible');
        const result = evaluatePassword(val);

        // Reset classes
        DOM.strengthFill.className = 'password-strength__fill';
        DOM.strengthText.className = 'password-strength__text';

        DOM.strengthFill.classList.add(`password-strength__fill--${result.level}`);
        DOM.strengthText.classList.add(`password-strength__text--${result.level}`);
        DOM.strengthText.textContent = result.label;
    });

    // ===================== PASSWORD TOGGLE =====================
    function setupPasswordToggle(input, toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            const isPassword = input.type === 'password';
            input.type = isPassword ? 'text' : 'password';
            toggleBtn.querySelector('.material-icons-round').textContent =
                isPassword ? 'visibility' : 'visibility_off';
            toggleBtn.setAttribute('aria-label', isPassword ? 'Şifreyi gizle' : 'Şifreyi göster');
        });
    }

    setupPasswordToggle(DOM.loginPassword, DOM.loginPasswordToggle);
    setupPasswordToggle(DOM.regPassword, DOM.regPasswordToggle);

    // ===================== FORM SUBMISSION — LOGIN =====================
    DOM.loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        clearErrors('login');

        const email = DOM.loginEmail.value.trim();
        const password = DOM.loginPassword.value;
        let hasError = false;

        // Validate email
        const emailResult = validateEmail(email);
        if (!email) {
            showError(DOM.loginEmail, DOM.loginEmailError, 'E-posta adresi gerekli');
            hasError = true;
        } else if (!emailResult.valid) {
            showError(DOM.loginEmail, DOM.loginEmailError, emailResult.message);
            hasError = true;
        }

        // Validate password
        if (!password) {
            showError(DOM.loginPassword, DOM.loginPasswordError, 'Şifre gerekli');
            hasError = true;
        } else if (password.length < 8) {
            showError(DOM.loginPassword, DOM.loginPasswordError, 'Şifre en az 8 karakter olmalı');
            hasError = true;
        }

        if (hasError) return;

        // Simulate login
        DOM.loginSubmit.disabled = true;
        DOM.loginSubmit.textContent = 'Giriş yapılıyor...';

        setTimeout(() => {
            // Save auth state
            localStorage.setItem('notebazaar_auth', JSON.stringify({
                loggedIn: true,
                email: email,
                name: email.split('@')[0]
            }));
            showToast('Giriş başarılı! Yönlendiriliyorsunuz...');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1200);
        }, 1000);
    });

    // ===================== FORM SUBMISSION — REGISTER =====================
    DOM.registerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        clearErrors('register');

        const name = DOM.regName.value.trim();
        const email = DOM.regEmail.value.trim();
        const password = DOM.regPassword.value;
        const passwordConfirm = DOM.regPasswordConfirm.value;
        const agreed = DOM.agreeTerms.checked;
        let hasError = false;

        // Name
        if (!name) {
            showError(DOM.regName, DOM.regNameError, 'Ad soyad gerekli');
            hasError = true;
        } else if (name.length < 3) {
            showError(DOM.regName, DOM.regNameError, 'Ad soyad en az 3 karakter olmalı');
            hasError = true;
        }

        // Email
        const emailResult = validateEmail(email);
        if (!email) {
            showError(DOM.regEmail, DOM.regEmailError, 'E-posta adresi gerekli');
            hasError = true;
        } else if (!emailResult.valid) {
            showError(DOM.regEmail, DOM.regEmailError, emailResult.message);
            hasError = true;
        }

        // Password
        if (!password) {
            showError(DOM.regPassword, DOM.regPasswordError, 'Şifre gerekli');
            hasError = true;
        } else if (password.length < 8) {
            showError(DOM.regPassword, DOM.regPasswordError, 'Şifre en az 8 karakter olmalı');
            hasError = true;
        }

        // Confirm password
        if (!passwordConfirm) {
            showError(DOM.regPasswordConfirm, DOM.regPasswordConfirmError, 'Şifre tekrarı gerekli');
            hasError = true;
        } else if (password !== passwordConfirm) {
            showError(DOM.regPasswordConfirm, DOM.regPasswordConfirmError, 'Şifreler eşleşmiyor');
            hasError = true;
        }

        // Terms
        if (!agreed) {
            // Shake the checkbox
            DOM.agreeTerms.closest('.auth-checkbox').style.animation = 'shake 0.5s';
            setTimeout(() => {
                DOM.agreeTerms.closest('.auth-checkbox').style.animation = '';
            }, 500);
            hasError = true;
        }

        if (hasError) return;

        // Simulate registration
        DOM.registerSubmit.disabled = true;
        DOM.registerSubmit.textContent = 'Kayıt yapılıyor...';

        setTimeout(() => {
            DOM.registerSubmit.disabled = false;
            DOM.registerSubmit.textContent = 'Kayıt Ol';
            showToast('Kayıt başarılı! Doğrulama e-postası gönderildi.');

            setTimeout(() => {
                switchTab('login');
            }, 1500);
        }, 1200);
    });

    // ===================== HELPER FUNCTIONS =====================
    function showError(input, errorEl, message) {
        input.classList.add('auth-field__input--error');
        errorEl.textContent = message;

        // Shake animation
        input.style.animation = 'shake 0.4s';
        setTimeout(() => { input.style.animation = ''; }, 400);
    }

    function clearErrors(form) {
        const prefix = form === 'login' ? 'login' : 'reg';
        const inputs = form === 'login'
            ? [DOM.loginEmail, DOM.loginPassword]
            : [DOM.regName, DOM.regEmail, DOM.regPassword, DOM.regPasswordConfirm];

        inputs.forEach(input => {
            input.classList.remove('auth-field__input--error', 'auth-field__input--success');
        });

        document.querySelectorAll(`#${form}Form .auth-field__error`).forEach(el => {
            el.textContent = '';
        });
    }



    function showToast(message) {
        // Remove existing toast
        document.querySelectorAll('.auth-toast').forEach(t => t.remove());

        const toast = document.createElement('div');
        toast.className = 'auth-toast';
        toast.setAttribute('role', 'status');
        toast.setAttribute('aria-live', 'polite');
        toast.innerHTML = `
            <span class="material-icons-round" aria-hidden="true">check_circle</span>
            <span class="auth-toast__text">${message}</span>
        `;
        document.body.appendChild(toast);

        setTimeout(() => toast.remove(), 3000);
    }

    // ===================== SHAKE KEYFRAME (injected for auth) =====================
    const style = document.createElement('style');
    style.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-6px); }
            40% { transform: translateX(6px); }
            60% { transform: translateX(-4px); }
            80% { transform: translateX(4px); }
        }
    `;
    document.head.appendChild(style);

    // ===================== THEME PERSISTENCE =====================
    // Apply saved theme from main app (shares localStorage key)
    const savedTheme = localStorage.getItem('notebazaar_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);

})();
