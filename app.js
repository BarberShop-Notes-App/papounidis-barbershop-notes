/*
 * Papounidis-Barbershop
 * Existing calendar and slot-generation behaviour is intentionally preserved.
 * Supabase provides shared appointments; IndexedDB remains the offline cache/outbox.
 */

/* ─────────────────────────────────────────
   SUPABASE CONFIGURATION
   The publishable key is intended for browser use. Never put a service-role key here.
   ───────────────────────────────────────── */
const SUPABASE_URL = "https://rhhjkayycuuyvdfaezui.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SWVfGpJF8f849K5WBmK2Gw_DZDET6zi";
const OWNER_LOGIN_EMAIL = "xaflangas@gmail.com";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  },
);

/* ─────────────────────────────────────────
   STORAGE CONFIG
   Keep the existing database/store/key so old local appointments remain readable.
   Additional values are stored in the same key-value object store.
   ───────────────────────────────────────── */
const DB_NAME = "papounidis_db";
const DB_VERSION = 1;
const STORE_NAME = "appointments";
const RECORD_KEY = "all"; // legacy single-JSON-blob key; do not remove
const LANG_KEY = "papounidis_lang";
const OUTBOX_KEY = "sync_outbox_v2";
const CONFLICTS_KEY = "sync_conflicts_v2";
const AUTH_CONTEXT_KEY = "auth_context_v2";
const cacheKey = (barberId) => `appointments:${barberId}`;
const legacyMigrationKey = (barberId) => `legacy_migrated:${barberId}`;

/* ─────────────────────────────────────────
   LOCALIZATION
   ───────────────────────────────────────── */
const STRINGS = {
  en: {
    appTitle: "Papounidis-Barbershop",
    subtitle: "Barbershop notes",
    selectDate: "Select a date",
    free: "Free",
    booked: "Booked",
    clientName: "Client name",
    phone: "Phone",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    clearConfirm: "Clear all bookings for this barber? This cannot be undone.",
    installHint: "Offline · Add to home screen",
    back: "Back",
    weekdays: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
    menu: "Menu",
    exportBackup: "Export backup",
    exportSub: "Download reservation data",
    importBackup: "Import backup",
    importSub: "Restore reservation data from a backup",
    clearBookings: "Clear all bookings",
    clearSub: "Remove all bookings for this barber",
    signOut: "Sign out",
    owner: "Owner",
    employee: "Employee",
    chooseAccount: "Choose your account",
    ownerLogin: "Owner login",
    ownerPassword: "Password",
    continue: "Continue",
    employeeActivation: "Employee activation",
    activationCode: "One-time activation code",
    activate: "Activate device",
    changeAccount: "Back",
    loginError: "Unable to sign in. Check your password and connection.",
    activationError: "Activation failed. Check the code and try again.",
    offline: "Offline · Changes are saved on this device",
    syncing: "Syncing changes…",
    synced: "Online · All changes synced",
    pending: "Online · Changes waiting to sync",
    conflict: "Some changes need attention. Export a backup before resolving them.",
    ownerOnly: "This action is available to the owner only.",
    signOutConfirm: "Sign out of the owner account on this device?",
    importSuccess: "Backup processed. Changes will synchronize when online.",
    importImported: "Imported",
    importRestored: "Restored from backup",
    importSkipped: "Skipped",
    importInvalid: "Invalid or unsupported backup file.",
    syncConflict: "That time was booked or changed on another device. The latest server schedule has been loaded. Your attempted change is retained in the backup conflict list.",
    networkRequired: "Connect to the internet to sign in or activate this device for the first time.",
  },
  el: {
    appTitle: "Papounidis-Barbershop",
    subtitle: "Σημειώσεις κουρείου",
    selectDate: "Επιλέξτε ημερομηνία",
    free: "Διαθέσιμο",
    booked: "Κρατημένο",
    clientName: "Όνομα πελάτη",
    phone: "Τηλέφωνο",
    save: "Αποθήκευση",
    cancel: "Άκυρο",
    delete: "Διαγραφή",
    clearConfirm: "Να διαγραφούν όλες οι κρατήσεις αυτού του κουρέα; Η ενέργεια δεν αναστρέφεται.",
    installHint: "Offline · Προσθέστε στην αρχική οθόνη",
    back: "Πίσω",
    weekdays: ["Δε", "Τρ", "Τε", "Πέ", "Πα", "Σά", "Κυ"],
    menu: "Μενού",
    exportBackup: "Εξαγωγή αντιγράφου",
    exportSub: "Λήψη δεδομένων ραντεβού",
    importBackup: "Εισαγωγή αντιγράφου",
    importSub: "Επαναφορά δεδομένων από αντίγραφο",
    clearBookings: "Διαγραφή κρατήσεων",
    clearSub: "Αφαίρεση όλων των κρατήσεων αυτού του κουρέα",
    signOut: "Αποσύνδεση",
    owner: "Ιδιοκτήτης",
    employee: "Κουρέας",
    chooseAccount: "Επιλέξτε λογαριασμό",
    ownerLogin: "Σύνδεση ιδιοκτήτη",
    ownerPassword: "Κωδικός πρόσβασης",
    continue: "Συνέχεια",
    employeeActivation: "Ενεργοποίηση κουρέα",
    activationCode: "Κωδικός μίας χρήσης",
    activate: "Ενεργοποίηση συσκευής",
    changeAccount: "Πίσω",
    loginError: "Αδυναμία σύνδεσης. Ελέγξτε τον κωδικό και τη σύνδεσή σας.",
    activationError: "Η ενεργοποίηση απέτυχε. Ελέγξτε τον κωδικό.",
    offline: "Εκτός σύνδεσης · Οι αλλαγές αποθηκεύονται σε αυτή τη συσκευή",
    syncing: "Συγχρονισμός αλλαγών…",
    synced: "Online · Όλες οι αλλαγές συγχρονίστηκαν",
    pending: "Online · Υπάρχουν αλλαγές προς συγχρονισμό",
    conflict: "Ορισμένες αλλαγές χρειάζονται έλεγχο. Εξαγάγετε αντίγραφο ασφαλείας.",
    ownerOnly: "Αυτή η ενέργεια είναι διαθέσιμη μόνο στον ιδιοκτήτη.",
    signOutConfirm: "Θέλετε να αποσυνδεθείτε από τον λογαριασμό ιδιοκτήτη;",
    importSuccess: "Η επεξεργασία του αντιγράφου ολοκληρώθηκε. Οι αλλαγές θα συγχρονιστούν όταν υπάρχει σύνδεση.",
    importImported: "Εισήχθησαν",
    importRestored: "Επαναφέρθηκαν από το αντίγραφο",
    importSkipped: "Παραλείφθηκαν",
    importInvalid: "Μη έγκυρο ή μη υποστηριζόμενο αρχείο αντιγράφου.",
    syncConflict: "Η ώρα κρατήθηκε ή άλλαξε σε άλλη συσκευή. Φορτώθηκε το νεότερο πρόγραμμα. Η αλλαγή σας διατηρήθηκε στη λίστα συγκρούσεων του αντιγράφου.",
    networkRequired: "Συνδεθείτε στο διαδίκτυο για την πρώτη σύνδεση ή ενεργοποίηση της συσκευής.",
  },
};

/* ─────────────────────────────────────────
   DOM REFERENCES
   ───────────────────────────────────────── */
