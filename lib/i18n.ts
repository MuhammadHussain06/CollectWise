import type { UserError } from "./errors";

export type Lang = "en" | "ms";
export const LANG_COOKIE = "cw-lang";
export const DEFAULT_LANG: Lang = "en";

export function parseLang(value: string | undefined | null): Lang {
  return value === "ms" ? "ms" : DEFAULT_LANG;
}

export const LOCALE: Record<Lang, string> = { en: "en-MY", ms: "ms-MY" };

const en = {
  place: "Desa Mentari, Block 2",
  skipToContent: "Skip to main content",
  language: "Language",
  footer: "CollectWise waste collection pilot · Desa Mentari, Block 2",

  homeTitle: "Waste collection, Block 2",
  homeIntro: "Choose what you want to do.",
  collectorCardTitle: "I am a collector",
  collectorCardText: "Mark the floors you have collected today.",
  jmbCardTitle: "I am from the JMB",
  jmbCardText: "See today's progress, missed collection reports and the schedule.",
  residentsTitle: "Residents",
  residentsText:
    "You do not need this app. You will get an SMS before your floor is collected. If your floor was missed, reply to that SMS.",

  checkinTitle: "Collector check-in",
  whoAreYou: "Who are you?",
  tapYourName: "Tap your name.",
  changeName: "Not you? Change name",
  tapFloor: "Tap a floor when you have collected it.",
  todayIs: "Today",
  progress: "{done} of {total} floors collected",
  notYet: "Not collected yet",
  collectedAt: "Collected at {time}",
  cancelled: "Cancelled",
  noCollectors: "No collectors are set up yet. Ask the JMB to add you.",
  noFloorsToday: "No floors are scheduled for collection today.",
  markedCollected: "{floor} is marked as collected.",
  undo: "Undo",
  undoSeconds: "Undo ({seconds})",
  undone: "Undone. {floor} is back to not collected.",
  saving: "Saving…",

  pinTitle: "Enter the collector PIN",
  pinHint: "Ask the JMB for the PIN. You only need to enter it once on this phone.",
  pinLabel: "Collector PIN",
  continue: "Continue",
  wrongPin: "That PIN is not correct. Try again.",
  pinRequired: "Please enter the collector PIN.",

  dashboardTitle: "JMB dashboard",
  signInTitle: "Sign in",
  signInHint: "Ask the project team for the dashboard password.",
  passwordLabel: "Dashboard password",
  signIn: "Sign in",
  signOut: "Sign out",
  wrongPassword: "That password is not correct. Try again.",
  tooManyAttempts: "Too many wrong attempts. Wait a minute and try again.",
  sessionExpired: "Your session has ended. Please sign in again.",

  floorsCollectedToday: "Floors collected today",
  openReports: "Open reports",
  activeUsers: "Active users",
  of: "of",

  todaysFloors: "Today's floors",
  floor: "Floor",
  time: "Time",
  status: "Status",
  markNotCollected: "Mark as not collected",
  confirmNotCollected: "Mark {floor} as not collected?",
  noScheduleToday: "No collections are scheduled today. Add them in the schedule below.",

  reportsTitle: "Missed collection reports",
  noReports: "No open reports.",
  reportedBy: "From {name}",
  reportedAt: "Reported {time}",
  floorUnknown: "Floor not known",
  noDetails: "No details given",
  notesOptional: "Notes (optional)",
  markResolved: "Mark as resolved",
  resolved: "Report marked as resolved.",

  scheduleTitle: "Collection schedule",
  scheduleIntro: "Add a time for each floor. Residents get an SMS before each collection.",
  showDate: "Show date",
  view: "View",
  addCollection: "Add a collection",
  chooseFloor: "Choose a floor",
  date: "Date",
  startTime: "Start time",
  endTimeOptional: "End time (optional)",
  save: "Save",
  saved: "Saved.",
  edit: "Edit",
  cancelCollection: "Cancel collection",
  confirmCancel: "Cancel this collection?",
  collectionCancelled: "Collection cancelled.",
  noSlots: "No collections on this date.",
  pastDate: "You cannot add or change collections for a past date.",
  noActiveFloors: "No floors are set up yet.",

  smsTitle: "Send an SMS to residents",
  smsIntro: "Use this for urgent changes, like a delayed collection. Each SMS counts towards the daily limit.",
  sendTo: "Send to",
  allResidents: "All residents",
  onlyTheseFloors: "Only these floors",
  message: "Message",
  sendSms: "Send SMS",
  confirmSend: "Send this SMS now?",
  sending: "Sending…",
  sendResult: "{sent} sent, {failed} failed.",

  reminderTitle: "Reminder timing",
  reminderLabel: "Send the reminder SMS this many minutes before collection",
  minutes: "minutes",

  loadError: "This page could not be loaded. Check your internet connection and try again.",
  tryAgain: "Try again",
  notFound: "Page not found",
  goHome: "Go to the home page",

  scheduleStatus: { SCHEDULED: "Scheduled", COMPLETED: "Collected", CANCELLED: "Cancelled" },
  reportStatus: { PENDING: "Waiting", IN_PROGRESS: "Being handled", RESOLVED: "Resolved", REJECTED: "Rejected" },
  reportCategory: {
    "Uncollected Garbage": "Rubbish not collected",
    "Overflowing Bin": "Bin overflowing",
    "Illegal Dumping": "Illegal dumping",
    "Damaged Bin": "Damaged bin",
    Other: "Other",
  },

  errors: {
    GENERIC: "Something went wrong. Please try again.",
    "Only active collectors can check in.": "Only active collectors can record a collection.",
    "This schedule is not open for check-in.": "This floor is already marked or was cancelled.",
    "This floor collection has already been checked in.": "This floor is already marked as collected.",
    "This check-in can no longer be undone.": "It is too late to undo this. Ask the JMB to correct it.",
    "This collection is not marked as collected.": "This floor is not marked as collected.",
    "Choose a valid collection date.": "Choose a valid date.",
    "Collection date cannot be in the past.": "The date cannot be in the past.",
    "Choose a valid collection time.": "Choose a valid time.",
    "Collection end time must follow the start time.": "The end time must be after the start time.",
    "Choose an active floor.": "Choose a floor from the list.",
    "Only scheduled collections can be changed.": "This collection can no longer be changed.",
    "Only scheduled collections can be cancelled.": "This collection can no longer be cancelled.",
    "Enter a message to send.": "Write a message to send.",
    "Choose all residents or selected floors.": "Choose who to send the SMS to.",
    "Choose at least one floor.": "Choose at least one floor.",
    "No active residents with phone numbers match that audience.": "No residents with phone numbers on those floors.",
    "Reminder lead time must be between 1 and 10080 minutes.": "Enter a number between 1 and 10080.",
    "Messages must be 1000 characters or fewer.": "The message must be 1000 characters or fewer.",
    "Resolution notes are too long.": "The notes are too long.",
    "Schedule notes are too long.": "The notes are too long.",
  } satisfies Record<UserError, string>,
};

