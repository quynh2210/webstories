// js/pages/chat.js
import { auth, db, storage } from '../config/firebase.js';
import { collection, query, where, getDocs, doc, getDoc, addDoc, setDoc, updateDoc, serverTimestamp, orderBy, onSnapshot, limit } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-storage.js';

export async function renderChat(container, renderPath) {
    const user = auth.currentUser;
    if (!user) return window.appRouter.navigate('/login');

    const parts = renderPath.split('/');
    const chatId = parts[2]; 

    container.innerHTML = `
        <div class="chat-page-container fade-up" style="height: calc(100vh - 2rem); display: flex; overflow: hidden; background: var(--bg-surface); border-radius: 20px; box-shadow: var(--shadow-lg); margin: 0 1rem 1rem;">
            <!-- Sidebar -->
            <div id="chat-sidebar" class="chat-sidebar" style="width: 320px; background: var(--bg-surface); border-right: 1px solid var(--border-color); display: flex; flex-direction: column;">
                <div style="padding: 1.5rem; border-bottom: 1px solid var(--border-color);">
                    <h2 style="font-weight: 900; font-size: 1.5rem; color: var(--text-primary);">Messages</h2>
                </div>
                <div id="conversations-list" style="flex: 1; overflow-y: auto; background: var(--bg-main);">
                    <div class="text-center py-10"><span class="material-symbols-outlined spin" style="color: var(--primary);">autorenew</span></div>
                </div>
            </div>

            <!-- Main Window -->
            <div id="chat-window" style="flex: 1; display: flex; flex-direction: column; background: var(--bg-main);">
                ${chatId ? `
                    <div id="chat-header" style="padding: 1rem 1.5rem; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; gap: 1rem; background: var(--bg-surface);">
                        <button class="icon-btn mobile-only" id="btn-back-to-list" style="color: var(--text-secondary);"><span class="material-symbols-outlined">arrow_back</span></button>
                        <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--bg-hover); overflow: hidden;">
                            <img id="chat-partner-avatar" src="/img/default-avatar.jpg" style="width: 100%; height: 100%; object-fit: cover;">
                        </div>
                        <h4 id="chat-partner-name" style="font-weight: 800; color: var(--text-primary);">Loading...</h4>
                    </div>
                    <div id="messages-area" style="flex: 1; overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 10px;">
                        <!-- messages -->
                    </div>
                    <div id="chat-input-area" style="padding: 1rem 1.5rem; border-top: 1px solid var(--border-color); display: flex; gap: 1rem; align-items: center; position:relative; background: var(--bg-surface);">
                        <input type="file" id="chat-image-input" style="display:none" accept="image/*">
                        <button id="btn-chat-plus" class="icon-btn" style="color: var(--primary);"><span class="material-symbols-outlined">add_circle</span></button>
                        
                        <div id="plus-menu" style="display:none; position:absolute; bottom:70px; left:1.5rem; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:16px; box-shadow:var(--shadow-lg); padding:10px; z-index:100; min-width:180px;">
                             <button id="btn-share-story" style="width:100%; text-align:left; padding:12px; border:none; background:transparent; display:flex; gap:10px; align-items:center; cursor:pointer; color:var(--text-primary); font-family: var(--font-ui); font-size: 0.9rem;">
                                <span class="material-symbols-outlined">auto_stories</span> Share Story
                             </button>
                             <button id="btn-send-img-pc" style="width:100%; text-align:left; padding:12px; border:none; background:transparent; display:flex; gap:10px; align-items:center; cursor:pointer; color:var(--text-primary); font-family: var(--font-ui); font-size: 0.9rem;">
                                <span class="material-symbols-outlined">upload_file</span> Send Image
                             </button>
                        </div>

                        <div style="flex: 1; background: var(--bg-hover); border-radius: 24px; padding: 8px 16px;">
                            <input type="text" id="msg-input" placeholder="Type a message..." style="width: 100%; background: transparent; border: none; outline: none; color:var(--text-primary); font-size: 0.95rem;">
                        </div>
                        <button id="btn-send-msg" class="icon-btn" style="color: var(--primary);"><span class="material-symbols-outlined">send</span></button>
                    </div>
                ` : `
                    <div style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; opacity: 0.5; text-align: center;">
                        <span class="material-symbols-outlined" style="font-size: 80px; color: var(--primary);">forum</span>
                        <h3 style="color: var(--text-primary); font-weight: 800;">Your Messages</h3>
                        <p style="color: var(--text-secondary);">Select a chat to start messaging.</p>
                    </div>
                `}
            </div>
        </div>

        <style>
            @media (max-width: 768px) {
                .chat-sidebar { width: ${chatId ? '0' : '100%'} !important; display: ${chatId ? 'none' : 'flex'} !important; }
                #chat-window { display: ${chatId ? 'flex' : 'none'} !important; }
            }
            .msg-bubble { max-width: 80%; padding: 10px 16px; border-radius: 18px; line-height: 1.5; font-size: 0.95rem; }
            .msg-own { align-self: flex-end; background: var(--grad-primary); color: white; border-bottom-right-radius: 4px; box-shadow: var(--shadow-sm); }
            .msg-other { align-self: flex-start; background: var(--bg-surface); border: 1px solid var(--border-color); color: var(--text-primary); border-bottom-left-radius: 4px; }
            .active-chat { background: var(--primary-light) !important; border-left: 4px solid var(--primary) !important; color: var(--primary) !important; }
            .story-share-card { background: var(--bg-surface); border-radius: 12px; padding: 10px; margin-top: 5px; border: 1px solid var(--border-color); display: flex; gap: 10px; text-decoration: none; color: inherit; box-shadow: var(--shadow-sm); transition: transform 0.2s; }
            .story-share-card:hover { transform: scale(1.02); }
        </style>
    `;

    // --- 1. Load Conversations List ---
    const convList = document.getElementById('conversations-list');
    const qRoom = query(collection(db, "rooms"), where("participants", "array-contains", user.uid));
    
    onSnapshot(qRoom, async (snap) => {
        if (snap.empty) {
            convList.innerHTML = `<p class="text-center text-muted py-10" style="font-size: 0.9rem;">No chats yet.</p>`;
            return;
        }
        
        const rooms = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        rooms.sort((a,b) => (b.lastMessageAt?.toMillis() || 0) - (a.lastMessageAt?.toMillis() || 0));

        let html = '';
        for (const room of rooms) {
            const partnerId = room.participants.find(id => id !== user.uid);
            
            // Try to fetch latest partner data, fallback to denormalized if doc not found
            let partnerName = room.partnerNames?.[partnerId] || "User";
            let partnerPhoto = room.partnerPhotos?.[partnerId] || "/img/default-avatar.jpg";
            
            try {
                const uSnap = await getDoc(doc(db, "users", partnerId));
                if (uSnap.exists()) {
                    partnerName = uSnap.data().displayName || partnerName;
                    partnerPhoto = uSnap.data().photoURL || partnerPhoto;
                }
            } catch(e) {}

            const lastMsg = room.lastMessageText || "...";
            const dateStr = room.lastMessageAt ? new Date(room.lastMessageAt.toMillis()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
            
            html += `
                <a href="/chat/${room.id}" data-link class="conv-item ${chatId === room.id ? 'active-chat' : ''}" style="display: flex; gap: 12px; padding: 1.25rem 1rem; text-decoration: none; color: inherit; transition: background 0.2s; border-bottom: 1px solid var(--border-color); background: var(--bg-surface);">
                    <div style="width: 48px; height: 48px; border-radius: 50%; background: var(--bg-hover); overflow: hidden; flex-shrink:0;">
                        <img src="${partnerPhoto}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='/img/default-avatar.jpg'">
                    </div>
                    <div style="flex: 1; overflow: hidden;">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px;">
                            <span style="font-weight: 800; font-size: 0.95rem;">${partnerName}</span>
                            <span style="font-size: 0.7rem; color: var(--text-muted); opacity: 0.7;">${dateStr}</span>
                        </div>
                        <p style="font-size: 0.85rem; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; margin: 0; opacity: 0.8;">${lastMsg}</p>
                    </div>
                </a>
            `;
        }
        convList.innerHTML = html;
    });

    // --- 2. Load Active Chat Window ---
    if (chatId) {
        const msgArea = document.getElementById('messages-area');
        const input = document.getElementById('msg-input');
        const sendBtn = document.getElementById('btn-send-msg');
        const roomRef = doc(db, "rooms", chatId);

        // Fetch Room Data
        const rSnap = await getDoc(roomRef);
        if (rSnap.exists()) {
             const rd = rSnap.data();
             const pId = rd.participants.find(id => id !== user.uid);
             
             let pName = rd.partnerNames[pId] || "User";
             let pPhoto = rd.partnerPhotos[pId] || "/img/default-avatar.jpg";

             try {
                const uSnap = await getDoc(doc(db, "users", pId));
                if (uSnap.exists()) {
                    pName = uSnap.data().displayName || pName;
                    pPhoto = uSnap.data().photoURL || pPhoto;
                }
             } catch(e) {}

             document.getElementById('chat-partner-name').textContent = pName;
             document.getElementById('chat-partner-avatar').src = pPhoto;
        }

        // Messages Real-time
        onSnapshot(query(collection(db, `rooms/${chatId}/messages`), orderBy("timestamp", "asc"), limit(100)), (snap) => {
            msgArea.innerHTML = snap.docs.map(d => {
                const msg = d.data();
                const isOwn = msg.senderId === user.uid;
                
                let content = msg.text;
                if (msg.type === 'story_share') {
                    content = `
                        <div style="font-size: 0.75rem; font-weight: 800; opacity: 0.7; margin-bottom: 5px;">Check this out!</div>
                        <a href="/story/${msg.storyId}" data-link class="story-share-card">
                            <img src="${msg.storyCover || ''}" style="width: 40px; height: 60px; object-fit: cover; border-radius: 4px;">
                            <div style="flex: 1; min-width: 0;">
                                <div style="font-weight: 800; font-size: 0.9rem; color: var(--primary);">${msg.storyTitle}</div>
                                <div class="text-xs text-muted">Click to open</div>
                            </div>
                        </a>
                    `;
                } else if (msg.type === 'image') {
                    content = `<img src="${msg.imageUrl}" style="max-width: 100%; max-height: 400px; border-radius: 12px; cursor: pointer;" onclick="window.open('${msg.imageUrl}')">`;
                }

                return `<div class="msg-bubble ${isOwn ? 'msg-own' : 'msg-other'}">${content}</div>`;
            }).join('');
            msgArea.scrollTop = msgArea.scrollHeight;
        });

        const sendMessage = async (payload) => {
            const msgData = {
                senderId: user.uid,
                timestamp: serverTimestamp(),
                ...(typeof payload === 'string' ? { text: payload, type: 'text' } : payload)
            };

            try {
                await addDoc(collection(db, `rooms/${chatId}/messages`), msgData);
                
                let lastText = msgData.text || "Attachment";
                if (msgData.type === 'story_share') lastText = `📖 Share: ${msgData.storyTitle}`;
                if (msgData.type === 'image') lastText = "🖼️ Sent an image";

                await updateDoc(roomRef, {
                    lastMessageText: lastText,
                    lastMessageAt: serverTimestamp()
                });
            } catch(e) { console.error(e); }
        };

        sendBtn.onclick = () => { sendMessage(input.value.trim()); input.value = ''; };
        input.onkeyup = (e) => { if (e.key === 'Enter') { sendMessage(input.value.trim()); input.value = ''; } };

        // Plus Logic
        const plusBtn = document.getElementById('btn-chat-plus');
        const plusMenu = document.getElementById('plus-menu');
        const imgInputPc = document.getElementById('chat-image-input');

        plusBtn.onclick = (e) => {
            e.stopPropagation();
            plusMenu.style.display = plusMenu.style.display === 'none' ? 'block' : 'none';
        };
        document.addEventListener('click', () => { if (plusMenu) plusMenu.style.display = 'none'; });

        document.getElementById('btn-share-story').onclick = async () => {
            const favs = await getDocs(collection(db, `users/${user.uid}/bookmarks`));
            if (favs.empty) { if (window.showToast) window.showToast("No favorites yet.", "error"); return; }

            const modal = document.createElement('div');
            modal.style = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:20000; display:flex; align-items:center; justify-content:center; backdrop-filter:blur(4px);";
            modal.innerHTML = `
                <div style="background:var(--bg-surface); width:90%; max-width:350px; border-radius:24px; padding:2rem;">
                    <h3 style="margin-bottom:1.5rem; font-weight:800; color:var(--primary);">Select Story</h3>
                    <div style="max-height:300px; overflow-y:auto; margin-bottom:1.5rem;">
                        ${favs.docs.map(d => `
                            <div class="share-pick" data-id="${d.id}" data-title="${d.data().title}" data-cover="${d.data().coverImage || ''}" style="padding:10px; border-bottom:1px solid var(--border-color); cursor:pointer; display:flex; gap:10px; align-items:center;">
                                <img src="${d.data().coverImage || ''}" style="width:30px; height:45px; object-fit:cover; border-radius:4px;">
                                <span style="font-weight:600; font-size:0.9rem; color:var(--text-primary);">${d.data().title}</span>
                            </div>
                        `).join('')}
                    </div>
                    <button class="btn btn-secondary w-100" onclick="this.parentElement.parentElement.remove()">Cancel</button>
                </div>
            `;
            document.body.appendChild(modal);
            modal.querySelectorAll('.share-pick').forEach(item => {
                item.onclick = async () => {
                    await sendMessage({ type: 'story_share', storyId: item.dataset.id, storyTitle: item.dataset.title, storyCover: item.dataset.cover });
                    modal.remove();
                };
            });
        };

        document.getElementById('btn-send-img-pc').onclick = () => imgInputPc.click();
        imgInputPc.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            try {
                if (window.showToast) window.showToast("Optimizing image...", "info");
                const reader = new FileReader();
                reader.onload = (ev) => {
                    const img = new Image();
                    img.onload = async () => {
                        const canvas = document.createElement('canvas');
                        const MAX_WIDTH = 500; 
                        let width = img.width;
                        let height = img.height;
                        if (width > MAX_WIDTH) { height = height * (MAX_WIDTH / width); width = MAX_WIDTH; }
                        canvas.width = width; canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        
                        const base64Url = canvas.toDataURL('image/webp', 0.7);
                        await sendMessage({ type: 'image', imageUrl: base64Url });
                        if (window.showToast) window.showToast("Image sent!");
                        imgInputPc.value = '';
                    };
                    img.src = ev.target.result;
                };
                reader.readAsDataURL(file);
            } catch(err) { 
                console.error("Chat upload failed:", err);
                if (window.showToast) window.showToast("Failed to send image.", "error"); 
            }
        };
    }
}

export async function startChatWith(toUid) {
    const user = auth.currentUser;
    if (!user) return window.appRouter.navigate('/login');
    const roomId = [user.uid, toUid].sort().join('_');
    const roomRef = doc(db, "rooms", roomId);
    const rs = await getDoc(roomRef);
    if (!rs.exists()) {
        const tu = await getDoc(doc(db, "users", toUid));
        const tud = tu.data();
        await setDoc(roomRef, {
            participants: [user.uid, toUid],
            partnerNames: { [user.uid]: user.displayName || "User", [toUid]: tud.displayName || "Author" },
            partnerPhotos: { [user.uid]: user.photoURL || "", [toUid]: tud.photoURL || "" },
            lastMessageAt: serverTimestamp(),
            lastMessageText: "Started chat"
        });
    }
    window.appRouter.navigate(`/chat/${roomId}`);
}
