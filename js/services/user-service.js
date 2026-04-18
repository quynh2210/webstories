// js/services/user-service.js
import { db } from '../config/firebase.js';
import { doc, getDoc, updateDoc, increment } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';

export const USER_SERVICE = {
    // Add EXP and check for level up
    async addExp(uid, amount) {
        const userRef = doc(db, "users", uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) return;

        const data = userSnap.data();
        const oldExp = data.exp || 0;
        const newExp = oldExp + amount;
        
        const oldLevel = this.calculateLevel(oldExp);
        const newLevel = this.calculateLevel(newExp);

        const leveledUp = newLevel > oldLevel;

        await updateDoc(userRef, {
            exp: increment(amount),
            level: newLevel
        });

        const showEXPToasts = localStorage.getItem('pref-show-exp-toast') !== 'false';

        if (window.showToast && showEXPToasts) {
            if (leveledUp) {
                window.showToast(`✨ LEVEL UP! You are now Level ${newLevel}`, "success");
            } else {
                window.showToast(`+${amount} EXP Earned!`, "info");
            }
        }
        
        return { newExp, newLevel, leveledUp };
    },

    calculateLevel(exp) {
        // Threshold(L) = 25L^2 + 25L - 50
        // Solve for L: 25L^2 + 25L - (50 + exp) = 0
        // L = [-25 + sqrt(25^2 - 4*25*(-50-exp))] / (2*25)
        // L = [-25 + sqrt(625 + 100(50+exp))] / 50
        const l = (-25 + Math.sqrt(625 + 100 * (50 + exp))) / 50;
        return Math.floor(l) || 1;
    },

    getExpForLevel(level) {
        return 25 * (level * level) + 25 * level - 50;
    },

    async purchaseTheme(uid, themeId, cost) {
        const userRef = doc(db, "users", uid);
        const userSnap = await getDoc(userRef);
        const data = userSnap.data();
        
        if ((data.exp || 0) < cost) {
            throw new Error("Not enough EXP!");
        }

        const purchased = data.purchasedThemes || ['theme-dark'];
        if (purchased.includes(themeId)) return;

        purchased.push(themeId);
        await updateDoc(userRef, {
            exp: increment(-cost),
            purchasedThemes: purchased
        });
    },

    applyTheme(themeId) {
        // Remove all theme classes
        const themeClasses = ['theme-dark', 'theme-light', 'theme-cyber', 'theme-lava', 'theme-forest', 'theme-royal', 'theme-sunlight', 'theme-midnight-rose'];
        document.body.classList.remove(...themeClasses);
        document.body.classList.add(themeId);
        localStorage.setItem('user-theme-id', themeId);
    }
};