export type Dict = typeof en;

const ms: Dict = {
  place: "Desa Mentari, Blok 2",
  skipToContent: "Langkau ke kandungan utama",
  language: "Bahasa",
  footer: "Projek rintis kutipan sampah CollectWise · Desa Mentari, Blok 2",

  homeTitle: "Kutipan sampah, Blok 2",
  homeIntro: "Pilih apa yang anda mahu lakukan.",
  collectorCardTitle: "Saya pengutip sampah",
  collectorCardText: "Tandakan tingkat yang telah anda kutip hari ini.",
  jmbCardTitle: "Saya dari JMB",
  jmbCardText: "Lihat kemajuan hari ini, aduan kutipan tertinggal dan jadual.",
  residentsTitle: "Penduduk",
  residentsText:
    "Anda tidak perlu menggunakan aplikasi ini. Anda akan menerima SMS sebelum tingkat anda dikutip. Jika tingkat anda tertinggal, balas SMS tersebut.",

  checkinTitle: "Rekod kutipan",
  whoAreYou: "Siapa anda?",
  tapYourName: "Tekan nama anda.",
  changeName: "Bukan anda? Tukar nama",
  tapFloor: "Tekan tingkat yang telah anda kutip.",
  todayIs: "Hari ini",
  progress: "{done} daripada {total} tingkat telah dikutip",
  notYet: "Belum dikutip",
  collectedAt: "Dikutip pada {time}",
  cancelled: "Dibatalkan",
  noCollectors: "Belum ada pengutip didaftarkan. Minta JMB menambah anda.",
  noFloorsToday: "Tiada tingkat dijadualkan untuk kutipan hari ini.",
  markedCollected: "{floor} ditanda sebagai sudah dikutip.",
  undo: "Batal",
  undoSeconds: "Batal ({seconds})",
  undone: "Dibatalkan. {floor} kembali kepada belum dikutip.",
  saving: "Menyimpan…",

  pinTitle: "Masukkan PIN pengutip",
  pinHint: "Minta PIN daripada JMB. Anda hanya perlu memasukkannya sekali pada telefon ini.",
  pinLabel: "PIN pengutip",
  continue: "Teruskan",
  wrongPin: "PIN tidak betul. Cuba lagi.",
  pinRequired: "Sila masukkan PIN pengutip.",

  dashboardTitle: "Papan pemuka JMB",
  signInTitle: "Log masuk",
  signInHint: "Minta kata laluan papan pemuka daripada pasukan projek.",
  passwordLabel: "Kata laluan papan pemuka",
  signIn: "Log masuk",
  signOut: "Log keluar",
  wrongPassword: "Kata laluan tidak betul. Cuba lagi.",
  tooManyAttempts: "Terlalu banyak cubaan salah. Tunggu seminit dan cuba lagi.",
  sessionExpired: "Sesi anda telah tamat. Sila log masuk semula.",

  floorsCollectedToday: "Tingkat dikutip hari ini",
  openReports: "Aduan belum selesai",
  activeUsers: "Pengguna aktif",
  of: "daripada",

  todaysFloors: "Tingkat hari ini",
  floor: "Tingkat",
  time: "Masa",
  status: "Status",
  markNotCollected: "Tanda belum dikutip",
  confirmNotCollected: "Tandakan {floor} sebagai belum dikutip?",
  noScheduleToday: "Tiada kutipan dijadualkan hari ini. Tambah dalam jadual di bawah.",

  reportsTitle: "Aduan kutipan tertinggal",
  noReports: "Tiada aduan belum selesai.",
  reportedBy: "Daripada {name}",
  reportedAt: "Dilaporkan {time}",
  floorUnknown: "Tingkat tidak diketahui",
  noDetails: "Tiada butiran",
  notesOptional: "Catatan (pilihan)",
  markResolved: "Tandakan selesai",
  resolved: "Aduan ditandakan selesai.",

  scheduleTitle: "Jadual kutipan",
  scheduleIntro: "Tambah masa bagi setiap tingkat. Penduduk akan menerima SMS sebelum setiap kutipan.",
  showDate: "Tunjuk tarikh",
  view: "Lihat",
  addCollection: "Tambah kutipan",
  chooseFloor: "Pilih tingkat",
  date: "Tarikh",
  startTime: "Masa mula",
  endTimeOptional: "Masa tamat (pilihan)",
  save: "Simpan",
  saved: "Disimpan.",
  edit: "Ubah",
  cancelCollection: "Batalkan kutipan",
  confirmCancel: "Batalkan kutipan ini?",
  collectionCancelled: "Kutipan dibatalkan.",
  noSlots: "Tiada kutipan pada tarikh ini.",
  pastDate: "Anda tidak boleh menambah atau mengubah kutipan bagi tarikh yang telah lepas.",
  noActiveFloors: "Belum ada tingkat didaftarkan.",

  smsTitle: "Hantar SMS kepada penduduk",
  smsIntro:
    "Gunakan untuk perubahan segera, seperti kutipan yang ditangguhkan. Setiap SMS dikira dalam had harian.",
  sendTo: "Hantar kepada",
  allResidents: "Semua penduduk",
  onlyTheseFloors: "Tingkat ini sahaja",
  message: "Mesej",
  sendSms: "Hantar SMS",
  confirmSend: "Hantar SMS ini sekarang?",
  sending: "Menghantar…",
  sendResult: "{sent} dihantar, {failed} gagal.",

  reminderTitle: "Masa peringatan",
  reminderLabel: "Hantar SMS peringatan berapa minit sebelum kutipan",
  minutes: "minit",

  loadError: "Halaman ini tidak dapat dimuatkan. Semak sambungan internet anda dan cuba lagi.",
  tryAgain: "Cuba lagi",
  notFound: "Halaman tidak dijumpai",
  goHome: "Pergi ke halaman utama",

  scheduleStatus: { SCHEDULED: "Dijadualkan", COMPLETED: "Dikutip", CANCELLED: "Dibatalkan" },
  reportStatus: { PENDING: "Menunggu", IN_PROGRESS: "Dalam tindakan", RESOLVED: "Selesai", REJECTED: "Ditolak" },
  reportCategory: {
    "Uncollected Garbage": "Sampah tidak dikutip",
    "Overflowing Bin": "Tong sampah melimpah",
    "Illegal Dumping": "Pembuangan haram",
    "Damaged Bin": "Tong sampah rosak",
    Other: "Lain-lain",
  },

  errors: {
    GENERIC: "Ada masalah. Sila cuba lagi.",
    "Only active collectors can check in.": "Hanya pengutip aktif boleh merekod kutipan.",
    "This schedule is not open for check-in.": "Tingkat ini sudah ditanda atau telah dibatalkan.",
    "This floor collection has already been checked in.": "Tingkat ini sudah ditanda sebagai dikutip.",
    "This check-in can no longer be undone.": "Sudah terlambat untuk membatalkan. Minta JMB membetulkannya.",
    "This collection is not marked as collected.": "Tingkat ini belum ditanda sebagai dikutip.",
    "Choose a valid collection date.": "Pilih tarikh yang sah.",
    "Collection date cannot be in the past.": "Tarikh tidak boleh pada masa lalu.",
    "Choose a valid collection time.": "Pilih masa yang sah.",
    "Collection end time must follow the start time.": "Masa tamat mesti selepas masa mula.",
    "Choose an active floor.": "Pilih tingkat daripada senarai.",
    "Only scheduled collections can be changed.": "Kutipan ini tidak lagi boleh diubah.",
    "Only scheduled collections can be cancelled.": "Kutipan ini tidak lagi boleh dibatalkan.",
    "Enter a message to send.": "Tulis mesej untuk dihantar.",
    "Choose all residents or selected floors.": "Pilih penerima SMS.",
    "Choose at least one floor.": "Pilih sekurang-kurangnya satu tingkat.",
    "No active residents with phone numbers match that audience.":
      "Tiada penduduk dengan nombor telefon di tingkat tersebut.",
    "Reminder lead time must be between 1 and 10080 minutes.": "Masukkan nombor antara 1 hingga 10080.",
    "Messages must be 1000 characters or fewer.": "Mesej mestilah tidak melebihi 1000 aksara.",
    "Resolution notes are too long.": "Catatan terlalu panjang.",
    "Schedule notes are too long.": "Catatan terlalu panjang.",
  },
};

export const DICTS: Record<Lang, Dict> = { en, ms };

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export function formatTime(value: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatDate(isoDate: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatDateTime(value: string, lang: Lang): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    timeZone: "Asia/Kuala_Lumpur",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}