const appRoot = document.getElementById("app");
const authGate = document.getElementById("authGate");
const authChoiceSection = document.getElementById("authChoiceSection");
const ownerLoginSection = document.getElementById("ownerLoginSection");
const employeeActivationSection = document.getElementById("employeeActivationSection");
const authStatus = document.getElementById("authStatus");
const ownerPasswordInput = document.getElementById("ownerPasswordInput");
const activationCodeInput = document.getElementById("activationCodeInput");
const authLanguageBtn = document.getElementById("authLanguageBtn");

const monthLabel = document.getElementById("monthLabel");
const calendarGrid = document.getElementById("calendarGrid");
const weekdayRow = document.querySelector(".weekday-row");
const prevMonthBtn = document.getElementById("prevMonth");
const nextMonthBtn = document.getElementById("nextMonth");
const selectedLabel = document.getElementById("selectedLabel");
const slotsContainer = document.getElementById("slotsContainer");
const langToggle = document.getElementById("langToggle");
const clearBtn = document.getElementById("clearBtn");
const exportBtn = document.getElementById("exportBtn");
const importFileInput = document.getElementById("importFileInput");
const importBtn = document.getElementById("importBtn");
const menuBtn = document.getElementById("menuBtn");
const drawer = document.getElementById("drawer");
const drawerOverlay = document.getElementById("drawerOverlay");
const drawerCloseBtn = document.getElementById("drawerCloseBtn");
const calendarSection = document.getElementById("calendarSection");
const slotsSection = document.getElementById("slotsSection");
const backToCalendarBtn = document.getElementById("backToCalendarBtn");
const modal = document.getElementById("modal");
const modalTitle = document.getElementById("modalTitle");
const inputName = document.getElementById("inputName");
const inputPhone = document.getElementById("inputPhone");
const saveBtn = document.getElementById("saveBtn");
const cancelBtn = document.getElementById("cancelBtn");
const deleteBtn = document.getElementById("deleteBtn");
const appTitleEl = document.getElementById("appTitle");
const subtitleEl = document.getElementById("subtitle");
const barberToolbar = document.getElementById("barberToolbar");
const barberSelect = document.getElementById("barberSelect");
const syncStatusEl = document.getElementById("syncStatus");
const signOutBtn = document.getElementById("signOutBtn");

/* ─────────────────────────────────────────
   STATE
   ───────────────────────────────────────── */
let appointments = {}; // existing date -> time -> booking shape, preserved for renderers
let currentMonth = new Date();
let selectedDateISO = null;
let activeSlot = null;
let lang = localStorage.getItem(LANG_KEY) || "en";
let db = null;
let authUser = null;
let profile = null;
let isOwner = false;
let assignedBarberId = null;
let activeBarberId = null;
let visibleBarbers = [];
let currentRecords = [];
let realtimeChannel = null;
let syncInProgress = false;
let syncDebounceTimer = null;
let lastConflictNoticeAt = 0;

