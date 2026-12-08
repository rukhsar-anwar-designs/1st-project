import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, deleteDoc, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "TUMHARI_API_KEY_YAHAN",
  authDomain: "notes-by-rukhsar.firebaseapp.com",
  projectId: "notes-by-rukhsar",
  storageBucket: "notes-by-rukhsar.firebasestorage.app",
  messagingSenderId: "416916175889",
  appId: "1:416916175889:web:0d823da4d943e9e9fa05b0"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const querySnapshot = await getDocs(collection(db, "notes"));

let html = "";
let trashHtml = "";
let notesList = [];
let trashList = [];
const now = Date.now();
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

querySnapshot.forEach((d) => {
  const data = d.data();
  const isTrash = data.deleted === true;
  const deletedAt = data.deletedAt || 0;

  if(isTrash && (now - deletedAt > THIRTY_DAYS)){
    deleteDoc(doc(db, "notes", d.id));
    return;
  }

  if(isTrash){
    trashList.push({ id: d.id, ...data });
    const daysLeft = Math.ceil((THIRTY_DAYS - (now - deletedAt)) / (24*60*60*1000));
    trashHtml += `<div class="note" dir="auto" style="opacity:0.9">
      <h3>${data.Title || data.title}</h3>
      <p>${data.Content || data.content}</p>
      <p style="font-size:12px; color:red;">🗑️ ${daysLeft} days left to restore</p>
      <button class="restoreBtn" data-id="${d.id}" style="background:#2e7d32; color:white; padding:7px 12px; border:none; border-radius:8px;">Restore</button>
      <button class="permDelBtn" data-id="${d.id}" style="background:#c0392b; color:white; padding:7px 12px; border:none; border-radius:8px;">Delete Permanently</button>
    </div>`;
  } else {
    notesList.push({ id: d.id, ...data });
    const index = notesList.length - 1;
    // 👇 YAHAN SHARE BUTTON LAGAYA HAI
    html += `<div class="note" dir="auto"><h3>${data.Title || data.title}</h3><p>${data.Content || data.content}</p><button class="shareBtn" data-title="${data.Title || data.title}" data-text="${data.Content || data.content}" style="background:#25D366; color:white; padding:7px 12px; border:none; border-radius:8px;">Share</button> <button class="editBtn" data-index="${index}">Edit</button> <button class="delBtn" data-id="${d.id}">Delete</button></div>`;
  }
});

document.getElementById("notes").innerHTML = html;
document.getElementById("trashNotes").innerHTML = trashHtml || "<p style='text-align:center; color:white;'>Trash is empty</p>";

document.getElementById("addBtn").addEventListener("click", async () => {
  const title = document.getElementById("titleInput").value;
  const content = document.getElementById("contentInput").value;
  if(title === "" || content === "") { alert("Pehle Title aur Content dono likho!"); return; }
  await addDoc(collection(db, "notes"), { Title: title, Content: content, deleted: false });
  location.reload();
});

// ---- VIEW TRASH / BACK ----
document.getElementById("viewTrashBtn").addEventListener("click", () => {
  document.getElementById("notes").style.display = "none";
  document.querySelector(".form").style.display = "none";
  document.getElementById("trashNotes").style.display = "block";
  document.getElementById("viewTrashBtn").style.display = "none";
  document.getElementById("backBtn").style.display = "inline-block";
});
document.getElementById("backBtn").addEventListener("click", () => {
  document.getElementById("notes").style.display = "block";
  document.querySelector(".form").style.display = "block";
  document.getElementById("trashNotes").style.display = "none";
  document.getElementById("viewTrashBtn").style.display = "inline-block";
  document.getElementById("backBtn").style.display = "none";
});

// ---- DELETE -> MOVE TO TRASH ----
let noteToDelete = null;
function showDeletePopup(id){ noteToDelete = id; document.getElementById('deletePopup').style.display = 'flex'; }
function closeDeletePopup(){ noteToDelete = null; document.getElementById('deletePopup').style.display = 'none'; }
async function confirmDeleteYes(){
  if(noteToDelete){
    await updateDoc(doc(db, "notes", noteToDelete), { deleted: true, deletedAt: Date.now() });
    location.reload();
  }
}
window.closeDeletePopup = closeDeletePopup;
window.confirmDeleteYes = confirmDeleteYes;
document.querySelectorAll(".delBtn").forEach((btn) => {
  btn.addEventListener("click", () => showDeletePopup(btn.getAttribute("data-id")));
});
document.getElementById('cancelNoBtn').addEventListener("click", closeDeletePopup);
document.getElementById('confirmYesBtn').addEventListener("click", confirmDeleteYes);

// ---- RESTORE ----
document.querySelectorAll(".restoreBtn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    await updateDoc(doc(db, "notes", btn.getAttribute("data-id")), { deleted: false, deletedAt: null });
    location.reload();
  });
});

// ---- PERMANENT DELETE WITH CUSTOM POPUP ----
let noteToPermDelete = null;
document.querySelectorAll(".permDelBtn").forEach((btn) => {
  btn.addEventListener("click", () => {
    noteToPermDelete = btn.getAttribute("data-id");
    document.getElementById('permPopup').style.display = 'flex';
  });
});
document.getElementById('permNoBtn').addEventListener("click", () => {
  noteToPermDelete = null;
  document.getElementById('permPopup').style.display = 'none';
});
document.getElementById('permYesBtn').addEventListener("click", async () => {
  if(noteToPermDelete){
    await deleteDoc(doc(db, "notes", noteToPermDelete));
    location.reload();
  }
});
document.getElementById('permPopup').addEventListener("click", (e) => {
  if(e.target.id === 'permPopup'){
    noteToPermDelete = null;
    document.getElementById('permPopup').style.display = 'none';
  }
});

// ---- EDIT ----
document.querySelectorAll(".editBtn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const index = btn.getAttribute("data-index");
    const note = notesList[index];
    const oldTitle = note.Title || note.title;
    const oldContent = note.Content || note.content;
    const noteDiv = btn.parentElement;
    noteDiv.innerHTML = `
      <input type="text" id="editTitle" value="${oldTitle}" style="width:100%; padding:8px; margin-bottom:8px;">
      <textarea id="editContent" style="width:100%; padding:8px;">${oldContent}</textarea>
      <button id="saveBtn" style="background:green; color:white; padding:8px 12px; border:none; border-radius:8px; margin-top:8px;">Save</button>
    `;
    document.getElementById("saveBtn").addEventListener("click", async () => {
      const newTitle = document.getElementById("editTitle").value;
      const newContent = document.getElementById("editContent").value;
      await updateDoc(doc(db, "notes", note.id), { Title: newTitle, Content: newContent });
      location.reload();
    });
  });
});

// ---- SHARE BUTTON KA DIMAGH 👇 ----
document.addEventListener("click", async (e) => {
  if(e.target.classList.contains("shareBtn")){
    let title = e.target.getAttribute("data-title");
    let text = e.target.getAttribute("data-text");
    let shareText = title + "\n\n" + text + "\n\n- Islamic Diaries";
    if(navigator.share){
      try{ await navigator.share({title: title, text: shareText}); }catch(err){}
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(shareText), "_blank");
    }
  }
});
