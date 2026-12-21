
function setupDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const tables = {
    Pengaturan: [
      ["Pengaturan", "Nilai"],
      ["NamaRental", "RENTAL PLAYSTATION"],
      ["LogoURL", ""],
      ["JumlahTV", "6"],
      ["MataUang", "Rp"],
      ["TarifPS3", "4000"],
      ["TarifPS4", "8000"]
    ],
    TV: [
      ["TV_ID", "NamaTV", "Status"],
      ["TV01", "TV 1", "TERSEDIA"],
      ["TV02", "TV 2", "TERSEDIA"],
      ["TV03", "TV 3", "TERSEDIA"],
      ["TV04", "TV 4", "TERSEDIA"],
      ["TV05", "TV 5", "TERSEDIA"],
      ["TV06", "TV 6", "TERSEDIA"]
    ],
    TransaksiSewa: [
      [
        "ID", "WaktuMulai", "WaktuSelesai", "TV_ID",
        "NamaTV", "NamaPenyewa", "Nominal",
        "DurasiMenit", "Status", "Catatan"
      ]
    ],
    Pengeluaran: [
      ["ID", "Tanggal", "Kategori", "Keterangan", "Nominal"]
    ],
    Member: [
      ["MemberID", "NamaMember", "NoHP", "TanggalDaftar", "Status"]
    ],
    IklanGame: [
      ["ID", "JudulGame", "URLGambar", "Aktif", "Urutan"]
    ]
  };

  Object.entries(tables).forEach(([nama, data]) => {
    let sheet = ss.getSheetByName(nama);

    if (!sheet) {
      sheet = ss.insertSheet(nama);
    }

    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, data.length, data[0].length)
        .setValues(data);
    }

    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, data[0].length)
      .setFontWeight("bold")
      .setBackground("#14213D")
      .setFontColor("#40F5FF");

    sheet.autoResizeColumns(1, data[0].length);
  });

  SpreadsheetApp.getUi().alert(
    "Database Rental PlayStation berhasil disiapkan!"
  );
}