/* ═════════════════════════════════════════
   INDEXEDDB — existing store retained
   ═════════════════════════════════════════ */
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const idb = e.target.result;
      if (!idb.objectStoreNames.contains(STORE_NAME)) {
        idb.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

function dbGet(idb, key) {
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function dbPut(idb, key, value) {
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE_NAME, "readwrite");
    const req = tx.objectStore(STORE_NAME).put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function dbDelete(idb, key) {
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE_NAME, "readwrite");
    const req = tx.objectStore(STORE_NAME).delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function makeUUID() {
  if (crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function nowISO() {
  return new Date().toISOString();
}

function normalizeTime(value) {
  return String(value || "").slice(0, 5);
}

function normalizeRecord(row) {
  return {
    id: row.id,
    barber_id: row.barber_id,
    appointment_date: row.appointment_date,
    appointment_time: normalizeTime(row.appointment_time),
    customer_name: row.customer_name,
    phone: row.phone || "",
    created_by: row.created_by || authUser?.id || null,
    created_at: row.created_at || nowISO(),
    updated_at: row.updated_at || row.created_at || nowISO(),
    deleted_at: row.deleted_at || null,
  };
}

async function getOutbox() {
  return (await dbGet(db, OUTBOX_KEY)) || [];
}

async function saveOutbox(queue) {
  await dbPut(db, OUTBOX_KEY, queue);
}

async function getConflicts() {
  return (await dbGet(db, CONFLICTS_KEY)) || [];
}

async function getBarberRecords(barberId) {
  return (await dbGet(db, cacheKey(barberId))) || [];
}

async function saveBarberRecords(barberId, records) {
  await dbPut(db, cacheKey(barberId), records);
  if (barberId === activeBarberId) {
    currentRecords = records;
    rebuildVisibleAppointments();
  }
}

async function replaceCachedRecord(record) {
  const records = await getBarberRecords(record.barber_id);
  const index = records.findIndex((item) => item.id === record.id);
  if (index >= 0) records[index] = record;
  else records.push(record);
  await saveBarberRecords(record.barber_id, records);
}

async function removeCachedRecord(barberId, recordId) {
  const records = await getBarberRecords(barberId);
  await saveBarberRecords(barberId, records.filter((item) => item.id !== recordId));
}

function rebuildVisibleAppointments() {
  appointments = {};
  currentRecords
    .filter((record) => !record.deleted_at)
    .forEach((record) => {
      if (!appointments[record.appointment_date]) appointments[record.appointment_date] = {};
      appointments[record.appointment_date][normalizeTime(record.appointment_time)] = {
        id: record.id,
        name: record.customer_name,
        phone: record.phone || "",
        barber_id: record.barber_id,
        created_at: record.created_at,
        updated_at: record.updated_at,
        deleted_at: record.deleted_at,
      };
    });
}

function scheduleRender() {
  rebuildVisibleAppointments();
  renderCalendar();
  renderSlots(selectedDateISO);
}

/* ═════════════════════════════════════════
   AUTHENTICATION GATE
   ═════════════════════════════════════════ */
function showAuthGate(section = "choices", message = "") {
  authStatus.classList.remove("error");
  authGate.hidden = false;
  appRoot.style.display = "none";
  authChoiceSection.hidden = section !== "choices";
  ownerLoginSection.hidden = section !== "owner";
  employeeActivationSection.hidden = section !== "employee";
  authStatus.textContent = message;
  if (section === "owner") ownerPasswordInput.focus();
  if (section === "employee") activationCodeInput.focus();
}

function showApplication() {
  authGate.hidden = true;
  appRoot.style.display = "flex";
}

function setAuthStatus(message, isError = false) {
  authStatus.textContent = message;
  authStatus.classList.toggle("error", isError);
}

function applyAuthLanguage() {
  document.getElementById("authHeading").textContent = STRINGS[lang].appTitle;
  document.getElementById("authSubheading").textContent = STRINGS[lang].chooseAccount;
  document.getElementById("ownerChoiceLabel").textContent = STRINGS[lang].owner;
  document.getElementById("employeeChoiceLabel").textContent = STRINGS[lang].employee;
  document.getElementById("ownerLoginHeading").textContent = STRINGS[lang].ownerLogin;
  ownerPasswordInput.placeholder = STRINGS[lang].ownerPassword;
  document.getElementById("ownerLoginSubmit").textContent = STRINGS[lang].continue;
  document.getElementById("employeeActivationHeading").textContent = STRINGS[lang].employeeActivation;
  activationCodeInput.placeholder = STRINGS[lang].activationCode;
  document.getElementById("employeeActivateSubmit").textContent = STRINGS[lang].activate;
  document.getElementById("ownerBackBtn").textContent = STRINGS[lang].changeAccount;
  document.getElementById("employeeBackBtn").textContent = STRINGS[lang].changeAccount;
  authLanguageBtn.textContent = lang === "en" ? "Ελληνικά" : "English";
}

async function fetchAuthContext(user) {
  const { data: userResult, error: userError } = await supabaseClient.auth.getUser();
  if (userError) throw userError;
  const verifiedUser = userResult.user || user;
  if (!verifiedUser) throw new Error("No authenticated user was returned.");

  const { data: profileRow, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id, display_name, role")
    .eq("id", verifiedUser.id)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profileRow) throw new Error("Your account profile was not found.");

  const { data: barberId, error: barberError } = await supabaseClient.rpc("current_barber_id");
  if (barberError) throw barberError;

  const { data: barberRows, error: barbersError } = await supabaseClient
    .from("barbers")
    .select("id, display_name")
    .eq("is_active", true)
    .order("created_at", { ascending: true });
  if (barbersError) throw barbersError;

  if (!barberId) {
    return {
      userId: verifiedUser.id,
      isAnonymous: Boolean(verifiedUser.is_anonymous),
      profile: profileRow,
      assignedBarberId: null,
      barbers: barberRows || [],
      allowedBarberIds: [],
      savedAt: nowISO(),
    };
  }

  if (profileRow.role === "owner" && !verifiedUser.is_anonymous) {
    if (!(barberRows || []).length) throw new Error("No active barber profiles were found.");
    return {
      userId: verifiedUser.id,
      isAnonymous: false,
      profile: profileRow,
      assignedBarberId: barberId,
      barbers: barberRows || [],
      allowedBarberIds: (barberRows || []).map((barber) => barber.id),
      savedAt: nowISO(),
    };
  }

  const ownBarber = (barberRows || []).find((barber) => barber.id === barberId);
  if (!ownBarber) throw new Error("The activated barber identity is unavailable.");

  return {
    userId: verifiedUser.id,
    isAnonymous: Boolean(verifiedUser.is_anonymous),
    profile: profileRow,
    assignedBarberId: barberId,
    barbers: [ownBarber],
    allowedBarberIds: [barberId],
    savedAt: nowISO(),
  };
}

async function persistAuthContext(context) {
  await dbPut(db, AUTH_CONTEXT_KEY, context);
}

async function enterWithContext(context) {
  authUser = { id: context.userId, is_anonymous: context.isAnonymous };
  profile = context.profile;
  isOwner = context.profile.role === "owner" && !context.isAnonymous;
  assignedBarberId = context.assignedBarberId;
  visibleBarbers = context.barbers || [];

  if (!assignedBarberId) {
    showAuthGate("employee", "Enter the one-time activation code supplied by the developer.");
    return;
  }

  activeBarberId = assignedBarberId;
  if (!selectedDateISO) {
    const today = new Date();
    currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    selectedDateISO = toLocalISODate(today);
  }
  showApplication();
  barberToolbar.hidden = !isOwner;
  signOutBtn.hidden = !isOwner;
  populateBarberSelector();
  applyLanguage();
  updateSyncStatus();

  await migrateLegacyOwnerAppointments();
  await loadLocalSchedules();
  scheduleRender();

  if (navigator.onLine) {
    void synchronizeAll().then((authorized) => {
      if (authorized) subscribeToRealtime();
    });
  }
}

async function restoreSessionOrShowGate() {
  const { data, error } = await supabaseClient.auth.getSession();
  if (error) console.warn("Session restore warning:", error.message);
  const session = data?.session;

  if (!session) {
    showAuthGate("choices");
    return;
  }

  authUser = session.user;
  const cached = await dbGet(db, AUTH_CONTEXT_KEY);

  if (navigator.onLine) {
    try {
      const context = await fetchAuthContext(session.user);
      await persistAuthContext(context);
      await enterWithContext(context);
      return;
    } catch (error) {
      console.warn("Could not refresh account context:", error);
      if (cached && cached.userId === session.user.id && cached.assignedBarberId) {
        await enterWithContext(cached);
        setSyncStatus(STRINGS[lang].offline, "offline");
        return;
      }
      if (session.user.is_anonymous) {
        showAuthGate("employee", "This device is not activated yet, or the activation status could not be verified.");
      } else {
        showAuthGate("choices", "Could not verify the account. Check your connection and try again.");
      }
      return;
    }
  }

  if (cached && cached.userId === session.user.id && cached.assignedBarberId) {
    await enterWithContext(cached);
    setSyncStatus(STRINGS[lang].offline, "offline");
    return;
  }

  if (session.user.is_anonymous) {
    showAuthGate("employee", STRINGS[lang].networkRequired);
  } else {
    showAuthGate("choices", STRINGS[lang].networkRequired);
  }
}

async function ownerLogin() {
  const password = ownerPasswordInput.value;
  if (!password) {
    setAuthStatus(STRINGS[lang].ownerPassword, true);
    return;
  }
  const button = document.getElementById("ownerLoginSubmit");
  button.disabled = true;
  setAuthStatus("Signing in…");

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: OWNER_LOGIN_EMAIL,
      password,
    });
    if (error) throw error;

    const context = await fetchAuthContext(data.user);
    if (context.profile.role !== "owner" || context.isAnonymous) {
      await supabaseClient.auth.signOut();
      throw new Error("This account is not configured as the owner.");
    }
    await persistAuthContext(context);
    ownerPasswordInput.value = "";
    await enterWithContext(context);
  } catch (error) {
    setAuthStatus(error.message || STRINGS[lang].loginError, true);
  } finally {
    button.disabled = false;
  }
}

async function beginEmployeeFlow() {
  if (!navigator.onLine) {
    setAuthStatus(STRINGS[lang].networkRequired, true);
    return;
  }

  setAuthStatus("Starting employee session…");
  try {
    const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
    if (sessionError) throw sessionError;

    let user = sessionData.session?.user;
    if (user && !user.is_anonymous) {
      throw new Error("Sign out of the owner account before activating an employee session on this browser.");
    }

    if (!user) {
      const { data, error } = await supabaseClient.auth.signInAnonymously({
        options: { data: { display_name: "Employee Device" } },
      });
      if (error) throw error;
      user = data.user;
    }

    authUser = user;
    showAuthGate("employee", "Enter the one-time activation code supplied by the developer.");
  } catch (error) {
    setAuthStatus(error.message || STRINGS[lang].networkRequired, true);
  }
}

async function activateEmployeeDevice() {
  const code = activationCodeInput.value.trim().toUpperCase();
  if (!/^[A-F0-9]{16}$/.test(code)) {
    setAuthStatus("Enter the 16-character activation code.", true);
    return;
  }

  const button = document.getElementById("employeeActivateSubmit");
  button.disabled = true;
  setAuthStatus("Activating device…");

  try {
    const { data, error } = await supabaseClient.rpc("redeem_employee_activation_code", {
      p_code: code,
      p_device_label: `${navigator.platform || "Device"} · ${new Date().toLocaleDateString()}`,
    });
    if (error) throw error;

    const context = await fetchAuthContext(authUser);
    if (!context.assignedBarberId) throw new Error("The device was not assigned to a barber.");
    await persistAuthContext(context);
    activationCodeInput.value = "";
    await enterWithContext(context);
  } catch (error) {
    setAuthStatus(error.message || STRINGS[lang].activationError, true);
  } finally {
    button.disabled = false;
  }
}

async function ownerSignOut() {
  if (!isOwner || !confirm(STRINGS[lang].signOutConfirm)) return;
  if (realtimeChannel) {
    await supabaseClient.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
  await supabaseClient.auth.signOut();
  authUser = null;
  profile = null;
  isOwner = false;
  visibleBarbers = [];
  activeBarberId = null;
  assignedBarberId = null;
  showAuthGate("choices");
}

/* ═════════════════════════════════════════
   BARBER SELECTION
   ═════════════════════════════════════════ */
function populateBarberSelector() {
  barberSelect.innerHTML = "";
  visibleBarbers.forEach((barber) => {
    const option = document.createElement("option");
    option.value = barber.id;
    option.textContent = barber.display_name;
    barberSelect.appendChild(option);
  });
  barberSelect.value = activeBarberId || assignedBarberId || "";
  barberToolbar.hidden = !isOwner;
}

async function changeActiveBarber(barberId) {
  if (!visibleBarbers.some((barber) => barber.id === barberId)) return;
  activeBarberId = barberId;
  await loadActiveScheduleFromCache();
  scheduleRender();
  updateSyncStatus();
}

/* ═════════════════════════════════════════
   LEGACY DATA MIGRATION
   Only the owner's first authenticated device migrates the old shared local blob.
   Existing slot generation and displayed times are not altered.
   ═════════════════════════════════════════ */
async function readLegacyAppointments() {
  let legacy = {};
  try {
    legacy = (await dbGet(db, RECORD_KEY)) || {};
  } catch (_) {}
  if (!legacy || !Object.keys(legacy).length) {
    try {
      legacy = JSON.parse(localStorage.getItem("papounidis_appointments_v1")) || {};
    } catch (_) {
      legacy = {};
    }
  }
  return legacy;
}

async function migrateLegacyOwnerAppointments() {
  if (!isOwner || !assignedBarberId) return;
  const marker = await dbGet(db, legacyMigrationKey(assignedBarberId));
  if (marker) return;

  const legacy = await readLegacyAppointments();
  const entries = [];
  const now = nowISO();

  Object.entries(legacy || {}).forEach(([dateISO, slots]) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO) || !slots || typeof slots !== "object") return;
    Object.entries(slots).forEach(([time, booking]) => {
      if (!booking || !String(booking.name || "").trim()) return;
      entries.push({
        id: makeUUID(),
        barber_id: assignedBarberId,
        appointment_date: dateISO,
        appointment_time: normalizeTime(time),
        customer_name: String(booking.name).trim(),
        phone: String(booking.phone || "").trim(),
        created_by: authUser.id,
        created_at: now,
        updated_at: now,
        deleted_at: null,
      });
    });
  });

  if (entries.length) {
    const current = await getBarberRecords(assignedBarberId);
    const existingSlots = new Set(
      current.filter((row) => !row.deleted_at).map((row) => `${row.appointment_date}|${normalizeTime(row.appointment_time)}`),
    );
    const queue = await getOutbox();
    const added = [];
    entries.forEach((entry) => {
      const key = `${entry.appointment_date}|${entry.appointment_time}`;
      if (existingSlots.has(key)) return;
      existingSlots.add(key);
      current.push(entry);
      queue.push({ opId: makeUUID(), type: "insert", barberId: assignedBarberId, record: entry, queuedAt: now });
      added.push(entry);
    });
    await saveBarberRecords(assignedBarberId, current);
    await saveOutbox(queue);
    if (added.length) console.info(`Queued ${added.length} legacy owner appointments for cloud migration.`);
  }

  await dbPut(db, legacyMigrationKey(assignedBarberId), { completedAt: now, importedCount: entries.length });
}

