// Signs in with Google and keeps each person's plan in Firestore, so it follows them between devices.
//   members/{email}          which plan that account opens; only the site owner can add one
//   plans/{plan}             majors and minors
//   plans/{plan}/courses/*   courses
//   plans/{plan}/descriptions/*   optional private copies of course descriptions, such as CS-2 for CS 200s
import {initializeApp} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  setDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let plan = null; // the signed-in person's plan
const descriptions = new Map(); // one request per document
const courseDoc = (id) => doc(plan, "courses", id);

// Firestore holds offline writes until later, so say straight away when a change can't be saved now.
async function online(write) {
  if (!navigator.onLine) throw new Error("offline");
  await write();
}

export const store = {
  // Calls onPlan now and after every change, on this device or another one.
  start({onPlan, onSignedOut, onError}) {
    let stops = [],
      latest = null;
    onAuthStateChanged(auth, async (user) => {
      stops.forEach((stop) => stop());
      stops = [];
      latest = user;
      if (!user) return onSignedOut();
      const failed = (error) => onError(error.code === "permission-denied" ? "account" : "connection");
      try {
        const member = await getDoc(doc(db, "members", user.email.toLowerCase()));
        if (latest !== user) return;
        if (!member.exists()) return onError("account");
        plan = doc(db, "plans", member.data().plan);
        descriptions.clear();
        let programs, credit, courses;
        const changed = () => programs && courses && onPlan({programs, credit, courses});
        stops = [
          onSnapshot(
            plan,
            (d) => {
              programs = d.data()?.programs || [];
              credit = d.data()?.credit || 0;
              changed();
            },
            failed,
          ),
          onSnapshot(
            collection(plan, "courses"),
            (list) => {
              courses = list.docs.map((d) => ({...d.data(), id: d.id}));
              changed();
            },
            failed,
          ),
        ];
      } catch (error) {
        if (latest === user) failed(error);
      }
    });
  },

  signIn: () =>
    signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({prompt: "select_account"})),
  signOut: () => signOut(auth),

  put: ({id, ...course}) => online(() => setDoc(courseDoc(id), course)),
  remove: ({id}) => online(() => deleteDoc(courseDoc(id))),
  // The text, or "" when there's no copy for this account or it can't be read right now.
  async description(code) {
    const [subject, number] = code.split(" ");
    if (!number) return "";
    const group = `${subject}-${number[0]}`; // a whole subject can be too big for one document
    if (!descriptions.has(group)) descriptions.set(group, getDoc(doc(plan, "descriptions", group)));
    try {
      return (await descriptions.get(group)).data()?.courses[number] || "";
    } catch {
      descriptions.delete(group);
      return "";
    }
  },
  // Saves or removes many courses at once: either all of them or none.
  putAll: (courses) =>
    online(() => {
      const batch = writeBatch(db);
      for (const {id, ...course} of courses) batch.set(courseDoc(id), course);
      return batch.commit();
    }),
  removeAll: (courses) =>
    online(() => {
      const batch = writeBatch(db);
      for (const {id} of courses) batch.delete(courseDoc(id));
      return batch.commit();
    }),
  // Changes the majors or the outside credit.
  putPlan: (changes) => online(() => setDoc(plan, changes, {merge: true})),
};