function doGet(e) {
  // Permintaan dari GitHub Pages: layani fungsi backend sebagai JSONP.
  // Jika tidak ada parameter action, perilaku Web App lama tetap dipertahankan.
  const params = e && e.parameter ? e.parameter : {};
  if (params.action) {
    const handlers = {
      getDashboardData: getDashboardData,
      getAppData: getAppData,
      getMembers: getMembers,
      getMemberProgress: getMemberProgress,
      getMemberPublicData: getMemberPublicData,
      startRental: startRental,
      stopRental: stopRental,
      addMember: addMember,
      addGameAd: addGameAd,
      saveExpense: saveExpense,
      getRentalHistory: getRentalHistory,
      getFinancialReport: getFinancialReport,
      getOperationalNotes: getOperationalNotes,
      saveOperationalNotes: saveOperationalNotes
    };
    const callback = String(params.callback || "");
    if (!/^[A-Za-z_$][0-9A-Za-z_$]*$/.test(callback)) {
      return ContentService.createTextOutput("/* callback tidak valid */")
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }

    let response;
    try {
      const action = String(params.action);
      const handler = handlers[action];
      if (typeof handler !== "function") {
        throw new Error("Perintah API tidak dikenal: " + action);
      }
      const args = params.args ? JSON.parse(params.args) : [];
      if (!Array.isArray(args)) throw new Error("Format parameter API tidak valid.");
      response = { result: handler.apply(null, args) };
    } catch (err) {
      response = { error: err && err.message ? err.message : String(err) };
    }

    return ContentService.createTextOutput(callback + "(" + JSON.stringify(response) + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  // Akses Web App lama tetap tersedia jika dibutuhkan.
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("Rental PlayStation")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}




/**
 * Data ringan khusus dashboard TV.
 * Tidak memindai Google Drive atau memuat daftar gambar game.
 */
function getDashboardData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const settingSheet = ss.getSheetByName("Pengaturan");
  const tarifSheet = ss.getSheetByName("TarifPS");
  const tvSheet = ss.getSheetByName("TV");
  const rentSheet = ss.getSheetByName("TransaksiSewa");
  const psSheet = ss.getSheetByName("JenisPS");

  if (!settingSheet || !tarifSheet || !tvSheet || !rentSheet || !psSheet) {
    throw new Error("Ada sheet database yang belum tersedia. Periksa Pengaturan, TarifPS, TV, TransaksiSewa, dan JenisPS.");
  }

  const settingsRows = settingSheet.getLastRow()
    ? settingSheet.getRange(1, 1, settingSheet.getLastRow(), 2).getValues()
    : [];
  const settings = {};
  settingsRows.slice(1).forEach(row => settings[String(row[0] || "").trim()] = row[1]);

  const tarifRows = tarifSheet.getLastRow()
    ? tarifSheet.getRange(1, 1, tarifSheet.getLastRow(), 2).getValues()
    : [];
  const rates = {};
  tarifRows.slice(1).forEach(row => {
    const jenis = String(row[0] || "").trim().toUpperCase();
    const tarif = Number(row[1]);
    if (jenis && Number.isFinite(tarif) && tarif >= 0) rates[jenis] = tarif;
  });

  const tvLastRow = tvSheet.getLastRow();
  const tvLastCol = Math.max(tvSheet.getLastColumn(), 3);
  const tvData = tvLastRow ? tvSheet.getRange(1, 1, tvLastRow, tvLastCol).getValues() : [];
  const headers = tvData.length ? tvData[0].map(h => String(h).trim()) : [];
  const jenisIndex = headers.indexOf("JenisPS");

  const psLastRow = psSheet.getLastRow();
  const psLastCol = Math.max(psSheet.getLastColumn(), 5);
  const psRows = psLastRow ? psSheet.getRange(1, 1, psLastRow, psLastCol).getValues().slice(1) : [];
  const consoleTypes = psRows
    .filter(row => row[0] && row[1] && String(row[3]).toUpperCase() === "TRUE")
    .map(row => ({
      id: String(row[0]), name: String(row[1]),
      rate: Number(row[2]) || 0, order: Number(row[4]) || 999
    }))
    .sort((a, b) => a.order - b.order);

  const consoleNameById = {};
  consoleTypes.forEach(type => consoleNameById[String(type.id).trim().toUpperCase()] = type.name);

  // Dashboard cukup membaca header dan baris yang statusnya BERJALAN.
  const rentalHeaders = rentSheet.getRange(1, 1, 1, Math.max(1, rentSheet.getLastColumn())).getValues()[0].map(h => String(h).trim());
  const rentalConsoleIndex = rentalHeaders.indexOf("JenisPS");
  const activeRows = getActiveRentalRows_(rentSheet);

  // Buat indeks transaksi aktif sekali, bukan membaca seluruh riwayat.
  const activeByTv = {};
  activeRows.forEach(row => {
    const tvId = String(row[3] || "");
    if (tvId && String(row[8] || "").toUpperCase() === "BERJALAN" && !activeByTv[tvId]) {
      activeByTv[tvId] = row;
    }
  });

  const now = Date.now();
  const tvs = tvData.slice(1).filter(row => row[0]).map(row => {
    const tvId = row[0];
    const jenisPS = String(jenisIndex >= 0 ? row[jenisIndex] : "PS3").trim().toUpperCase() || "PS3";
    const base = {
      id: tvId, name: row[1], consoleType: jenisPS,
      consoleName: consoleNameById[jenisPS] || jenisPS, rate: rates[jenisPS] ?? 0
    };
    const active = activeByTv[String(tvId)];

    if (!active) return { ...base, status: "TERSEDIA", tenant: "", endTime: null, remaining: 0 };

    const activeConsoleId = rentalConsoleIndex >= 0 && active[rentalConsoleIndex]
      ? String(active[rentalConsoleIndex]).trim().toUpperCase() : jenisPS;
    const endTime = new Date(active[2]).getTime();
    const remaining = Math.max(0, Math.floor((endTime - now) / 1000));

    return {
      ...base, consoleType: activeConsoleId,
      consoleName: consoleNameById[activeConsoleId] || activeConsoleId,
      status: remaining > 0 ? "DIGUNAKAN" : "WAKTU HABIS",
      tenant: active[5], endTime, remaining
    };
  });

  return {
    name: settings.NamaRental || "RENTAL PLAYSTATION",
    logo: String(settings.LogoURL || "").trim() ||
      "https://drive.google.com/thumbnail?id=1TqKzjQlEi0M6ISULfkmAN4KDrGvzHs4U&sz=w500",
    tvs, rates, consoleTypes
  };
}

function getAppData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tvSheet = ss.getSheetByName("TV");
  const rentSheet = ss.getSheetByName("TransaksiSewa");
  const settingSheet = ss.getSheetByName("Pengaturan");
  const tarifSheet = ss.getSheetByName("TarifPS");

  const settingsRows = settingSheet.getDataRange().getValues();
  const settings = {};

  settingsRows.slice(1).forEach(row => {
    settings[row[0]] = row[1];
  });

  // Membaca tarif terbaru dari Spreadsheet
  const tarifRows = tarifSheet.getDataRange().getValues();
  const rates = {};

  tarifRows.slice(1).forEach(row => {
    const jenis = String(row[0] || "").trim().toUpperCase();
    const tarif = Number(row[1]);

    if (jenis && Number.isFinite(tarif) && tarif >= 0) {
      rates[jenis] = tarif;
    }
  });

  const tvData = tvSheet.getDataRange().getValues();
  const headers = tvData[0].map(h => String(h).trim());
  const jenisIndex = headers.indexOf("JenisPS");

  const tvRows = tvData.slice(1);
  const rentalHeaders = rentSheet.getRange(1, 1, 1, Math.max(1, rentSheet.getLastColumn())).getValues()[0].map(h => String(h).trim());
  const rentalConsoleIndex = rentalHeaders.indexOf("JenisPS");
  const activeRows = getActiveRentalRows_(rentSheet);
  const activeByTv = {};
  activeRows.forEach(row => {
    const tvId = String(row[3] || "");
    if (tvId && String(row[8] || "").toUpperCase() === "BERJALAN" && !activeByTv[tvId]) {
      activeByTv[tvId] = row;
    }
  });
  
const psSheet = ss.getSheetByName("JenisPS");

if (!psSheet) {
  throw new Error('Sheet "JenisPS" tidak ditemukan.');
}

const psRows = psSheet.getDataRange().getValues().slice(1);

const consoleTypes = psRows
  .filter(row =>
    row[0] &&
    row[1] &&
    String(row[3]).toUpperCase() === "TRUE"
  )
  .map(row => ({
    id: String(row[0]),
    name: String(row[1]),
    rate: Number(row[2]) || 0,
    order: Number(row[4]) || 999
  }))
  .sort((a, b) => a.order - b.order);

  const consoleNameById = {};
  consoleTypes.forEach(type => {
    consoleNameById[String(type.id).trim().toUpperCase()] = type.name;
  });

  const now = Date.now();

  const tvs = tvRows.map(tv => {
    const jenisPS = String(
      jenisIndex >= 0 ? tv[jenisIndex] : "PS3"
    ).trim().toUpperCase() || "PS3";

    const active = activeByTv[String(tv[0])];

    const base = {
      id: tv[0],
      name: tv[1],
      consoleType: jenisPS,
      consoleName: consoleNameById[jenisPS] || jenisPS,
      rate: rates[jenisPS] ?? 0
    };

    if (!active) {
      return {
        ...base,
        status: "TERSEDIA",
        tenant: "",
        endTime: null,
        remaining: 0
      };
    }

    // Gunakan jenis konsol dari transaksi yang sedang berjalan agar dashboard
    // menampilkan konsol yang benar pada TV tersebut.
    const activeConsoleId = rentalConsoleIndex >= 0 && active[rentalConsoleIndex]
      ? String(active[rentalConsoleIndex]).trim().toUpperCase()
      : jenisPS;
    const activeConsoleName = consoleNameById[activeConsoleId] || activeConsoleId;
    const endTime = new Date(active[2]).getTime();
    const remaining = Math.max(
      0, Math.floor((endTime - now) / 1000)
    );

    return {
      ...base,
      consoleType: activeConsoleId,
      consoleName: activeConsoleName,
      status: remaining > 0 ? "DIGUNAKAN" : "WAKTU HABIS",
      tenant: active[5],
      endTime: endTime,
      remaining: remaining
    };
  });

  // Cache daftar game selama 5 menit agar Drive tidak dipindai setiap buka dashboard.
  const folderId = String(settings.DriveFolderID || "").trim();
  let games = [];
  if (folderId) {
    const cache = CacheService.getScriptCache();
    const cacheKey = "aza_games_" + folderId;
    let cachedGames = null;
    try { cachedGames = cache.get(cacheKey); } catch (e) {}

    if (cachedGames) {
      try { games = JSON.parse(cachedGames) || []; } catch (e) { games = []; }
    } else {
      const folder = DriveApp.getFolderById(folderId);
      const iterator = folder.getFiles();
      const imageFiles = [];
      while (iterator.hasNext()) {
        const file = iterator.next();
        if (file.getMimeType().startsWith("image/")) imageFiles.push(file);
      }
      imageFiles.sort((a, b) => a.getName().localeCompare(b.getName()));
      games = imageFiles.map((file, index) => ({
        id: file.getId(),
        title: file.getName().replace(/\.[^.]+$/, ""),
        image: "https://drive.google.com/thumbnail?id=" + encodeURIComponent(file.getId()) + "&sz=w1600",
        order: index + 1
      }));
      try { cache.put(cacheKey, JSON.stringify(games), 300); } catch (e) {}
    }
  }

  return {
    name: settings.NamaRental || "RENTAL PLAYSTATION",
    logo: String(settings.LogoURL || "").trim() ||
      "https://drive.google.com/thumbnail?id=1TqKzjQlEi0M6ISULfkmAN4KDrGvzHs4U&sz=w500",
    tvs: tvs,
    games: games,
    rates: rates,
    consoleTypes: consoleTypes
  };
}