/* ═════════════════════════════════════════
   LOCAL CACHE AND OUTBOX
   ═════════════════════════════════════════ */
async function loadLocalSchedules() {
  for (const barberId of contextBarberIds()) {
    await getBarberRecords(barberId);
  }
  await loadActiveScheduleFromCache();
}

function contextBarberIds() {
  return (visibleBarbers || []).map((barber) => barber.id);
}

async function loadActiveScheduleFromCache() {
  currentRecords = await getBarberRecords(activeBarberId);
  rebuildVisibleAppointments();
}

async function enqueueInsert(record) {
  const queue = await getOutbox();
  queue.push({ opId: makeUUID(), type: "insert", barberId: record.barber_id, record, queuedAt: nowISO() });
  await saveOutbox(queue);
  await replaceCachedRecord(record);
}

async function enqueueUpdate(previousRecord, updatedRecord) {
  const queue = await getOutbox();
  const existing = queue.find((item) => item.record.id === updatedRecord.id);

  if (existing && existing.type === "insert") {
    existing.record = updatedRecord;
  } else if (existing && existing.type === "update") {
    existing.record = updatedRecord;
  } else {
    queue.push({
      opId: makeUUID(),
      type: "update",
      barberId: updatedRecord.barber_id,
      baseUpdatedAt: previousRecord.updated_at,
      record: updatedRecord,
      queuedAt: nowISO(),
    });
  }

  await saveOutbox(queue);
  await replaceCachedRecord(updatedRecord);
}

async function enqueueSoftDelete(previousRecord) {
  const deletedRecord = { ...previousRecord, deleted_at: nowISO(), updated_at: nowISO() };
  const queue = await getOutbox();
  const existing = queue.find((item) => item.record.id === deletedRecord.id);

  if (existing && existing.type === "insert") {
    // It has never reached the server; cancel the local create entirely.
    await saveOutbox(queue.filter((item) => item.opId !== existing.opId));
    await removeCachedRecord(deletedRecord.barber_id, deletedRecord.id);
    return null;
  }

  if (existing && existing.type === "update") {
    existing.record = deletedRecord;
  } else {
    queue.push({
      opId: makeUUID(),
      type: "update",
      barberId: deletedRecord.barber_id,
      baseUpdatedAt: previousRecord.updated_at,
      record: deletedRecord,
      queuedAt: nowISO(),
    });
  }

  await saveOutbox(queue);
  await replaceCachedRecord(deletedRecord);
  return deletedRecord;
}

async function removeOutboxItemAfterSuccess(snapshot, serverRecord) {
  const queue = await getOutbox();
  const current = queue.find((item) => item.opId === snapshot.opId);

  // The user may have deleted a not-yet-synced appointment while its INSERT
  // request was already in flight. Queue a compensating soft-delete.
  if (!current && snapshot.type === "insert") {
    const tombstone = { ...serverRecord, deleted_at: nowISO(), updated_at: nowISO() };
    queue.push({
      opId: makeUUID(),
      type: "update",
      barberId: tombstone.barber_id,
      baseUpdatedAt: serverRecord.updated_at,
      record: tombstone,
      queuedAt: nowISO(),
    });
    await saveOutbox(queue);
    await replaceCachedRecord(tombstone);
    return;
  }

  if (!current) return;

  // If the user edited the record while the request was in flight, retain the
  // newer local version as an update based on the server's new timestamp.
  if (current.record.updated_at !== snapshot.record.updated_at) {
    current.type = "update";
    current.baseUpdatedAt = serverRecord.updated_at;
    await saveOutbox(queue);
    await replaceCachedRecord(current.record);
    return;
  }

  await saveOutbox(queue.filter((item) => item.opId !== snapshot.opId));
}