/**
 * Ambil hanya baris transaksi berstatus BERJALAN.
 * Riwayat transaksi lama tidak perlu dibaca untuk dashboard / validasi TV aktif.
 */
function getActiveRentalRows_(rentSheet) {
  const lastRow = rentSheet.getLastRow();
  const lastCol = rentSheet.getLastColumn();
  if (lastRow <= 1 || lastCol < 9) return [];

  const matches = rentSheet
    .getRange(2, 9, lastRow - 1, 1)
    .createTextFinder("BERJALAN")
    .matchEntireCell(true)
    .matchCase(false)
    .findAll();

  return matches.map(cell =>
    rentSheet.getRange(cell.getRow(), 1, 1, lastCol).getValues()[0]
  );
}

function startRental(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const tvSheet = ss.getSheetByName("TV");
  const rentSheet = ss.getSheetByName("TransaksiSewa");
  const psSheet = ss.getSheetByName("JenisPS");
  const memberSheet = ss.getSheetByName("Member");
  if (!tvSheet || !rentSheet || !psSheet) throw new Error('Pastikan sheet TV, TransaksiSewa, dan JenisPS tersedia.');

  let headers = rentSheet.getRange(1, 1, 1, Math.max(1, rentSheet.getLastColumn())).getValues()[0].map(String);
  ["MemberID", "JenisPS", "BonusMemberMenit", "BonusManualMenit"].forEach(header => {
    if (!headers.includes(header)) {
      const newCol = headers.length + 1;
      rentSheet.getRange(1, newCol).setValue(header);
      headers.push(header);
    }
  });

  const tvLastRow = tvSheet.getLastRow();
  const tvData = tvLastRow > 1 ? tvSheet.getRange(2, 1, tvLastRow - 1, Math.max(3, tvSheet.getLastColumn())).getValues() : [];
  const tv = tvData.find(r => String(r[0]) === String(data.tvId));
  if (!tv) throw new Error("TV tidak ditemukan.");
  const rents = getActiveRentalRows_(rentSheet);
  if (rents.some(r => String(r[3]) === String(data.tvId) && String(r[8]).toUpperCase() === "BERJALAN")) {
    throw new Error("TV ini masih memiliki transaksi berjalan.");
  }

  let tenant = String(data.tenant || "").trim();
  const duration = Number(data.duration);
  const manualBonusMinutes = Number(data.manualBonusMinutes || 0);
  const consoleId = String(data.consoleType || "").trim().toUpperCase();
  const memberId = String(data.memberId || "").trim();
  if (!consoleId) throw new Error("Silakan pilih jenis PlayStation.");
  if (!Number.isInteger(duration) || duration < 0 || duration > 720 || (duration !== 0 && duration % 30 !== 0)) {
    throw new Error("Durasi harus 0 menit (gratis) atau 30 menit sampai 12 jam dengan kelipatan 30 menit.");
  }
  if (!Number.isInteger(manualBonusMinutes) || manualBonusMinutes < 0 || manualBonusMinutes > 720) {
    throw new Error("Menit gratis manual harus berupa angka bulat dari 0 sampai 720 menit.");
  }

  const psLastRow = psSheet.getLastRow();
  const psRows = psLastRow > 1 ? psSheet.getRange(2, 1, psLastRow - 1, Math.max(5, psSheet.getLastColumn())).getValues() : [];
  const ps = psRows.find(row =>
    String(row[0]).trim().toUpperCase() === consoleId && String(row[3]).trim().toUpperCase() === "TRUE"
  );
  if (!ps) throw new Error("Jenis PS " + consoleId + " tidak ditemukan atau belum diaktifkan di sheet JenisPS.");
  const rate = Number(ps[2]);
  if (!Number.isFinite(rate) || rate < 0) throw new Error("Tarif untuk " + consoleId + " belum diatur dengan benar di sheet JenisPS.");

  let memberBonusMinutes = 0;
  if (memberId) {
    if (!memberSheet) throw new Error('Sheet "Member" belum tersedia. Jalankan setupDatabase().');
    const memberLastRow = memberSheet.getLastRow();
    const memberRows = memberLastRow > 1
      ? memberSheet.getRange(2, 1, memberLastRow - 1, Math.max(5, memberSheet.getLastColumn())).getValues()
      : [];
    const member = memberRows.find(r =>
      String(r[0]) === memberId && String(r[4] || "AKTIF").toUpperCase() === "AKTIF"
    );
    if (!member) throw new Error("Member tidak ditemukan atau sudah tidak aktif.");
    tenant = String(member[1] || "").trim();

    const memberIdx = headers.indexOf("MemberID");
    const typeIdx = headers.indexOf("JenisPS");
    const bonusIdx = headers.indexOf("BonusMemberMenit");
    let playedMinutes = 0;
    let redeemedMinutes = 0;
    const historyLastRow = rentSheet.getLastRow();
    const historyRows = historyLastRow > 1
      ? rentSheet.getRange(2, 1, historyLastRow - 1, rentSheet.getLastColumn()).getValues()
      : [];
    historyRows.forEach(r => {
      if (String(r[memberIdx]) === memberId && String(r[typeIdx]).toUpperCase() === consoleId) {
        playedMinutes += Math.max(0, Number(r[7]) || 0);
        redeemedMinutes += Math.max(0, Number(r[bonusIdx]) || 0);
      }
    });
    const earnedMinutes = Math.floor(playedMinutes / 600) * 60;
    memberBonusMinutes = Math.min(60, Math.max(0, earnedMinutes - redeemedMinutes));
  } else if (!tenant) {
    throw new Error("Nama penyewa wajib diisi.");
  }

  const price = Math.round(rate * duration / 60);
  const start = new Date();
  const totalDuration = duration + memberBonusMinutes + manualBonusMinutes;
  const end = new Date(start.getTime() + totalDuration * 60000);
  const id = "SEWA-" + Utilities.getUuid().slice(0, 8).toUpperCase();
  const baseRow = [id, start, end, tv[0], tv[1], tenant, price, duration, "BERJALAN",
    "Jenis PS: " + consoleId + (memberBonusMinutes ? " | Bonus member: " + memberBonusMinutes + " menit" : "") + (manualBonusMinutes ? " | Bonus manual: " + manualBonusMinutes + " menit" : "")];
  const values = new Array(headers.length).fill("");
  baseRow.forEach((v, i) => values[i] = v);
  values[headers.indexOf("MemberID")] = memberId;
  values[headers.indexOf("JenisPS")] = consoleId;
  values[headers.indexOf("BonusMemberMenit")] = memberBonusMinutes;
  values[headers.indexOf("BonusManualMenit")] = manualBonusMinutes;
  rentSheet.appendRow(values);

  return { success: true, tvId: String(data.tvId), endTime: end.getTime(),
    price, duration, bonusMinutes: memberBonusMinutes,
    manualBonusMinutes, totalDuration, consoleType: consoleId, rate, tenant };
}