async function recordSyncConflict(operation, reason) {
  const queue = await getOutbox();
  const current = queue.find((item) => item.opId === operation.opId);
  const preservedOperation = current || operation;
  const conflicts = await getConflicts();
  conflicts.push({
    conflictId: makeUUID(),
    reason,
    detectedAt: nowISO(),
    barberId: preservedOperation.barberId,
    attemptedRecord: preservedOperation.record,
  });
  await dbPut(db, CONFLICTS_KEY, conflicts);
  await saveOutbox(queue.filter((item) => item.opId !== operation.opId));
  if (Date.now() - lastConflictNoticeAt > 15000) {
    lastConflictNoticeAt = Date.now();
    alert(STRINGS[lang].syncConflict);
  }
}

function appointmentWritePayload(record) {
  return {
    id: record.id,
    barber_id: record.barber_id,
    appointment_date: record.appointment_date,
    appointment_time: `${normalizeTime(record.appointment_time)}:00`,
    customer_name: record.customer_name,
    phone: record.phone || null,
    deleted_at: record.deleted_at || null,
  };
}

function appointmentUpdatePayload(record) {
  return {
    barber_id: record.barber_id,
    appointment_date: record.appointment_date,
    appointment_time: `${normalizeTime(record.appointment_time)}:00`,
    customer_name: record.customer_name,
    phone: record.phone || null,
    deleted_at: record.deleted_at,
  };
}

/* ═════════════════════════════════════════
   CLOUD SYNCHRONIZATION
   ═════════════════════════════════════════ */
async function syncPendingChanges() {
  if (syncInProgress || !navigator.onLine || !authUser) return;
  syncInProgress = true;
  setSyncStatus(STRINGS[lang].syncing, "syncing");

  try {
    let queue = await getOutbox();
    for (const snapshot of [...queue]) {
      if (!navigator.onLine) break;
      let result;

      if (snapshot.type === "insert") {
        result = await supabaseClient
          .from("appointments")
          .insert(appointmentWritePayload(snapshot.record))
          .select("*")
          .single();
      } else {
        let request = supabaseClient
          .from("appointments")
          .update(appointmentUpdatePayload(snapshot.record))
          .eq("id", snapshot.record.id);
        if (snapshot.baseUpdatedAt) request = request.eq("updated_at", snapshot.baseUpdatedAt);
        result = await request.select("*").maybeSingle();
      }

      if (result.error) {
        if (result.error.code === "23505" && snapshot.type === "insert") {
          // A backup may be re-imported on a replacement device. If the same
          // appointment ID already exists, treat it as already synchronized.
          const existingById = await supabaseClient
            .from("appointments")
            .select("*")
            .eq("id", snapshot.record.id)
            .maybeSingle();
          if (!existingById.error && existingById.data) {
            const canonical = normalizeRecord(existingById.data);
            await replaceCachedRecord(canonical);
            await removeOutboxItemAfterSuccess(snapshot, canonical);
            continue;
          }
          await recordSyncConflict(snapshot, "The barber/time slot is already occupied by a different appointment.");
          continue;
        }
        if (result.error.code === "23505") {
          await recordSyncConflict(snapshot, "The barber/time slot is already occupied or the record ID exists.");
          continue;
        }
        if (!navigator.onLine || /fetch|network|timeout/i.test(result.error.message || "")) break;
        console.error("Appointment sync failed:", result.error);
        break;
      }

      if (!result.data) {
        await recordSyncConflict(snapshot, "The appointment was changed or removed on another device.");
        continue;
      }

      const serverRecord = normalizeRecord(result.data);
      await replaceCachedRecord(serverRecord);
      await removeOutboxItemAfterSuccess(snapshot, serverRecord);
    }
  } catch (error) {
    console.warn("Sync paused:", error);
  } finally {
    syncInProgress = false;
    updateSyncStatus();
  }
}