function getMembers() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Member");
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues()
    .filter(r => r[0] && String(r[4] || "AKTIF").toUpperCase() === "AKTIF")
    .map(r => ({ id: String(r[0]), name: String(r[1] || ""), phone: String(r[2] || ""),
      joined: r[3] instanceof Date ? Utilities.formatDate(r[3], Session.getScriptTimeZone(), "dd/MM/yyyy") : String(r[3] || "") }));
}

function addMember(data) {
  const name = String(data && data.name || "").trim();
  const phone = String(data && data.phone || "").trim();
  if (!name) throw new Error("Nama member wajib diisi.");
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Member");
  if (!sheet) {
    sheet = ss.insertSheet("Member");
    sheet.appendRow(["MemberID", "NamaMember", "NoHP", "TanggalDaftar", "Status"]);
  }
  const duplicate = sheet.getDataRange().getValues().slice(1).some(r =>
    String(r[1] || "").trim().toLowerCase() === name.toLowerCase() &&
    String(r[4] || "AKTIF").toUpperCase() === "AKTIF");
  if (duplicate) throw new Error("Nama member tersebut sudah terdaftar.");
  const id = "MBR-" + Utilities.getUuid().slice(0, 8).toUpperCase();
  sheet.appendRow([id, name, phone, new Date(), "AKTIF"]);
  return { success: true };
}

function getMemberProgress() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const memberSheet = ss.getSheetByName("Member");
  const rentSheet = ss.getSheetByName("TransaksiSewa");
  if (!memberSheet || !rentSheet) return [];
  const members = memberSheet.getDataRange().getValues().slice(1);
  const rentals = rentSheet.getDataRange().getValues();
  const headers = rentals.length ? rentals[0].map(String) : [];
  const mi = headers.indexOf("MemberID"), ti = headers.indexOf("JenisPS"), bi = headers.indexOf("BonusMemberMenit");
  // Nama kategori diambil dari sheet JenisPS (kolom A = ID, kolom B = nama).
  const psSheet = ss.getSheetByName("JenisPS");
  const consoleNames = {};
  if (psSheet && psSheet.getLastRow() > 1) {
    psSheet.getRange(2, 1, psSheet.getLastRow() - 1, 2).getValues().forEach(r => {
      if (r[0]) consoleNames[String(r[0]).toUpperCase()] = String(r[1] || r[0]);
    });
  }
  const totals = {};
  rentals.slice(1).forEach(r => {
    const mid = String(r[mi] || ""), type = String(r[ti] || "").toUpperCase();
    if (!mid || !type) return;
    const key = mid + "|" + type;
    if (!totals[key]) totals[key] = { minutes: 0, redeemed: 0 };
    totals[key].minutes += Math.max(0, Number(r[7]) || 0);
    totals[key].redeemed += Math.max(0, Number(r[bi]) || 0);
  });
  return members.filter(m => m[0]).map(m => {
    const consoles = Object.keys(totals).filter(k => k.startsWith(String(m[0]) + "|")).map(k => {
      const typeId = k.split("|")[1];
      const t = totals[k];
      return { consoleId: typeId, consoleType: consoleNames[typeId] || typeId,
        totalMinutes: t.minutes,
        bonusAvailable: Math.max(0, Math.floor(t.minutes / 600) * 60 - t.redeemed) };
    }).sort((a, b) => a.consoleType.localeCompare(b.consoleType));
    const totalMinutes = consoles.reduce((sum, c) => sum + c.totalMinutes, 0);
    return { id: String(m[0]), name: String(m[1] || ""), phone: String(m[2] || ""),
      totalMinutes, consoles };
  });
}