async function pullRemoteAppointments() {
  if (!navigator.onLine || !authUser) return;
  const barberIds = contextBarberIds();
  if (!barberIds.length) return;

  const pageSize = 1000;
  let offset = 0;
  let remoteRows = [];

  while (true) {
    const { data, error } = await supabaseClient
      .from("appointments")
      .select("*")
      .in("barber_id", barberIds)
      .order("appointment_date", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    remoteRows = remoteRows.concat(data || []);
    if (!data || data.length < pageSize) break;
    offset += pageSize;
  }

  const outbox = await getOutbox();
  for (const barberId of barberIds) {
    const remoteForBarber = remoteRows
      .filter((row) => row.barber_id === barberId)
      .map(normalizeRecord);
    const merged = new Map(remoteForBarber.map((row) => [row.id, row]));

    // Keep local pending operations visible until the server confirms them.
    outbox
      .filter((item) => item.barberId === barberId)
      .forEach((item) => merged.set(item.record.id, item.record));

    await saveBarberRecords(barberId, [...merged.values()]);
  }

  await loadActiveScheduleFromCache();
  scheduleRender();
}

async function synchronizeAll() {
  if (!navigator.onLine || !authUser) {
    updateSyncStatus();
    return false;
  }
  try {
    // Re-check device authorization after reconnecting. This prevents a revoked
    // employee device from continuing to use cached account access indefinitely.
    const { data: serverBarberId, error: authorizationError } =
      await supabaseClient.rpc("current_barber_id");
    if (authorizationError) throw authorizationError;

    if (!serverBarberId || serverBarberId !== assignedBarberId) {
      if (realtimeChannel) {
        await supabaseClient.removeChannel(realtimeChannel);
        realtimeChannel = null;
      }
      if (isOwner) {
        showAuthGate("choices", "This owner device is no longer authorized. Contact the developer.");
      } else {
        showAuthGate("employee", "This device needs a new activation code.");
      }
      return false;
    }

    await syncPendingChanges();
    await pullRemoteAppointments();
    updateSyncStatus();
    return true;
  } catch (error) {
    console.warn("Cloud refresh failed; local schedule remains available:", error);
    setSyncStatus(STRINGS[lang].offline, "offline");
    return false;
  }
}

function scheduleSync(delay = 350) {
  clearTimeout(syncDebounceTimer);
  syncDebounceTimer = setTimeout(() => void synchronizeAll(), delay);
}

function subscribeToRealtime() {
  if (!navigator.onLine || !authUser) return;
  if (realtimeChannel) supabaseClient.removeChannel(realtimeChannel);

  realtimeChannel = supabaseClient
    .channel(`papounidis-appointments-${authUser.id}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "appointments" },
      () => {
        // Refresh through RLS; each user only receives rows they are allowed to read.
        void pullRemoteAppointments().catch((error) => console.warn("Realtime refresh failed:", error));
      },
    )
    .subscribe((status) => {
      if (status === "SUBSCRIBED") updateSyncStatus();
    });
}

function setSyncStatus(message, state = "") {
  syncStatusEl.textContent = message;
  syncStatusEl.dataset.state = state;
}

async function updateSyncStatus() {
  if (!authUser) return;
  const queue = await getOutbox();
  const conflicts = await getConflicts();
  if (conflicts.length) {
    setSyncStatus(`${STRINGS[lang].conflict} (${conflicts.length})`, "conflict");
  } else if (!navigator.onLine) {
    setSyncStatus(`${STRINGS[lang].offline}${queue.length ? ` · ${queue.length}` : ""}`, "offline");
  } else if (queue.length) {
    setSyncStatus(`${STRINGS[lang].pending} (${queue.length})`, "pending");
  } else {
    setSyncStatus(STRINGS[lang].synced, "synced");
  }
}

/* ─────────────────────────────────────────
   BACKUP EXPORT / IMPORT
   Version 2 includes all barber schedules visible to the current account.
   Version 1 (the original date -> time -> booking object) remains importable.
   ───────────────────────────────────────── */
async function triggerExport() {
  closeDrawer();
  const backupBarbers = [];

  for (const barber of visibleBarbers) {
    const records = await getBarberRecords(barber.id);
    backupBarbers.push({
      id: barber.id,
      display_name: barber.display_name,
      appointments: records.map((record) => ({ ...record })),
    });
  }

  const conflicts = (await getConflicts()).filter((item) =>
    isOwner || item.barberId === assignedBarberId,
  );
  const backup = {
    app: "Papounidis-Barbershop",
    backupVersion: 2,
    exportedAt: nowISO(),
    exportedBy: isOwner ? "owner" : "barber",
    barbers: backupBarbers,
    pendingChanges: (await getOutbox()).filter((item) =>
      isOwner || item.barberId === assignedBarberId,
    ),
    conflicts,
  };

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `papounidis-backup-${toLocalISODate(new Date())}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isValidDateISO(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

async function handleImport(file) {
  if (!file) return;
  closeDrawer();
  const reader = new FileReader();

  reader.onload = async (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      if (navigator.onLine) {
        try { await synchronizeAll(); } catch (_) {}
      }

      let importRows = [];
      if (parsed && parsed.backupVersion === 2 && Array.isArray(parsed.barbers)) {
        parsed.barbers.forEach((barber) => {
          if (!Array.isArray(barber.appointments)) return;
          barber.appointments.forEach((record) => importRows.push({ ...record, barber_id: record.barber_id || barber.id }));
        });
      } else if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        // Original backup format: { date: { time: { name, phone } } }.
        Object.entries(parsed).forEach(([date, slots]) => {
          if (!isValidDateISO(date) || !slots || typeof slots !== "object") return;
          Object.entries(slots).forEach(([time, booking]) => {
            importRows.push({
              id: makeUUID(),
              barber_id: activeBarberId,
              appointment_date: date,
              appointment_time: time,
              customer_name: booking?.name,
              phone: booking?.phone || "",
              deleted_at: null,
            });
          });
        });
      } else {
        throw new Error("Unsupported backup format.");
      }

      if (parsed && parsed.backupVersion === 2 && Array.isArray(parsed.conflicts)) {
        const existingConflicts = await getConflicts();
        const knownConflictIds = new Set(existingConflicts.map((item) => item.conflictId));
        parsed.conflicts.forEach((item) => {
          if (item && contextBarberIds().includes(item.barberId) && !knownConflictIds.has(item.conflictId)) {
            existingConflicts.push(item);
            knownConflictIds.add(item.conflictId);
          }
        });
        await dbPut(db, CONFLICTS_KEY, existingConflicts);
      }

      let imported = 0;
      let restored = 0;
      let skipped = 0;
      for (const raw of importRows) {
        const barberId = raw.barber_id || activeBarberId;
        if (!contextBarberIds().includes(barberId)) { skipped++; continue; }
        if (!isValidDateISO(raw.appointment_date) || !String(raw.customer_name || "").trim()) {
          skipped++;
          continue;
        }

        const time = normalizeTime(raw.appointment_time);
        if (!/^\d{2}:\d{2}$/.test(time)) { skipped++; continue; }

        const records = await getBarberRecords(barberId);
        const validId = raw.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw.id);
        const importedId = validId ? raw.id : makeUUID();
        const sameId = records.find((item) => item.id === importedId);

        // A delete in this app is a soft-delete tombstone, not a physical
        // removal. If a backup made BEFORE that deletion is imported later,
        // the same appointment ID will still exist locally/remotely with
        // deleted_at set. Restore that exact record instead of counting it
        // as a duplicate and silently skipping it.
        if (sameId) {
          const backupRecordIsActive = !raw.deleted_at;
          const cachedRecordIsDeleted = Boolean(sameId.deleted_at);

          if (cachedRecordIsDeleted && backupRecordIsActive) {
            const slotOccupiedByAnotherRecord = records.some((item) =>
              item.id !== sameId.id &&
              !item.deleted_at &&
              item.appointment_date === raw.appointment_date &&
              normalizeTime(item.appointment_time) === time,
            );

            if (slotOccupiedByAnotherRecord) {
              skipped++;
              continue;
            }

            const restoredRecord = {
              ...sameId,
              barber_id: barberId,
              appointment_date: raw.appointment_date,
              appointment_time: time,
              customer_name: String(raw.customer_name).trim().slice(0, 80),
              phone: String(raw.phone || "").trim().slice(0, 30),
              created_at: raw.created_at || sameId.created_at || nowISO(),
              updated_at: nowISO(),
              deleted_at: null,
            };

            // Queue an UPDATE against the existing tombstone. This preserves
            // the stable appointment ID and works whether the deletion has
            // already reached Supabase or is still pending locally.
            await enqueueUpdate(sameId, restoredRecord);
            restored++;
            continue;
          }

          // An active duplicate, or a tombstone also marked deleted in the
          // backup, is already represented and should not be reinserted.
          skipped++;
          continue;
        }

        const slotOccupied = !raw.deleted_at && records.some((item) =>
          !item.deleted_at && item.appointment_date === raw.appointment_date && normalizeTime(item.appointment_time) === time,
        );
        if (slotOccupied) { skipped++; continue; }

        const record = {
          id: importedId,
          barber_id: barberId,
          appointment_date: raw.appointment_date,
          appointment_time: time,
          customer_name: String(raw.customer_name).trim().slice(0, 80),
          phone: String(raw.phone || "").trim().slice(0, 30),
          created_by: authUser.id,
          created_at: raw.created_at || nowISO(),
          updated_at: nowISO(),
          deleted_at: raw.deleted_at || null,
        };
        records.push(record);
        await saveBarberRecords(barberId, records);
        const queue = await getOutbox();
        queue.push({ opId: makeUUID(), type: "insert", barberId, record, queuedAt: nowISO() });
        await saveOutbox(queue);
        imported++;
      }

      await loadActiveScheduleFromCache();
      scheduleRender();
      updateSyncStatus();
      if (navigator.onLine) scheduleSync(100);
      alert(
        `${STRINGS[lang].importSuccess}\n` +
        `${STRINGS[lang].importImported}: ${imported}\n` +
        `${STRINGS[lang].importRestored}: ${restored}\n` +
        `${STRINGS[lang].importSkipped}: ${skipped}`
      );
    } catch (error) {
      console.error("Backup import failed:", error);
      alert(`${STRINGS[lang].importInvalid}\n${error.message || ""}`);
    }
  };

  reader.onerror = () => alert(STRINGS[lang].importInvalid);
  reader.readAsText(file);
  importFileInput.value = "";
}

/* ─────────────────────────────────────────
   DRAWER OPEN / CLOSE
   ───────────────────────────────────────── */
function openDrawer() {
  drawer.classList.add("open");
  drawerOverlay.classList.add("open");
}
function closeDrawer() {
  drawer.classList.remove("open");
  drawerOverlay.classList.remove("open");
}
menuBtn.addEventListener("click", openDrawer);
drawerCloseBtn.addEventListener("click", closeDrawer);
drawerOverlay.addEventListener("click", closeDrawer);
exportBtn.addEventListener("click", () => void triggerExport());
importBtn.addEventListener("click", () => importFileInput.click());
importFileInput.addEventListener("change", (event) => void handleImport(event.target.files[0]));
signOutBtn.addEventListener("click", () => void ownerSignOut());

/* ─────────────────────────────────────────
   UTILITIES
   ───────────────────────────────────────── */
function toLocalISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHtml(value) {
  if (!value) return "";
  return String(value).replace(/[&<>"']/g, (match) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[match],
  );
}

function formatTimeForLocale(hm) {
  const [hh, mm] = hm.split(":").map(Number);
  return new Date(1970, 0, 1, hh % 24, mm).toLocaleTimeString(
    lang === "el" ? "el-GR" : "en-US",
    { hour: "numeric", minute: "2-digit" },
  );
}

/* ═════════════════════════════════════════
   VIEW SWITCHING — existing animations retained
   ═════════════════════════════════════════ */
function showSlotsView() {
  calendarSection.classList.add("anim-exit-left");
  setTimeout(() => {
    calendarSection.style.display = "none";
    calendarSection.classList.remove("anim-exit-left");
    slotsSection.style.display = "block";
    void slotsSection.offsetWidth;
    slotsSection.classList.remove("anim-enter-left", "anim-exit-right");
    slotsSection.classList.add("anim-enter-right");
  }, 280);
}

function showCalendarView() {
  slotsSection.classList.add("anim-exit-right");
  setTimeout(() => {
    slotsSection.style.display = "none";
    slotsSection.classList.remove("anim-exit-right");
    calendarSection.style.display = "block";
    void calendarSection.offsetWidth;
    calendarSection.classList.remove("anim-enter-right", "anim-exit-left");
    calendarSection.classList.add("anim-enter-left");
  }, 280);
}

/* ═════════════════════════════════════════
   STATS BAR — counts the currently selected barber's visible schedule
   ═════════════════════════════════════════ */
function renderStats() {
  const now = new Date();
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - (dayOfWeek - 1));
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  let weeklyCount = 0;
  let monthlyCount = 0;
  Object.entries(appointments).forEach(([dateISO, slots]) => {
    const parts = dateISO.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    const count = Object.keys(slots).length;
    if (date >= weekStart && date <= weekEnd) weeklyCount += count;
    if (date >= monthStart && date <= monthEnd) monthlyCount += count;
  });
  document.getElementById("weeklyCount").textContent = weeklyCount;
  document.getElementById("monthlyCount").textContent = monthlyCount;
}

/* ═════════════════════════════════════════
   CALENDAR — original behaviour retained
   ═════════════════════════════════════════ */
function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}
function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}
function formatMonthLabel(date) {
  return date.toLocaleString(lang === "el" ? "el-GR" : "en-US", {
    month: "long",
    year: "numeric",
  });
}
function renderWeekdays() {
  weekdayRow.innerHTML = "";
  STRINGS[lang].weekdays.forEach((dayName) => {
    const div = document.createElement("div");
    div.innerText = dayName;
    weekdayRow.appendChild(div);
  });
}
function renderCalendar() {
  renderStats();
  calendarGrid.innerHTML = "";
  monthLabel.textContent = formatMonthLabel(currentMonth);
  const start = startOfMonth(currentMonth);
  const end = endOfMonth(currentMonth);
  let startDow = start.getDay();
  if (startDow === 0) startDow = 7;
  const prevFill = startDow - 1;
  const totalDays = prevFill + end.getDate();
  const slots = Math.ceil(totalDays / 7) * 7;
  const firstShown = new Date(start);
  firstShown.setDate(start.getDate() - prevFill);
  const todayISO = toLocalISODate(new Date());

  for (let i = 0; i < slots; i++) {
    const date = new Date(firstShown);
    date.setDate(firstShown.getDate() + i);
    const iso = toLocalISODate(date);
    const dayEl = document.createElement("button");
    dayEl.className = "day";
    if (iso === todayISO) dayEl.classList.add("today");
    if (date.getMonth() !== currentMonth.getMonth()) dayEl.classList.add("inactive");
    if (iso === selectedDateISO) dayEl.classList.add("selected");
    dayEl.type = "button";
    dayEl.setAttribute("data-date", iso);
    dayEl.innerText = date.getDate();
    dayEl.addEventListener("click", (event) => {
      selectedDateISO = event.currentTarget.getAttribute("data-date");
      renderCalendar();
      renderSlots(selectedDateISO);
      showSlotsView();
    });
    calendarGrid.appendChild(dayEl);
  }
}

/* ═════════════════════════════════════════
   TIME SLOTS — deliberately unchanged from the supplied project
   ═════════════════════════════════════════ */
function generateTimes() {
  const slots = [];
  let h = 7,
    m = 0;
  while (true) {
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    if (h === 24 && m === 0) break;
    m += 20;
    if (m >= 60) {
      m = 0;
      h += 1;
    }
    if (h > 24) break;
  }
  return slots;
}
const TIMES = generateTimes();

function renderSlots(dateISO) {
  if (!dateISO) return;
  const parts = dateISO.split("-").map((part) => parseInt(part, 10));
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  selectedLabel.textContent = date.toLocaleDateString(
    lang === "el" ? "el-GR" : "en-US",
    { weekday: "short", month: "short", day: "numeric", year: "numeric" },
  );
  slotsContainer.innerHTML = "";
  const dayAppointments = appointments[dateISO] || {};

  TIMES.forEach((time) => {
    const button = document.createElement("button");
    button.className = "slot";
    button.setAttribute("data-time", time);
    const [hour, minute] = time.split(":").map(Number);
    const displayTime = new Date(1970, 0, 1, hour % 24, minute).toLocaleTimeString(
      lang === "el" ? "el-GR" : "en-US",
      { hour: "numeric", minute: "2-digit" },
    );
    if (dayAppointments[time]) {
      button.classList.add("booked", "slot-booked-highlight");
      button.innerHTML = `<div class="time">${displayTime}</div><div class="client">${escapeHtml(dayAppointments[time].name)}</div>`;
      button.disabled = false;
    } else {
      button.classList.add("free");
      button.innerHTML = `<div class="time">${displayTime}</div>`;
    }
    button.addEventListener("click", () => openModalForSlot(dateISO, time));
    slotsContainer.appendChild(button);
  });
}

/* ═════════════════════════════════════════
   BOOKING MODAL — local-first, cloud-synchronized
   ═════════════════════════════════════════ */
function openModalForSlot(date, time) {
  activeSlot = { date, time };
  const booking = (appointments[date] || {})[time] || null;
  inputName.value = booking ? booking.name : "";
  inputPhone.value = booking ? booking.phone : "";
  deleteBtn.style.display = booking ? "inline-block" : "none";
  modalTitle.innerText = `${STRINGS[lang].save} — ${formatTimeForLocale(time)}`;
  document.getElementById("lblClient").innerText = STRINGS[lang].clientName;
  document.getElementById("lblPhone").innerText = STRINGS[lang].phone;
  saveBtn.innerText = STRINGS[lang].save;
  cancelBtn.innerText = STRINGS[lang].cancel;
  deleteBtn.innerText = STRINGS[lang].delete;
  modal.setAttribute("aria-hidden", "false");
  modal.style.display = "flex";
  inputName.focus();
}