// Endpoint baca-saja untuk halaman cek jam member publik berdasarkan ID.
// Tidak mengirim daftar member lain dan tidak menyediakan operasi perubahan data.
function getMemberPublicData(memberId) {
  const id = String(memberId || "").trim().toUpperCase();
  if (!id) throw new Error("Masukkan ID member.");
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const memberSheet = ss.getSheetByName("Member");
  const rentSheet = ss.getSheetByName("TransaksiSewa");
  if (!memberSheet || !rentSheet) throw new Error("Data member belum tersedia.");

  const memberRows = memberSheet.getLastRow() > 1
    ? memberSheet.getRange(2, 1, memberSheet.getLastRow() - 1, Math.max(5, memberSheet.getLastColumn())).getValues()
    : [];
  const member = memberRows.find(r => String(r[0] || "").trim().toUpperCase() === id &&
    String(r[4] || "AKTIF").trim().toUpperCase() === "AKTIF");
  if (!member) throw new Error("ID member tidak ditemukan atau sudah tidak aktif.");

  const rows = rentSheet.getDataRange().getValues();
  const headers = rows.length ? rows[0].map(String) : [];
  const memberIdx = headers.indexOf("MemberID");
  const typeIdx = headers.indexOf("JenisPS");
  const bonusIdx = headers.indexOf("BonusMemberMenit");
  if (memberIdx < 0 || typeIdx < 0) {
    return { id: String(member[0]), name: String(member[1] || ""), totalMinutes: 0, consoles: [] };
  }

  const psSheet = ss.getSheetByName("JenisPS");
  const consoleNames = {};
  if (psSheet && psSheet.getLastRow() > 1) {
    psSheet.getRange(2, 1, psSheet.getLastRow() - 1, 2).getValues().forEach(r => {
      if (r[0]) consoleNames[String(r[0]).trim().toUpperCase()] = String(r[1] || r[0]);
    });
  }

  const totals = {};
  rows.slice(1).forEach(r => {
    if (String(r[memberIdx] || "").trim().toUpperCase() !== id) return;
    const typeId = String(r[typeIdx] || "").trim().toUpperCase();
    if (!typeId) return;
    if (!totals[typeId]) totals[typeId] = { minutes: 0, redeemed: 0 };
    // DurasiMenit (kolom H) adalah durasi berbayar; bonus tidak dihitung sebagai jam akumulasi.
    totals[typeId].minutes += Math.max(0, Number(r[7]) || 0);
    if (bonusIdx >= 0) totals[typeId].redeemed += Math.max(0, Number(r[bonusIdx]) || 0);
  });

  const consoles = Object.keys(totals).map(typeId => {
    const t = totals[typeId];
    const earnedCount = Math.floor(t.minutes / 600);
    const earnedMinutes = earnedCount * 60;
    const availableMinutes = Math.max(0, earnedMinutes - t.redeemed);
    const usedCount = Math.min(earnedCount, Math.floor(t.redeemed / 60));
    const availableCount = Math.floor(availableMinutes / 60);
    let bonusStatus = "Belum mendapatkan bonus";
    if (availableCount > 0) bonusStatus = "Bonus tersedia";
    else if (usedCount > 0) bonusStatus = "Bonus sudah digunakan";
    return {
      consoleId: typeId,
      consoleType: consoleNames[typeId] || typeId,
      totalMinutes: t.minutes,
      bonusEarnedCount: earnedCount,
      bonusUsedCount: usedCount,
      bonusAvailableCount: availableCount,
      bonusAvailableMinutes: availableMinutes,
      bonusStatus: bonusStatus
    };
  }).sort((a, b) => a.consoleType.localeCompare(b.consoleType));

  return {
    id: String(member[0]),
    name: String(member[1] || ""),
    totalMinutes: consoles.reduce((sum, c) => sum + c.totalMinutes, 0),
    consoles: consoles
  };
}

function stopRental(tvId) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName("TransaksiSewa");
  const rows = sheet.getDataRange().getValues();

  for (let i = rows.length - 1; i >= 1; i--) {
    if (String(rows[i][3]) === String(tvId) &&
        String(rows[i][8]).toUpperCase() === "BERJALAN") {
      sheet.getRange(i + 1, 9).setValue("SELESAI");
      sheet.getRange(i + 1, 3).setValue(new Date());
      return { success: true };
    }
  }

  throw new Error("Tidak ada sewa berjalan untuk TV ini.");
}

function addGameAd(data) {
  if (!data.title || !data.image) {
    throw new Error("Judul game dan URL gambar wajib diisi.");
  }

  if (!/^https?:\/\/\S+/i.test(data.image)) {
    throw new Error("URL gambar harus diawali http:// atau https://");
  }

  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName("IklanGame");

  const id = "GAME-" + Utilities.getUuid().slice(0, 8).toUpperCase();
  sheet.appendRow([id, data.title, data.image, true, sheet.getLastRow()]);
  return { success: true };
}


function saveExpense(data) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName("Pengeluaran");

  const amount = Number(data.amount);

  if (!data.date || !data.category || !data.description ||
      !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Lengkapi semua data pengeluaran dengan benar.");
  }

  const parts = data.date.split("-").map(Number);
  const date = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);

  sheet.appendRow([
    "OUT-" + Utilities.getUuid().slice(0, 8).toUpperCase(),
    date,
    data.category,
    data.description,
    amount
  ]);

  return { success: true };
}

function getRentalHistory() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet()
    .getSheetByName("TransaksiSewa");

  const rows = sheet.getDataRange().getValues();

  return rows.slice(1).reverse().slice(0, 100).map(r => ({
    id: r[0],
    start: r[1] instanceof Date
      ? Utilities.formatDate(r[1], Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm")
      : String(r[1] || ""),
    tv: String(r[4] || r[3] || ""),
    tenant: String(r[5] || ""),
    price: Number(r[6] || 0),
    duration: Number(r[7] || 0),
    status: String(r[8] || "")
  }));
}