function closeModal() {
  modal.setAttribute("aria-hidden", "true");
  modal.style.display = "none";
  activeSlot = null;
}

saveBtn.addEventListener("click", async () => {
  if (!activeSlot || !activeBarberId || !authUser) return;
  const name = inputName.value.trim();
  const phone = inputPhone.value.trim();
  if (!name) {
    alert(STRINGS[lang].clientName + " is required");
    inputName.focus();
    return;
  }

  const existing = (appointments[activeSlot.date] || {})[activeSlot.time] || null;
  const records = await getBarberRecords(activeBarberId);
  const timestamp = nowISO();
  let record;

  if (existing) {
    const previous = records.find((item) => item.id === existing.id) || {
      id: existing.id,
      barber_id: activeBarberId,
      appointment_date: activeSlot.date,
      appointment_time: activeSlot.time,
      customer_name: existing.name,
      phone: existing.phone || "",
      created_by: authUser.id,
      created_at: existing.created_at || timestamp,
      updated_at: existing.updated_at || timestamp,
      deleted_at: null,
    };
    record = {
      ...previous,
      customer_name: name,
      phone,
      updated_at: timestamp,
      deleted_at: null,
    };
    await enqueueUpdate(previous, record);
  } else {
    record = {
      id: makeUUID(),
      barber_id: activeBarberId,
      appointment_date: activeSlot.date,
      appointment_time: activeSlot.time,
      customer_name: name,
      phone,
      created_by: authUser.id,
      created_at: timestamp,
      updated_at: timestamp,
      deleted_at: null,
    };
    await enqueueInsert(record);
  }

  await loadActiveScheduleFromCache();
  renderSlots(activeSlot.date);
  renderCalendar();
  const timeToFlash = activeSlot.time;
  closeModal();

  setTimeout(() => {
    const bookedSlot = slotsContainer.querySelector(`.slot.booked[data-time="${timeToFlash}"]`);
    if (bookedSlot) {
      bookedSlot.classList.add("flash-booked", "slot-booked-highlight");
      setTimeout(() => bookedSlot.classList.remove("flash-booked"), 700);
    }
  }, 50);

  updateSyncStatus();
  scheduleSync();
});

deleteBtn.addEventListener("click", async () => {
  if (!activeSlot || !confirm(STRINGS[lang].delete + "?")) return;
  const existing = (appointments[activeSlot.date] || {})[activeSlot.time];
  if (!existing) return;
  const records = await getBarberRecords(activeBarberId);
  const record = records.find((item) => item.id === existing.id);
  if (record) await enqueueSoftDelete(record);
  await loadActiveScheduleFromCache();
  renderSlots(activeSlot.date);
  renderCalendar();
  closeModal();
  updateSyncStatus();
  scheduleSync();
});

cancelBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) closeModal();
});

/* ═════════════════════════════════════════
   NAVIGATION LISTENERS — existing behaviour retained
   ═════════════════════════════════════════ */
prevMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1);
  renderCalendar();
});
nextMonthBtn.addEventListener("click", () => {
  currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1);
  renderCalendar();
});
backToCalendarBtn.addEventListener("click", showCalendarView);
barberSelect.addEventListener("change", (event) => void changeActiveBarber(event.target.value));

/* ═════════════════════════════════════════
   CLEAR / LANGUAGE
   ═════════════════════════════════════════ */
clearBtn.addEventListener("click", async () => {
  closeDrawer();
  if (!confirm(STRINGS[lang].clearConfirm)) return;
  const records = await getBarberRecords(activeBarberId);
  for (const record of records.filter((item) => !item.deleted_at)) {
    await enqueueSoftDelete(record);
  }
  await loadActiveScheduleFromCache();
  renderSlots(selectedDateISO);
  renderCalendar();
  updateSyncStatus();
  scheduleSync();
});

function applyLanguage() {
  appTitleEl.innerText = STRINGS[lang].appTitle;
  subtitleEl.innerText = STRINGS[lang].subtitle;
  langToggle.innerText = lang === "en" ? "Ελληνικά" : "English";
  backToCalendarBtn.innerHTML = `‹ <span>${STRINGS[lang].back}</span>`;
  document.querySelector(".drawer-title").textContent = STRINGS[lang].menu;
  document.querySelector("#exportBtn .drawer-item-label").textContent = STRINGS[lang].exportBackup;
  document.querySelector("#exportBtn .drawer-item-sub").textContent = STRINGS[lang].exportSub;
  document.querySelector("#importBtn .drawer-item-label").textContent = STRINGS[lang].importBackup;
  document.querySelector("#importBtn .drawer-item-sub").textContent = STRINGS[lang].importSub;
  document.querySelector("#clearBtn .drawer-item-label").textContent = STRINGS[lang].clearBookings;
  document.querySelector("#clearBtn .drawer-item-sub").textContent = STRINGS[lang].clearSub;
  signOutBtn.querySelector(".drawer-item-label").textContent = STRINGS[lang].signOut;
  renderWeekdays();
  applyAuthLanguage();
  updateSyncStatus();
}

langToggle.addEventListener("click", () => {
  lang = lang === "en" ? "el" : "en";
  localStorage.setItem(LANG_KEY, lang);
  applyLanguage();
  renderCalendar();
  renderSlots(selectedDateISO);
});

authLanguageBtn.addEventListener("click", () => {
  lang = lang === "en" ? "el" : "en";
  localStorage.setItem(LANG_KEY, lang);
  applyAuthLanguage();
});
document.getElementById("ownerChoiceBtn").addEventListener("click", () => showAuthGate("owner"));
document.getElementById("employeeChoiceBtn").addEventListener("click", () => void beginEmployeeFlow());
document.getElementById("ownerLoginSubmit").addEventListener("click", () => void ownerLogin());
document.getElementById("employeeActivateSubmit").addEventListener("click", () => void activateEmployeeDevice());
document.getElementById("ownerBackBtn").addEventListener("click", () => showAuthGate("choices"));
document.getElementById("employeeBackBtn").addEventListener("click", () => {
  // Keep the anonymous identity persisted; returning to the account chooser
  // does not revoke or discard the device's activation.
  showAuthGate("choices");
});
ownerPasswordInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") void ownerLogin();
});
activationCodeInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") void activateEmployeeDevice();
});

/* ─────────────────────────────────────────
   NETWORK / APP INITIALIZATION
   ───────────────────────────────────────── */
window.addEventListener("online", () => {
  updateSyncStatus();
  if (authUser) {
    void synchronizeAll().then((authorized) => {
      if (authorized) subscribeToRealtime();
    });
  }
});
window.addEventListener("offline", () => updateSyncStatus());

document.addEventListener("visibilitychange", () => {
  if (!document.hidden && navigator.onLine && authUser) void synchronizeAll();
});

async function init() {
  try {
    db = await openDB();
  } catch (error) {
    console.error("Could not open IndexedDB:", error);
    showAuthGate("choices", "Local storage is unavailable in this browser.");
    return;
  }

  applyAuthLanguage();
  applyLanguage();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js")
        .catch((error) => console.warn("Service Worker registration failed:", error));
    });
  }

  await restoreSessionOrShowGate();
}

void init();