function getFinancialReport(filters) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const rentSheet = ss.getSheetByName("TransaksiSewa");
  const expenseSheet = ss.getSheetByName("Pengeluaran");

  const start = filters.start
    ? new Date(filters.start + "T00:00:00")
    : new Date(2000, 0, 1);

  const end = filters.end
    ? new Date(filters.end + "T23:59:59.999")
    : new Date(2999, 11, 31);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || start > end) {
    throw new Error("Rentang tanggal laporan tidak valid.");
  }

  const tvFilter = String(filters.tv || "");
  const rentalRows = rentSheet.getDataRange().getValues().slice(1);
  const expenseRows = expenseSheet.getDataRange().getValues().slice(1);

  const rentals = rentalRows.filter(r => {
    const date = r[1] instanceof Date ? r[1] : new Date(r[1]);
    return !isNaN(date.getTime()) &&
      date >= start && date <= end &&
      (!tvFilter || String(r[3]) === tvFilter);
  });

  const expenses = expenseRows.filter(r => {
    const date = r[1] instanceof Date ? r[1] : new Date(r[1]);
    return !isNaN(date.getTime()) && date >= start && date <= end;
  });

  const income = rentals.reduce((sum, r) => sum + Number(r[6] || 0), 0);
  const expense = expenses.reduce((sum, r) => sum + Number(r[4] || 0), 0);

  return {
    income: income,
    expense: expense,
    balance: income - expense,
    rentalCount: rentals.length,
    expenseCount: expenses.length,
    rentals: rentals.map(r => ({
      date: r[1] instanceof Date
        ? Utilities.formatDate(r[1], Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm")
        : String(r[1] || ""),
      tv: String(r[4] || r[3] || ""),
      tenant: String(r[5] || ""),
      price: Number(r[6] || 0),
      status: String(r[8] || "")
    })),
    expenses: expenses.map(r => ({
      date: r[1] instanceof Date
        ? Utilities.formatDate(r[1], Session.getScriptTimeZone(), "dd/MM/yyyy")
        : String(r[1] || ""),
      category: String(r[2] || ""),
      description: String(r[3] || ""),
      amount: Number(r[4] || 0)
    }))
  };
}


// CATATAN OPERASIONAL NGEGAME AZA
// Disimpan di Script Properties agar tetap tersedia setelah aplikasi ditutup.
function getOperationalNotes() {
  const props = PropertiesService.getScriptProperties();
  const saved = props.getProperty('NGEGAME_OPERATIONAL_NOTES');
  if (saved) {
    try {
      const data = JSON.parse(saved);
      return {
        remaining: Array.isArray(data.remaining) ? data.remaining : [],
        booking: Array.isArray(data.booking) ? data.booking : [],
        unpaid: Array.isArray(data.unpaid) ? data.unpaid : []
      };
    } catch (err) {
      throw new Error('Data catatan operasional tidak dapat dibaca.');
    }
  }

  // Data awal sesuai catatan yang diberikan.
  const initial = {
    remaining: [
      {name:'Saka',console:'PS3',time:'3 jam'},
      {name:'Hud',console:'PS3',time:'1 jam 30 menit'},
      {name:'Alif',console:'PS3',time:'20 menit'},
      {name:'Apan',console:'PS3',time:'20 menit'},
      {name:'Daniel',console:'PS3',time:'30 menit'},
      {name:'Bijang Opang',console:'PS3',time:'1 jam'},
      {name:'Saka',console:'PS3',time:'18 menit'},
      {name:'Adit',console:'PS3',time:'35 menit'},
      {name:'Aisyah',console:'PS3',time:'35 menit'},
      {name:'Alif',console:'PS3',time:'38 menit'},
      {name:'Aca',console:'PS3',time:'24 menit'},
      {name:'Andra',console:'PS4',time:'30 menit'},
      {name:'Ipat',console:'PS4',time:'30 menit'},
      {name:'Aqilla',console:'NS',time:'30 menit'},
      {name:'Lisy',console:'NS',time:'45 menit'},
      {name:'Dio',console:'NS',time:'25 menit'},
      {name:'Arnold',console:'NS',time:'15 menit'}
    ],
    booking: [],
    unpaid: []
  };
  props.setProperty('NGEGAME_OPERATIONAL_NOTES', JSON.stringify(initial));
  return initial;
}

function saveOperationalNotes(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Data catatan tidak valid.');
  }
  const clean = {
    remaining: Array.isArray(data.remaining) ? data.remaining : [],
    booking: Array.isArray(data.booking) ? data.booking : [],
    unpaid: Array.isArray(data.unpaid) ? data.unpaid : []
  };
  const json = JSON.stringify(clean);
  if (json.length > 45000) throw new Error('Catatan terlalu besar untuk disimpan.');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    PropertiesService.getScriptProperties().setProperty('NGEGAME_OPERATIONAL_NOTES', json);
  } finally {
    lock.releaseLock();
  }
  return clean;
}
