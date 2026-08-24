import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, BarChart3, Bell, Check, ChevronRight, Coffee, CreditCard,
  Globe2, Home, LayoutGrid, Menu as MenuIcon, Minus, Package, Plus,
  Printer, ReceiptText, Search, Settings, ShoppingCart, SlidersHorizontal,
  Store, Trash2, UserRound, WalletCards, X, Save, Edit3, Calculator, Banknote, QrCode,
  Clock3, RefreshCw, CircleAlert, Copy, RotateCcw, ArrowDownToLine, ArrowUpFromLine, LockKeyhole
} from "lucide-react";
import QRCode from "qrcode";
import { cloudEnabled, loadCloudState, saveCloudState, subscribeCloudState } from "./cloud.js";

const defaultProductImages = {
  coffee: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85",
  matcha: "https://images.unsplash.com/photo-1515823662972-da6a2e4d3002?auto=format&fit=crop&w=900&q=85",
  chocolate: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=85",
  lemonade: "https://images.unsplash.com/photo-1523677011781-c91d1bbe2f9e?auto=format&fit=crop&w=900&q=85",
  croissant: "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=85"
};

const initialProducts = [
  { id: 1, name: "Americano", category: "Coffee", price: 18000, imageUrl: defaultProductImages.coffee },
  { id: 2, name: "Latte", category: "Coffee", price: 22000, imageUrl: defaultProductImages.coffee },
  { id: 3, name: "Spanish Latte", category: "Coffee", price: 24000, imageUrl: defaultProductImages.coffee },
  { id: 4, name: "Cappuccino", category: "Coffee", price: 22000, imageUrl: defaultProductImages.coffee },
  { id: 5, name: "Caramel Latte", category: "Coffee", price: 24000, imageUrl: defaultProductImages.coffee },
  { id: 6, name: "Mocha", category: "Coffee", price: 24000, imageUrl: defaultProductImages.coffee },
  { id: 7, name: "Matcha Latte", category: "Non Coffee", price: 24000, imageUrl: defaultProductImages.matcha },
  { id: 8, name: "Chocolate", category: "Non Coffee", price: 22000, imageUrl: defaultProductImages.chocolate },
  { id: 9, name: "Lemonade", category: "Other", price: 18000, imageUrl: defaultProductImages.lemonade },
  { id: 10, name: "Croissant", category: "Food", price: 20000, imageUrl: defaultProductImages.croissant }
];

const initialIngredients = [
  { id: 1, name: "Coffee Beans", stock: 2000, unit: "g", min: 500, cost: 180 },
  { id: 2, name: "Fresh Milk", stock: 4200, unit: "ml", min: 1000, cost: 20 },
  { id: 3, name: "Palm Sugar", stock: 1200, unit: "ml", min: 300, cost: 25 },
  { id: 4, name: "Matcha Powder", stock: 380, unit: "g", min: 500, cost: 450 },
  { id: 5, name: "Cup 16oz", stock: 42, unit: "pcs", min: 50, cost: 1200 },
  { id: 6, name: "Cup 12oz", stock: 130, unit: "pcs", min: 50, cost: 1000 }
];

const initialRecipes = [
  { productId: 3, ingredients: [{ ingredientId: 1, qty: 18 }, { ingredientId: 2, qty: 150 }, { ingredientId: 3, qty: 20 }, { ingredientId: 5, qty: 1 }] },
  { productId: 2, ingredients: [{ ingredientId: 1, qty: 18 }, { ingredientId: 2, qty: 150 }, { ingredientId: 5, qty: 1 }] },
  { productId: 1, ingredients: [{ ingredientId: 1, qty: 18 }, { ingredientId: 5, qty: 1 }] }
];

const defaultAppSettings = {
  payment: { cash: true, qris: true, transfer: true },
  printer: { paper: "58mm", connection: "Bluetooth" },
  receipt: { thermal: true, digital: true, footer: "Thank you for your order!" },
  inventory: { weightUnit: "gram", liquidUnit: "ml", warningPercent: 20, defaultMargin: 60 },
  security: { pinHash: null },
  operations: { defaultCashStart: 200000 },
  appearance: { theme: "light" },
  cashier: { name: "Satyr" },
};

const mergeSettings = (incoming) => ({
  ...defaultAppSettings, ...(incoming || {}),
  payment: { ...defaultAppSettings.payment, ...(incoming?.payment || {}) },
  printer: { ...defaultAppSettings.printer, ...(incoming?.printer || {}) },
  receipt: { ...defaultAppSettings.receipt, ...(incoming?.receipt || {}) },
  inventory: { ...defaultAppSettings.inventory, ...(incoming?.inventory || {}) },
  security: { ...defaultAppSettings.security, ...(incoming?.security || {}) },
  operations: { ...defaultAppSettings.operations, ...(incoming?.operations || {}) },
  appearance: { ...defaultAppSettings.appearance, ...(incoming?.appearance || {}) },
  cashier: { ...defaultAppSettings.cashier, ...(incoming?.cashier || {}) },
});

const sha256 = async (value) => {
  if (globalThis.crypto?.subtle) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
  }
  return value;
};

const money = (n) => new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 0
}).format(n);

const localDateISO = (d = new Date()) => {
  const x = new Date(d);
  const offset = x.getTimezoneOffset();
  return new Date(x.getTime() - offset * 60000).toISOString().slice(0, 10);
};
const formatBusinessDate = (iso) => {
  if (!iso) return new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
  return new Date(`${iso}T00:00:00`).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
};
const uid = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const printTransaction = (transaction, businessSettings = {}, appSettings = {}, language = "ID") => {
  if (!transaction) return;
  const en = language === "EN";
  const rows = (transaction.items || []).map(i => `<tr><td>${escapeHtml(i.name)} × ${i.qty}<small>${escapeHtml(i.sugar || "")} • ${escapeHtml(i.ice || "")}${i.itemNote ? ` • ${escapeHtml(i.itemNote)}` : ""}</small></td><td>${money(i.price * i.qty)}</td></tr>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(transaction.id)}</title><style>body{font-family:Arial,sans-serif;width:58mm;margin:0 auto;padding:8px;font-size:12px;color:#111}h2{text-align:center;margin:0 0 6px;font-size:16px}p{text-align:center;margin:3px 0;color:#555}table{width:100%;border-collapse:collapse;margin-top:10px}td{padding:6px 0;border-top:1px dashed #bbb;vertical-align:top}td:last-child{text-align:right;font-weight:700}small{display:block;color:#666;margin-top:2px}.total{font-size:15px;font-weight:800;border-top:1px solid #111;margin-top:8px;padding-top:8px}.meta{margin-top:8px;border-top:1px dashed #bbb;padding-top:8px}.footer{text-align:center;margin-top:12px;color:#666}</style></head><body><h2>${escapeHtml(businessSettings.receiptName || businessSettings.name || "Street Coffee")}</h2><p>${escapeHtml(businessSettings.address || "")}</p><p>${escapeHtml(transaction.id)} • ${new Date(transaction.createdAt).toLocaleString(en ? "en-US" : "id-ID")}</p><p>${en ? "Cashier" : "Kasir"}: ${escapeHtml(transaction.cashierName || "-")}</p><table>${rows}</table><div class="total">${en ? "TOTAL" : "TOTAL"}: ${money(transaction.total || 0)}</div><div class="meta">${en ? "Payment" : "Pembayaran"}: ${escapeHtml(transaction.payment || "-")}${transaction.cashTendered ? `<br>${en ? "Cash received" : "Cash diterima"}: ${money(transaction.cashTendered)}<br>${en ? "Change" : "Kembalian"}: ${money(transaction.change || 0)}` : ""}${transaction.paymentNote ? `<br>${en ? "Note" : "Catatan"}: ${escapeHtml(transaction.paymentNote)}` : ""}</div><div class="footer">${escapeHtml(appSettings.receipt?.footer || "Thank you!")}</div><script>window.onload=()=>{window.print();setTimeout(()=>window.close(),500)}</script></body></html>`;
  const w = window.open("", "_blank", "width=420,height=700");
  if (!w) return alert("Izinkan pop-up browser untuk mencetak struk.");
  w.document.write(html); w.document.close();
};
const escapeHtml = (value) => String(value ?? "").replace(/[&<>\"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));

const translations = {
  ID: {
    home:"Home", order:"Order", menu:"Menu", report:"Laporan", settings:"Setelan", save:"Simpan", back:"Kembali", add:"Tambah", edit:"Edit",
    business:"Profil Bisnis", payment:"Pembayaran", printer:"Printer Thermal", receipt:"Struk", inventory:"Inventory & HPP", operations:"Operasional", security:"Security / PIN", language:"Bahasa",
    openShift:"Buka Shift", closeShift:"Tutup Shift", cashier:"Kasir", date:"Tanggal", openingCash:"Cash Awal", notes:"Catatan",
    dailyReport:"Laporan Harian", transactions:"Transaksi", totalSales:"Total Penjualan", expenses:"Pengeluaran", settlement:"Settlement", newReport:"Buka Laporan Baru",
    darkMode:"Dark Mode", english:"English", indonesia:"Bahasa Indonesia", lessSugar:"Less Sugar", normalSugar:"Normal Sugar", noSugar:"No Sugar", lessIce:"Less Ice", normalIce:"Normal Ice", noIce:"No Ice"
  },
  EN: {
    home:"Home", order:"Order", menu:"Menu", report:"Reports", settings:"Settings", save:"Save", back:"Back", add:"Add", edit:"Edit",
    business:"Business Profile", payment:"Payment", printer:"Thermal Printer", receipt:"Receipt", inventory:"Inventory & COGS", operations:"Operations", security:"Security / PIN", language:"Language",
    openShift:"Open Shift", closeShift:"Close Shift", cashier:"Cashier", date:"Date", openingCash:"Opening Cash", notes:"Notes",
    dailyReport:"Daily Report", transactions:"Transactions", totalSales:"Total Sales", expenses:"Expenses", settlement:"Settlement", newReport:"Open New Report",
    darkMode:"Dark Mode", english:"English", indonesia:"Bahasa Indonesia", lessSugar:"Less Sugar", normalSugar:"Normal Sugar", noSugar:"No Sugar", lessIce:"Less Ice", normalIce:"Normal Ice", noIce:"No Ice"
  }
};
const tr = (lang, key) => translations[lang]?.[key] || translations.ID[key] || key;

const defaultBusinessSettings = { name: "Street Coffee", receiptName: "Street Coffee", whatsapp: "", address: "", showNameOnReceipt: true };

const initialSales = [
  { day: "Mon", value: 820000 },
  { day: "Tue", value: 1100000 },
  { day: "Wed", value: 940000 },
  { day: "Thu", value: 1200000 },
  { day: "Fri", value: 1400000 },
  { day: "Sat", value: 1820000 },
  { day: "Sun", value: 1500000 }
];

export function App() {
  const [screen, setScreen] = useState("login");
  const [language, setLanguage] = useState(() => localStorage.getItem("arsPOS_language") || "ID");
  const [businessSettings, setBusinessSettings] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_businessSettings")) || defaultBusinessSettings; } catch { return defaultBusinessSettings; } });
  const [appSettings, setAppSettings] = useState(() => { try { return mergeSettings(JSON.parse(localStorage.getItem("arsPOS_appSettings"))); } catch { return defaultAppSettings; } });
  useEffect(() => localStorage.setItem("arsPOS_language", language), [language]);
  useEffect(() => localStorage.setItem("arsPOS_businessSettings", JSON.stringify(businessSettings)), [businessSettings]);
  useEffect(() => localStorage.setItem("arsPOS_appSettings", JSON.stringify(appSettings)), [appSettings]);
  useEffect(() => { document.documentElement.dataset.theme = appSettings.appearance?.theme || "light"; }, [appSettings.appearance?.theme]);
  useEffect(() => {
    const enMap = {
      "Setelan":"Settings","Pengaturan arsPOS":"arsPOS Settings","Laporan":"Reports","Report":"Reports","Buka Shift":"Open Shift","Tutup Shift":"Close Shift",
      "Kasir":"Cashier","Tanggal":"Date","Cash Awal":"Opening Cash","Simpan":"Save","Kembali":"Back","Tambah":"Add","Edit":"Edit","Hapus":"Delete",
      "Profil bisnis":"Business Profile","Profil Bisnis":"Business Profile","Nama bisnis":"Business name","Nama di receipt":"Receipt name","No. WhatsApp":"WhatsApp number","Alamat":"Address",
      "Metode pembayaran":"Payment methods","Pembayaran":"Payment","Pengaturan receipt":"Receipt settings","Printer thermal":"Thermal printer","Inventory & HPP":"Inventory & COGS","Operasional harian":"Daily operations","Operasional":"Operations",
      "Default cash awal":"Default opening cash","Nama kasir default":"Default cashier name","Tanggal kerja":"Business date","Pengeluaran Harian":"Daily expenses","Laporan Harian":"Daily Report","Penjualan per Hari":"Sales by Day",
      "Detail Transaksi":"Transaction Details","Cash Drawer Awal":"Opening Cash Drawer","Total Penjualan":"Total Sales","Total Transaksi":"Total Transactions","Penjualan":"Sales","Settlement":"Settlement",
      "Belum ada transaksi":"No transactions yet","Belum ada penjualan":"No sales yet","Tambah Bahan":"Add Ingredient","Stock & bahan":"Stock & ingredients","Bahan baru":"New ingredient","Nama bahan":"Ingredient name",
      "Stock awal":"Opening stock","Minimum stock":"Minimum stock","Cost / unit":"Cost / unit","SIMPAN STOCK MOVEMENT":"SAVE STOCK MOVEMENT","SIMPAN PENGELUARAN":"SAVE EXPENSE","Tambah produk":"Add product","Produk & harga":"Products & prices",
      "Nama produk":"Product name","Kategori":"Category","Harga jual":"Selling price","Foto produk":"Product photo","Buat pesanan":"Create order","Cari menu...":"Search menu...","Belum ada pesanan":"No items yet","Pilih menu untuk mulai.":"Choose a menu to start.",
      "Catatan pembayaran":"Payment note","Menunggu pembayaran":"Waiting for payment","Pembayaran diterima":"Payment received","Pembayaran gagal / expired":"Payment failed / expired","KONFIRMASI DITERIMA":"CONFIRM RECEIVED","CETAK STRUK":"PRINT RECEIPT",
      "Kasir:":"Cashier:","Cash diterima":"Cash received","Kembalian":"Change","Recipe & HPP disimpan":"Recipe & COGS saved","Bahan baru ditambahkan":"Ingredient added","Bahan diperbarui":"Ingredient updated","Bahan dihapus":"Ingredient deleted",
      "Recipe masih kosong":"Recipe is empty","Bahan & takaran":"Ingredients & quantities","Harga jual":"Selling price","Gross profit":"Gross profit","Margin":"Margin","Healthy margin":"Healthy margin","Review pricing / recipe":"Review pricing / recipe",
      "Dark mode":"Dark mode","Tampilan":"Appearance","Bahasa aplikasi":"App language","Bahasa Indonesia":"Indonesian","Gunakan Bahasa Indonesia di seluruh aplikasi.":"Use Indonesian throughout the application.",
      "Semua konfigurasi bisnis tanpa coding.":"All business configuration without coding.","Cash In / Out":"Cash In / Out","Riwayat Cash In / Cash Out":"Cash In / Cash Out History","Pergerakan kas disimpan":"Cash movement saved",
      "Cash In":"Cash In","Cash Out":"Cash Out","Restock / Waste":"Restock / Waste","Restock (+)":"Restock (+)","Waste / Rusak (-)":"Waste / Damaged (-)","Riwayat Transaksi":"Transaction History",
      "Sesuai":"MATCHED","Lebih / Over":"OVER","Kurang / Short":"SHORT","Cash Count Aktual":"Actual Cash Count","Catatan selisih":"Difference note","Buka laporan baru":"Open new report",
      "Penjualan, cash drawer, pengeluaran, transaksi, dan settlement dalam satu tempat.":"Sales, cash drawer, expenses, transactions, and settlement in one place.","Shift yang sudah di-settle":"Settled shifts",
      "Inventory Health":"Inventory Health","Stok rendah":"Low stock","OK":"OK","SIMPAN":"SAVE","SIMPAN PRODUK":"SAVE PRODUCT","SAVE RECIPE":"SAVE RECIPE","SAVE SETTINGS":"SAVE SETTINGS",
      "CLOUD OFFLINE":"CLOUD OFFLINE","LOGIN":"LOGIN","OPEN SHIFT":"OPEN SHIFT","NEW ORDER":"NEW ORDER","HOME":"HOME","CLOSE SHIFT":"CLOSE SHIFT",
      "Pembayaran Cash":"Cash payment","Transfer Bank":"Bank transfer","Buat QR & tunggu pembayaran":"Create QR & wait for payment","Buat VA & tunggu pembayaran":"Create VA & wait for payment",
      "QR dibuat setelah lanjut":"QR is generated after continuing","Order tetap PENDING sampai pembayaran dikonfirmasi.":"Order remains PENDING until payment is confirmed.",
      "Transfer / VA":"Transfer / VA","Nomor rekening/VA akan ditampilkan bila gateway aktif.":"Bank account/VA number appears when the gateway is active.",
      "Jangan serahkan pesanan sebagai lunas sebelum status berubah menjadi PAID.":"Do not mark the order paid until the status becomes PAID."
    };
    const dictionary = language === "EN" ? enMap : Object.fromEntries(Object.entries(enMap).map(([id,en]) => [en,id]));
    const apply=()=>{ const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); const nodes=[]; while(walker.nextNode()) nodes.push(walker.currentNode); nodes.forEach(node=>{ if(node.parentElement?.closest("script,style,input,textarea")) return; let v=node.nodeValue; Object.entries(dictionary).forEach(([a,b])=>{ if(v.trim()===a) v=b; }); if(v!==node.nodeValue) node.nodeValue=v; }); };
    apply();
    const attrMap = {"Cari menu...":"Search menu...", "Nama kasir":"Cashier name", "Contoh: 100000":"Example: 100000", "Nama customer / nomor referensi":"Customer name / reference number", "Nama pengirim / nomor referensi":"Sender name / reference number", "Catatan: less ice, extra hot, dll.":"Notes: less ice, extra hot, etc.", "Contoh 155000":"Example 155000", "Contoh: beli es / listrik":"Example: ice / electricity"};
    const attrs = language === "EN" ? attrMap : Object.fromEntries(Object.entries(attrMap).map(([id,en])=>[en,id]));
    document.querySelectorAll("input,textarea").forEach(el=>{ if(attrs[el.placeholder]) el.placeholder=attrs[el.placeholder]; });
    const observer=new MutationObserver(apply); observer.observe(document.body,{subtree:true,childList:true,characterData:true}); return ()=>observer.disconnect();
  }, [language]);
  const [pin, setPin] = useState("");
  const [shiftOpen, setShiftOpen] = useState(() => localStorage.getItem("arsPOS_shiftOpen") === "true");
  useEffect(() => localStorage.setItem("arsPOS_shiftOpen", String(shiftOpen)), [shiftOpen]);
  const [cashierName, setCashierName] = useState(() => localStorage.getItem("arsPOS_cashierName") || "Satyr");
  const [businessDate, setBusinessDate] = useState(() => localStorage.getItem("arsPOS_businessDate") || localDateISO());
  const [shiftOpenedAt, setShiftOpenedAt] = useState(() => localStorage.getItem("arsPOS_shiftOpenedAt") || "");
  const [shiftReports, setShiftReports] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_shiftReports")) || []; } catch { return []; } });
  useEffect(() => localStorage.setItem("arsPOS_cashierName", cashierName), [cashierName]);
  useEffect(() => localStorage.setItem("arsPOS_businessDate", businessDate), [businessDate]);
  useEffect(() => localStorage.setItem("arsPOS_shiftOpenedAt", shiftOpenedAt), [shiftOpenedAt]);
  useEffect(() => localStorage.setItem("arsPOS_shiftReports", JSON.stringify(shiftReports)), [shiftReports]);
  const [cashStart, setCashStart] = useState(() => Number(mergeSettings(JSON.parse(localStorage.getItem("arsPOS_appSettings") || "{}")).operations.defaultCashStart));
  const [cashActual, setCashActual] = useState("");
  const [cashCountNote, setCashCountNote] = useState("");
  const [products, setProducts] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_products")) || initialProducts; } catch { return initialProducts; } });
  const [ingredients, setIngredients] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_ingredients")) || initialIngredients; } catch { return initialIngredients; } });
  const [recipes, setRecipes] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_recipes")) || initialRecipes; } catch { return initialRecipes; } });
  const [transactions, setTransactions] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_transactions")) || []; } catch { return []; } });
  useEffect(() => localStorage.setItem("arsPOS_products", JSON.stringify(products)), [products]);
  useEffect(() => localStorage.setItem("arsPOS_ingredients", JSON.stringify(ingredients)), [ingredients]);
  useEffect(() => localStorage.setItem("arsPOS_recipes", JSON.stringify(recipes)), [recipes]);
  useEffect(() => localStorage.setItem("arsPOS_transactions", JSON.stringify(transactions)), [transactions]);
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [payment, setPayment] = useState("Cash");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const [paymentModal, setPaymentModal] = useState(null);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [cashTendered, setCashTendered] = useState("");
  const [transferBank, setTransferBank] = useState("bca");
  const [paymentNote, setPaymentNote] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [cashMovements, setCashMovements] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_cashMovements")) || []; } catch { return []; } });
  const [stockMovements, setStockMovements] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_stockMovements")) || []; } catch { return []; } });
  const [expenses, setExpenses] = useState(() => { try { return JSON.parse(localStorage.getItem("arsPOS_expenses")) || []; } catch { return []; } });
  useEffect(() => localStorage.setItem("arsPOS_expenses", JSON.stringify(expenses)), [expenses]);
  const [cloudReady, setCloudReady] = useState(!cloudEnabled);
  const [cloudHydrated, setCloudHydrated] = useState(!cloudEnabled);
  const [cloudError, setCloudError] = useState("");
  useEffect(() => localStorage.setItem("arsPOS_cashMovements", JSON.stringify(cashMovements)), [cashMovements]);
  useEffect(() => localStorage.setItem("arsPOS_stockMovements", JSON.stringify(stockMovements)), [stockMovements]);
  useEffect(() => {
    if (!cloudEnabled) return;
    let active = true;
    loadCloudState().then(state => {
      if (!active) return;
      if (state) {
        if (state.products) setProducts(state.products);
        if (state.ingredients) setIngredients(state.ingredients);
        if (state.recipes) setRecipes(state.recipes);
        if (state.transactions) setTransactions(state.transactions);
        if (state.cashMovements) setCashMovements(state.cashMovements);
        if (state.stockMovements) setStockMovements(state.stockMovements);
        if (state.businessSettings) setBusinessSettings(state.businessSettings);
        if (state.language) setLanguage(state.language);
        if (state.appSettings) {
          const nextSettings = mergeSettings(state.appSettings);
          setAppSettings(nextSettings);
          setCashStart(state.shiftOpen && state.cashStart != null ? Number(state.cashStart) : Number(nextSettings.operations.defaultCashStart));
        }
        if (state.shiftOpen != null) setShiftOpen(Boolean(state.shiftOpen));
        if (state.cashierName) setCashierName(state.cashierName);
        else if (state.appSettings?.cashier?.name) setCashierName(state.appSettings.cashier.name);
        setBusinessDate(state.shiftOpen && state.businessDate ? state.businessDate : localDateISO());
        if (state.shiftOpenedAt) setShiftOpenedAt(state.shiftOpenedAt);
        if (state.shiftReports) setShiftReports(state.shiftReports);
        if (state.expenses) setExpenses(state.expenses);
        if (Object.prototype.hasOwnProperty.call(state, "pendingPayment")) setPendingPayment(state.pendingPayment || null);
      }
      setCloudError("");
      setCloudReady(true);
      setCloudHydrated(true);
    }).catch((error) => { console.error("arsPOS cloud initialization failed", error); setCloudError(error?.message || "Cloud unavailable"); setCloudReady(true); setCloudHydrated(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!cloudEnabled || !cloudReady) return;
    return subscribeCloudState(state => {
      if (!state) return;
      if (state.products) setProducts(state.products);
      if (state.ingredients) setIngredients(state.ingredients);
      if (state.recipes) setRecipes(state.recipes);
      if (state.transactions) setTransactions(state.transactions);
      if (state.cashMovements) setCashMovements(state.cashMovements);
      if (state.stockMovements) setStockMovements(state.stockMovements);
      if (state.businessSettings) setBusinessSettings(state.businessSettings);
      if (state.appSettings) setAppSettings(mergeSettings(state.appSettings));
      if (state.language) setLanguage(state.language);
      if (state.cashStart != null) setCashStart(Number(state.cashStart));
      if (state.shiftOpen != null) setShiftOpen(Boolean(state.shiftOpen));
      if (state.cashierName) setCashierName(state.cashierName);
      if (state.shiftOpen && state.businessDate) setBusinessDate(state.businessDate);
      else setBusinessDate(localDateISO());
      if (state.shiftOpenedAt) setShiftOpenedAt(state.shiftOpenedAt);
      if (state.shiftReports) setShiftReports(state.shiftReports);
      if (state.expenses) setExpenses(state.expenses);
      if (Object.prototype.hasOwnProperty.call(state, "pendingPayment")) setPendingPayment(state.pendingPayment || null);
    });
  }, [cloudReady]);

  useEffect(() => {
    if (!cloudEnabled) return;
    if (!cloudReady || cloudError) return;
    const state = { products, ingredients, recipes, transactions, cashMovements, stockMovements, expenses, shiftReports, businessSettings, appSettings, language, cashStart, shiftOpen, cashierName, businessDate, shiftOpenedAt, pendingPayment };
    const timer = setTimeout(() => saveCloudState(state).catch(() => {}), 800);
    return () => clearTimeout(timer);
  }, [cloudReady, cloudHydrated, cloudError, products, ingredients, recipes, transactions, cashMovements, stockMovements, expenses, shiftReports, businessSettings, appSettings, language, cashStart, shiftOpen, cashierName, businessDate, shiftOpenedAt, pendingPayment]);

  const persistCloudNow = async (overrides = {}) => {
    if (!cloudEnabled || !cloudReady || !cloudHydrated) return;
    const state = { products, ingredients, recipes, transactions, cashMovements, stockMovements, expenses, shiftReports, businessSettings, appSettings, language, cashStart, shiftOpen, cashierName, businessDate, shiftOpenedAt, pendingPayment, ...overrides };
    try { await saveCloudState(state); setCloudError(""); } catch (error) { setCloudError(error?.message || "Cloud save failed"); throw error; }
  };

  const getRecipe = (productId) => recipes.find(r => r.productId === productId)?.ingredients || [];
  const getHpp = (productId) => getRecipe(productId).reduce((sum, row) => { const ingredient = ingredients.find(i => i.id === row.ingredientId); return sum + (ingredient ? ingredient.cost * row.qty : 0); }, 0);

  const notifications = [
    ...(pendingPayment ? [{ id: "payment", type: "payment", title: pendingPayment.method === "QRIS" ? "QRIS menunggu pembayaran" : "Transfer menunggu pembayaran", detail: money(pendingPayment.total || 0) }] : []),
    ...ingredients.filter(i => Number(i.stock) <= Number(i.min)).map(i => ({ id: `stock-${i.id}`, type: "stock", title: `Stok rendah: ${i.name}`, detail: `${Number(i.stock)} ${i.unit} tersisa` }))
  ];

  const labels = language === "ID"
    ? { home: "Home", order: "Order", menu: "Menu", report: "Report", settings: "Setelan" }
    : { home: "Home", order: "Order", menu: "Menu", report: "Report", settings: "Settings" };

  const filteredProducts = useMemo(() => products.filter(p =>
    p.active !== false &&
    (category === "All" || p.category === category) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  ), [products, category, search]);

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const addToCart = (product) => {
    setCart(prev => {
      const found = prev.find(x => x.id === product.id);
      if (found) return prev.map(x => x.id === product.id ? { ...x, qty: x.qty + 1 } : x);
      return [...prev, { ...product, qty: 1, sugar: "Normal Sugar", ice: "Normal Ice", itemNote: "" }];
    });
    showToast(`${product.name} ditambahkan`);
  };

  const changeQty = (id, delta) => {
    setCart(prev => prev
      .map(x => x.id === id ? { ...x, qty: x.qty + delta } : x)
      .filter(x => x.qty > 0)
    );
  };

  const updateCartItem = (id, patch) => setCart(prev => prev.map(x => x.id === id ? { ...x, ...patch } : x));

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(""), 1800);
  };

  const doLogin = async () => {
    if (pin.length !== 4) return showToast("Masukkan PIN 4 digit");

    // PIN is cloud-only. Never validate against localStorage/default PIN.
    if (!cloudEnabled) return showToast("PIN cloud belum dikonfigurasi");
    if (!cloudReady) return showToast("Menghubungkan ke cloud, tunggu sebentar...");

    let fresh;
    try {
      fresh = await loadCloudState();
    } catch (error) {
      console.error("arsPOS fresh cloud login check failed", error);
      return showToast("Cloud belum tersambung. Periksa koneksi Supabase.");
    }

    const cloudPinHash = fresh?.appSettings?.security?.pinHash;
    if (!cloudPinHash) return showToast("PIN belum tersedia di database");

    const settingsForLogin = mergeSettings(fresh.appSettings);
    setAppSettings(settingsForLogin);

    const hash = await sha256(pin);
    if (hash !== cloudPinHash) return showToast("PIN salah");

    const isExistingShift = Boolean(fresh.shiftOpen);
    setCashStart(isExistingShift && fresh.cashStart != null ? Number(fresh.cashStart) : Number(settingsForLogin.operations?.defaultCashStart ?? cashStart));
    setBusinessDate(isExistingShift && fresh.businessDate ? fresh.businessDate : localDateISO());
    setCashierName(fresh.cashierName || settingsForLogin.cashier?.name || cashierName || "");
    setScreen(isExistingShift ? "home" : "open-shift");
  };

  const openShift = async () => {
    const date = businessDate || localDateISO();
    const openingCash = Number(cashStart);
    if (!Number.isFinite(openingCash) || openingCash < 0) return showToast("Cash awal tidak valid");
    const name = String(cashierName || "").trim();
    if (!name) return showToast("Nama kasir wajib diisi");
    const openedAt = new Date().toISOString();
    setCashStart(openingCash);
    setBusinessDate(date);
    setCashierName(name);
    setShiftOpenedAt(openedAt);
    setShiftOpen(true);
    setScreen("home");
    try {
      await persistCloudNow({ businessDate: date, shiftOpenedAt: openedAt, shiftOpen: true, cashStart: openingCash, cashierName: name });
    } catch (error) { showToast("Shift dibuka, tetapi sinkronisasi cloud gagal"); }
    showToast(`Shift ${name} dibuka dengan ${money(openingCash)}`);
  };

  const requiredForCart = () => {
    const required = new Map();
    cart.forEach(item => getRecipe(item.id).forEach(row => {
      required.set(row.ingredientId, (required.get(row.ingredientId) || 0) + Number(row.qty) * item.qty);
    }));
    return required;
  };

  const validateStock = () => {
    const required = requiredForCart();
    const shortage = [...required.entries()].find(([id, qty]) => {
      const ingredient = ingredients.find(i => i.id === id);
      return ingredient && Number(ingredient.stock) < qty;
    });
    return shortage ? ingredients.find(i => i.id === shortage[0]) : null;
  };

  const checkout = () => {
    if (!cart.length) return showToast("Keranjang masih kosong");
    if (!shiftOpen) return showToast("Buka shift terlebih dahulu");
    const shortage = validateStock();
    if (shortage) return showToast(`Stok ${shortage.name} tidak cukup`);
    setCashTendered("");
    setPaymentNote("");
    setPaymentModal(payment);
  };

  const completePaidOrder = (paymentMethod, meta = {}) => {
    const required = requiredForCart();
    const shortage = validateStock();
    if (shortage) return showToast(`Stok ${shortage.name} berubah dan tidak cukup`);
    const now = new Date();
    const transaction = {
      id: meta.gatewayOrderId || `ORD-${Date.now()}`, createdAt: now.toISOString(), businessDate, cashierName, status: "PAID", payment: paymentMethod, total, paymentNote: meta.paymentNote || paymentNote || "", ...meta,
      items: cart.map(item => ({ productId: item.id, name: item.name, qty: item.qty, price: item.price, hpp: getHpp(item.id), sugar: item.sugar || "Normal Sugar", ice: item.ice || "Normal Ice", itemNote: item.itemNote || "" }))
    };
    setLastReceipt(transaction);
    setTransactions(prev => [transaction, ...prev]);
    setIngredients(prev => prev.map(i => { const used = required.get(i.id) || 0; return used ? { ...i, stock: Math.max(0, Number(i.stock) - used) } : i; }));
    setStockMovements(prev => [...prev, ...[...required.entries()].map(([ingredientId, qty]) => ({ id: `${Date.now()}-${ingredientId}`, type: "SALE", ingredientId, qty: -qty, orderId: transaction.id, createdAt: now.toISOString() }))]);
    setCart([]); setPaymentModal(null); setPendingPayment(null); setScreen("order-success");
    persistCloudNow({ pendingPayment: null }).catch(() => {});
  };

  const startOnlinePayment = async () => {
    const shortage = validateStock();
    if (shortage) return showToast(`Stok ${shortage.name} tidak cukup`);
    const orderId = `ORD-${Date.now()}`;
    const pending = { orderId, method: payment, total, status: "PENDING", bank: transferBank, paymentNote };
    setPendingPayment(pending);
    setPaymentModal("pending");
    try { await persistCloudNow({ pendingPayment: pending }); } catch {}
    try {
      const response = await fetch("/api/payment-create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, total, method: payment, bank: transferBank, note: paymentNote, items: cart }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal membuat pembayaran");
      const nextPending = { ...pending, ...data, status: "PENDING", paymentNote };
      setPendingPayment(nextPending);
      try { await persistCloudNow({ pendingPayment: nextPending }); } catch {}
      setScreen("payment");
    } catch (e) {
      // Keep checkout usable while a real payment gateway is not configured.
      const manualPending = { ...pending, manual: true, paymentNote, gatewayError: e.message || "Payment gateway belum terhubung" };
      setPendingPayment(manualPending);
      try { await persistCloudNow({ pendingPayment: manualPending }); } catch {}
      setScreen("payment");
      showToast("Gateway belum aktif — gunakan konfirmasi manual setelah pembayaran diterima");
    }
  };

  const confirmCash = () => {
    const tendered = Number(cashTendered);
    if (!tendered || tendered < total) return showToast("Uang customer belum cukup");
    completePaidOrder("Cash", { cashTendered: tendered, change: tendered - total, paymentNote });
  };

  const pollPayment = async () => {
    if (!pendingPayment?.orderId) return;
    try {
      const r = await fetch(`/api/payment-status?order_id=${encodeURIComponent(pendingPayment.orderId)}`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Status payment gagal dicek");
      if (data.status === "PAID") completePaidOrder(pendingPayment.method, { gatewayTransactionId: data.transactionId, gatewayOrderId: pendingPayment.orderId });
      else setPendingPayment(prev => ({ ...prev, status: data.status }));
    } catch (e) { showToast(e.message || "Gagal mengecek pembayaran"); }
  };

  const closeShift = async () => {
    const shiftTx = transactions.filter(t => t.status === "PAID" && (shiftOpenedAt ? new Date(t.createdAt) >= new Date(shiftOpenedAt) : t.businessDate === businessDate));
    const cashSales = shiftTx.filter(t => t.payment === "Cash").reduce((s,t)=>s+t.total,0);
    const cashIn = cashMovements.filter(x=>x.type === "CASH_IN" && (!shiftOpenedAt || new Date(x.createdAt)>=new Date(shiftOpenedAt))).reduce((s,x)=>s+Number(x.amount||0),0);
    const cashOut = cashMovements.filter(x=>x.type === "CASH_OUT" && (!shiftOpenedAt || new Date(x.createdAt)>=new Date(shiftOpenedAt))).reduce((s,x)=>s+Number(x.amount||0),0);
    const totalSales = shiftTx.reduce((s,t)=>s+t.total,0);
    const actual = Number(cashActual || 0);
    const expected = Number(cashStart) + cashSales + cashIn - cashOut;
    const difference = actual - expected;
    if (cashActual === "") return showToast("Masukkan cash count aktual terlebih dahulu");
    if (difference !== 0 && !cashCountNote.trim()) return showToast("Catatan wajib diisi jika cash tidak sesuai");
    const reconciliationStatus = difference === 0 ? "MATCHED" : difference > 0 ? "OVER" : "SHORT";
    const closedAt = new Date().toISOString();
    const report = { id: uid("SHIFT"), businessDate, cashierName, openedAt: shiftOpenedAt || closedAt, closedAt, openingCash: Number(cashStart), cashSales, cashIn, cashOut, totalSales, transactions: shiftTx.length, actualCash: actual, expectedCash: expected, difference, reconciliationStatus, status: reconciliationStatus, reconciliationNote: cashCountNote.trim() };
    const nextReports = [report, ...shiftReports];
    setShiftReports(nextReports);
    setShiftOpen(false);
    setCashActual("");
    setCashCountNote("");
    setShiftOpenedAt("");
    const nextBusinessDate = localDateISO();
    setBusinessDate(nextBusinessDate);
    setCashStart(Number(appSettings.operations?.defaultCashStart ?? 0));
    setScreen("login");
    setPin("");
    try { await persistCloudNow({ shiftReports: nextReports, shiftOpen: false, cashActual: "", businessDate: nextBusinessDate, shiftOpenedAt: "", cashStart: Number(appSettings.operations?.defaultCashStart ?? 0) }); } catch {}
    showToast(reconciliationStatus === "MATCHED" ? "Shift ditutup: cash sesuai" : `Shift ditutup: ${reconciliationStatus === "OVER" ? "cash lebih" : "cash kurang"}`);
  };

  if (cloudEnabled && !cloudHydrated) {
    return (
      <div className="boot-screen" aria-live="polite">
        <div className="boot-card">
          <div className="boot-logo"><span>ars</span><b>POS</b></div>
          <div className="boot-spinner" aria-hidden="true" />
          <strong>Menyiapkan arsPOS</strong>
          <small>Menyinkronkan data cloud…</small>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="ambient ambient-a" />
      <div className="ambient ambient-b" />

      {screen === "login" && (
        <Login pin={pin} setPin={setPin} language={language} setLanguage={setLanguage} onLogin={doLogin} cloudReady={cloudReady} cloudError={cloudError} />
      )}

      {screen === "open-shift" && (
        <OpenShift cashStart={cashStart} setCashStart={setCashStart} cashierName={cashierName} setCashierName={setCashierName} businessDate={businessDate} setBusinessDate={setBusinessDate} onOpen={openShift} onBack={() => setScreen("login")} />
      )}

      {screen === "payment" && pendingPayment && (
        <PaymentPending payment={pendingPayment} onPoll={pollPayment} onManualConfirm={() => completePaidOrder(pendingPayment.method, { gatewayOrderId: pendingPayment.orderId, paymentNote: pendingPayment.paymentNote, manual: true })} onCancel={async () => {
          if (pendingPayment?.orderId) { try { await fetch("/api/payment-cancel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: pendingPayment.orderId }) }); } catch {} }
          setPendingPayment(null); setPaymentModal(null); setScreen("order");
          persistCloudNow({ pendingPayment: null }).catch(() => {});
        }} />
      )}

      {screen === "order-success" && (
        <Success transaction={lastReceipt} businessSettings={businessSettings} appSettings={appSettings} onNewOrder={() => setScreen("order")} onHome={() => setScreen("home")} />
      )}

      {!["login", "open-shift", "payment", "order-success"].includes(screen) && (
        <>
          <header className="topbar">
            <div className="brand-small"><span>ars</span><b>POS</b></div>
            <div className={`shift-pill ${cloudError ? "cloud-offline" : ""}`}><i /> {shiftOpen ? "SHIFT OPEN" : "SHIFT CLOSED"}{cloudEnabled && <small>{cloudError ? " CLOUD OFFLINE" : " • CLOUD"}</small>}</div>
            <div className="notification-wrap">
              <button className={`icon-btn notification-btn ${notifications.length ? "has-alert" : ""}`} onClick={() => setShowNotifications(v => !v)} aria-label="Notifications">
                <Bell size={19}/>{notifications.length > 0 && <span className="notification-badge">{notifications.length > 9 ? "9+" : notifications.length}</span>}
              </button>
              {showNotifications && <NotificationsPanel notifications={notifications} onClose={() => setShowNotifications(false)} onOpenInventory={() => { setShowNotifications(false); setScreen("inventory"); }} />}
            </div>
          </header>

          <main className="page">
            {screen === "home" && <Dashboard onNavigate={setScreen} transactions={transactions} products={products} />}
            {screen === "order" && (
              <Order
                categories={["All", "Coffee", "Non Coffee", "Food", "Other"]}
                category={category} setCategory={setCategory}
                search={search} setSearch={setSearch}
                products={filteredProducts} addToCart={addToCart} language={language}
                cart={cart} changeQty={changeQty} updateCartItem={updateCartItem} total={total}
                payment={payment} setPayment={setPayment}
                paymentSettings={appSettings.payment}
                checkout={checkout}
                paymentModal={paymentModal}
                setPaymentModal={setPaymentModal}
                cashTendered={cashTendered}
                setCashTendered={setCashTendered}
                transferBank={transferBank}
                setTransferBank={setTransferBank}
                paymentNote={paymentNote}
                setPaymentNote={setPaymentNote}
                onConfirmCash={confirmCash}
                onStartOnlinePayment={startOnlinePayment}
              />
            )}
            {screen === "menu" && <MenuManagement language={language} showToast={showToast} products={products} setProducts={setProducts} ingredients={ingredients} recipes={recipes} setRecipes={setRecipes} transactions={transactions} getHpp={getHpp} onOpenRecipe={(id) => setScreen(`recipe-${id}`)} onOpenInventory={() => setScreen("inventory")} />}
            {screen === "report" && <Reports transactions={transactions} ingredients={ingredients} products={products} shiftReports={shiftReports} expenses={expenses} cashMovements={cashMovements} language={language} businessSettings={businessSettings} appSettings={appSettings} />}
            {screen === "inventory" && <InventoryPage language={language} ingredients={ingredients} setIngredients={setIngredients} showToast={showToast} />}
            {screen.startsWith("recipe-") && <RecipePage productId={Number(screen.replace("recipe-", ""))} products={products} ingredients={ingredients} recipes={recipes} setRecipes={setRecipes} onBack={() => setScreen("menu")} showToast={showToast} />}
            {screen === "settings" && (
              <SettingsPage
                language={language} setLanguage={setLanguage}
                appSettings={appSettings} setAppSettings={setAppSettings}
                onCloseShift={() => setScreen("close-shift")}
                onOpenSetting={(key) => setScreen(`setting-${key}`)}
                showToast={showToast}
              />
            )}
            {screen.startsWith("setting-") && (
              <SettingsDetail
                type={screen.replace("setting-", "")}
                language={language}
                setLanguage={setLanguage}
                businessSettings={businessSettings}
                setBusinessSettings={setBusinessSettings}
                appSettings={appSettings}
                setAppSettings={setAppSettings}
                setCashStart={setCashStart}
                cashierName={cashierName}
                setCashierName={setCashierName}
                businessDate={businessDate}
                setBusinessDate={setBusinessDate}
                expenses={expenses}
                setExpenses={setExpenses}
                onBack={() => setScreen("settings")}
                showToast={showToast}
                ingredients={ingredients}
                setIngredients={setIngredients}
                setCashMovements={setCashMovements}
                setStockMovements={setStockMovements}
                persistCloudNow={persistCloudNow}
              />
            )}
            {screen === "operations" && <OperationsPage cashMovements={cashMovements} ingredients={ingredients} setIngredients={setIngredients} setCashMovements={setCashMovements} setStockMovements={setStockMovements} expenses={expenses} setExpenses={setExpenses} onBack={()=>setScreen("settings")} showToast={showToast} />}
            {screen === "close-shift" && (
              <CloseShift
                cashStart={cashStart}
                cashActual={cashActual}
                setCashActual={setCashActual}
                cashCountNote={cashCountNote}
                setCashCountNote={setCashCountNote}
                transactions={transactions}
                businessDate={businessDate}
                cashierName={cashierName}
                shiftOpenedAt={shiftOpenedAt}
                cashMovements={cashMovements}
                onClose={closeShift}
                onBack={() => setScreen("settings")}
              />
            )}
          </main>

          {screen !== "close-shift" && (
            <nav className="bottom-nav">
              <NavItem icon={<Home size={19}/>} label={labels.home} active={screen === "home"} onClick={() => setScreen("home")} />
              <NavItem icon={<ReceiptText size={19}/>} label={labels.order} active={screen === "order"} onClick={() => setScreen("order")} />
              <NavItem icon={<LayoutGrid size={19}/>} label={labels.menu} active={screen === "menu"} onClick={() => setScreen("menu")} />
              <NavItem icon={<BarChart3 size={19}/>} label={labels.report} active={screen === "report"} onClick={() => setScreen("report")} />
              <NavItem icon={<Settings size={19}/>} label={labels.settings} active={screen === "settings"} onClick={() => setScreen("settings")} />
            </nav>
          )}
        </>
      )}

      {toast && <div className="toast"><Check size={16}/>{toast}</div>}
    </div>
  );
}

function NotificationsPanel({ notifications, onClose, onOpenInventory }) {
  return <div className="notifications-panel" onClick={e => e.stopPropagation()}>
    <div className="notifications-head"><div><b>Notifikasi</b><small>{notifications.length ? `${notifications.length} perlu diperhatikan` : "Semua aman"}</small></div><button className="icon-btn" onClick={onClose}><X size={16}/></button></div>
    {notifications.length === 0 ? <div className="notifications-empty"><Check size={22}/><b>Tidak ada notifikasi</b><span>Operasional berjalan normal.</span></div> : <div className="notifications-list">{notifications.map(n => <button key={n.id} className="notification-item" onClick={n.type === "stock" ? onOpenInventory : onClose}><span className={`notification-icon ${n.type}`}><CircleAlert size={16}/></span><span><b>{n.title}</b><small>{n.detail}</small></span><ChevronRight size={16}/></button>)}</div>}
  </div>;
}

function Login({ pin, setPin, language, setLanguage, onLogin, cloudReady, cloudError }) {
  const addPin = (n) => pin.length < 4 && setPin(pin + n);
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="logo-mark">arsPOS</div>
        <div className="brand">ars<span>POS</span></div>
        <p className="tagline">Simple • Smart • Built for Coffee</p>
        <h2>{language === "ID" ? "Selamat datang kembali!" : "Welcome back!"}</h2>
        <p className="muted">{language === "ID" ? "Silakan masukkan PIN Anda" : "Enter your PIN"}</p>
        <div className="pin-dots">{[0,1,2,3].map(i => <i key={i} className={i < pin.length ? "filled" : ""}/>)}</div>
        <div className="pin-grid">
          {[1,2,3,4,5,6,7,8,9,0].map(n => <button key={n} onClick={() => addPin(String(n))}>{n}</button>)}
          <button onClick={() => setPin(pin.slice(0,-1))}>⌫</button>
        </div>
        <button className="primary-btn" onClick={onLogin} disabled={!cloudReady || !!cloudError}><LockKeyhole size={16}/> {cloudError ? "CLOUD OFFLINE" : !cloudReady ? "CONNECTING..." : "LOGIN"}</button>
        {cloudEnabled && !cloudReady && <p className="muted tiny center-text">Menghubungkan arsPOS ke database online...</p>}
        {cloudError && <p className="error-note center-text">Supabase belum tersambung: {cloudError}</p>}
        <div className="lang-switch">
          <button className={language === "ID" ? "active" : ""} onClick={() => setLanguage("ID")}>ID</button>
          <span>|</span>
          <button className={language === "EN" ? "active" : ""} onClick={() => setLanguage("EN")}>EN</button>
        </div>
      </div>
    </div>
  );
}

function OpenShift({ cashStart, setCashStart, cashierName, setCashierName, businessDate, setBusinessDate, onOpen, onBack }) {
  return (
    <div className="center-screen">
      <div className="form-card">
        <button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Kembali</button>
        <div className="eyebrow">OPEN NEW SHIFT</div>
        <h1>Siapkan shift hari ini</h1>
        <p className="muted">Data shift ini akan tersimpan ke cloud dan dipakai untuk laporan harian.</p>
        <label>Kasir<input value={cashierName} onChange={e=>setCashierName(e.target.value)} placeholder="Nama kasir" /></label>
        <label>Tanggal<input type="date" value={businessDate} onChange={e=>setBusinessDate(e.target.value)} /></label>
        <label>Cash Awal<input type="number" inputMode="numeric" value={cashStart} onChange={e => setCashStart(Number(e.target.value))} /></label>
        <button className="primary-btn" onClick={onOpen}><LockKeyhole size={16}/> OPEN SHIFT</button>
      </div>
    </div>
  );
}

function Dashboard({ onNavigate, transactions, products }) {
  const today = new Date().toDateString();
  const todays = transactions.filter(t => new Date(t.createdAt).toDateString() === today);
  const sales = todays.reduce((s,t)=>s+t.total,0);
  const orders = todays.length;
  const avg = orders ? sales/orders : 0;
  const profit = todays.reduce((s,t)=>s+t.items.reduce((a,i)=>a+(i.price-i.hpp)*i.qty,0),0);
  const counts = {};
  todays.forEach(t=>t.items.forEach(i=>{counts[i.productId]=(counts[i.productId]||0)+i.qty;}));
  const top = Object.entries(counts).map(([id,sold])=>({product:products.find(p=>p.id===Number(id)),sold})).filter(x=>x.product).sort((a,b)=>b.sold-a.sold).slice(0,5);
  const paymentTotals = todays.reduce((a,t)=>{a[t.payment]=(a[t.payment]||0)+t.total;return a;},{Cash:0,QRIS:0,Transfer:0});
  const payTotal = sales || 1;
  return (
    <section>
      <div className="page-heading">
        <div><p className="eyebrow">OWNER DASHBOARD</p><h1>Good afternoon, Satyr</h1><p className="muted">Ringkasan performa Street Coffee hari ini.</p></div>
        <button className="secondary-btn" onClick={() => onNavigate("report")}><BarChart3 size={17}/> Sales Report</button>
      </div>
      <div className="kpi-grid">
        <Kpi title="Today's Sales" value={money(sales)} delta={`${orders} transaksi`} />
        <Kpi title="Transactions" value={String(orders)} delta="hari ini" />
        <Kpi title="Avg Order" value={money(avg)} delta="rata-rata transaksi" />
        <Kpi title="Gross Profit" value={money(profit)} delta={`${sales ? ((profit/sales)*100).toFixed(1) : "0.0"}% margin`} />
      </div>
      <div className="dashboard-grid">
        <div className="panel"><PanelTitle title="Sales Trend" action="7D" /><LineChart transactions={transactions} /></div>
        <div className="panel"><PanelTitle title="Payment Mix" action="Hari ini" />
          <div className="donut-row"><div className="donut"><div><strong>{money(sales)}</strong><span>Total</span></div></div>
            <div className="legend"><span><i className="dot blue"/>Cash <b>{Math.round(paymentTotals.Cash/payTotal*100)}%</b></span><span><i className="dot green"/>QRIS <b>{Math.round(paymentTotals.QRIS/payTotal*100)}%</b></span><span><i className="dot orange"/>Transfer <b>{Math.round(paymentTotals.Transfer/payTotal*100)}%</b></span></div>
          </div>
        </div>
      </div>
      <div className="panel"><PanelTitle title="Top 5 Products" action="Hari ini" />
        {top.length ? top.map((x,i)=><div className="rank-row" key={x.product.id}><span className="rank">{String(i+1).padStart(2,"0")}</span><div className="rank-name"><b>{x.product.name}</b><small>{x.sold} sold</small></div><div className="bar"><span style={{width:`${Math.max(12,100-i*15)}%`}}/></div></div>) : <div className="empty-state"><BarChart3 size={28}/><b>Belum ada transaksi hari ini</b><span>Penjualan dari kasir akan muncul otomatis di sini.</span></div>}
      </div>
    </section>
  );
}

function Kpi({ title, value, delta }) {
  return <div className="kpi"><span>{title}</span><strong>{value}</strong><small>↑ {delta}</small></div>;
}

function PanelTitle({ title, action }) {
  return <div className="panel-title"><h3>{title}</h3><button>{action}</button></div>;
}

function LineChart({ transactions }) {
  const days = Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-(6-i));return d;});
  const vals=days.map(d=>transactions.filter(t=>{const x=new Date(t.createdAt);return x.toDateString()===d.toDateString();}).reduce((s,t)=>s+t.total,0));
  const max=Math.max(...vals,1); const points=vals.map((v,i)=>`${(i/6)*385},${110-(v/max)*90}`).join(' ');
  return <div className="chart-wrap"><svg viewBox="0 0 385 135" preserveAspectRatio="none" className="line-chart"><defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8bcbe0" stopOpacity=".35"/><stop offset="100%" stopColor="#8bcbe0" stopOpacity="0"/></linearGradient></defs><polyline points={`0,135 ${points} 385,135`} fill="url(#area)" stroke="none"/><polyline points={points} fill="none" stroke="#4aafd1" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg><div className="chart-labels">{days.map(d=><span key={d.toISOString()}>{d.toLocaleDateString("en-US",{weekday:"short"})}</span>)}</div></div>;
}

function Order({ language, categories, category, setCategory, search, setSearch, products, addToCart, cart, changeQty, updateCartItem, total, payment, setPayment, paymentSettings, checkout, paymentModal, setPaymentModal, cashTendered, setCashTendered, transferBank, setTransferBank, paymentNote, setPaymentNote, onConfirmCash, onStartOnlinePayment }) {
  const [cartOpen, setCartOpen] = useState(false);
  const en = language === "EN";
  const change = Math.max(0, Number(cashTendered || 0) - total);
  const methods = [{ key: "Cash", enabled: paymentSettings?.cash }, { key: "QRIS", enabled: paymentSettings?.qris }, { key: "Transfer", enabled: paymentSettings?.transfer }].filter(x => x.enabled);
  useEffect(() => { if (methods.length && !methods.some(x => x.key === payment)) setPayment(methods[0].key); }, [methods.map(x=>x.key).join(","), payment]);
  return <section className="order-layout">
    <div className="order-products">
      <div className="page-heading compact"><div><p className="eyebrow">NEW ORDER</p><h1>{en ? "Create order" : "Buat pesanan"}</h1></div><div className="search"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={en ? "Search menu..." : "Cari menu..."} /></div></div>
      <div className="category-row">{categories.map(c => <button className={category===c ? "active":""} key={c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
      <div className="product-grid">{products.map(p => <button className="product-card" key={p.id} onClick={()=>addToCart(p)}><div className="product-art"><img src={p.imageUrl||defaultProductImages.coffee} alt="" loading="lazy" /></div><b>{p.name}</b><span>{money(p.price)}</span></button>)}</div>
    </div>
    <aside className={`cart-panel ${cartOpen ? "cart-expanded" : ""}`}>
      <button className="cart-compact" onClick={() => cart.length && setCartOpen(true)} disabled={!cart.length}>
        <span className="cart-compact-left"><ShoppingCart size={18}/><b>{cart.reduce((s,x)=>s+x.qty,0)} item</b></span>
        <span className="cart-compact-total">{money(total)}</span>
        {cart.length > 0 && <span className="cart-compact-action">LIHAT CART</span>}
      </button>
      <div className="cart-expanded-content">
        <div className="cart-head"><h2><ShoppingCart size={20}/> Cart</h2><button className="cart-close-mobile" onClick={() => setCartOpen(false)}><X size={18}/></button><span>{cart.reduce((s,x)=>s+x.qty,0)} items</span></div>
        {cart.length === 0 ? <div className="empty-cart"><ShoppingCart size={28}/><b>{en ? "No items yet" : "Belum ada pesanan"}</b><span>{en ? "Choose a menu to start." : "Pilih menu untuk mulai."}</span></div> :
          <div className="cart-items">{cart.map(item => <div className="cart-item" key={item.id}>
            <div className="cart-item-main"><div><b>{item.name}</b><small>{money(item.price)}</small></div><div className="qty"><button onClick={()=>changeQty(item.id,-1)}><Minus size={14}/></button><span>{item.qty}</span><button onClick={()=>changeQty(item.id,1)}><Plus size={14}/></button></div></div>
            <div className="order-options">
              <select value={item.sugar || "Normal Sugar"} onChange={e=>updateCartItem(item.id,{sugar:e.target.value})}><option>Normal Sugar</option><option>Less Sugar</option><option>No Sugar</option></select>
              <select value={item.ice || "Normal Ice"} onChange={e=>updateCartItem(item.id,{ice:e.target.value})}><option>Normal Ice</option><option>Less Ice</option><option>No Ice</option></select>
              <input value={item.itemNote || ""} onChange={e=>updateCartItem(item.id,{itemNote:e.target.value})} placeholder="Catatan: less ice, extra hot, dll." />
            </div>
          </div>)}</div>}
        <div className="cart-bottom">
          <div className="total-line"><span>Total</span><strong>{money(total)}</strong></div>
          <div className="payment-tabs">{methods.map(x=><button className={payment===x.key?"active":""} key={x.key} onClick={()=>setPayment(x.key)}>{x.key}</button>)}</div>
          <button className="primary-btn" onClick={checkout}>LANJUT PEMBAYARAN {money(total)}</button>
        </div>
      </div>
    </aside>
    {paymentModal && paymentModal !== "pending" && <div className="modal-backdrop"><div className="payment-modal">
      <button className="modal-close" onClick={()=>setPaymentModal(null)}><X/></button>
      <p className="eyebrow">PAYMENT</p><h2>{paymentModal === "Cash" ? "Pembayaran Cash" : paymentModal === "QRIS" ? "Pembayaran QRIS" : "Transfer Bank"}</h2>
      <div className="payment-total">{money(total)}</div>
      {paymentModal === "Cash" && <>
        <label>Uang customer<input autoFocus type="number" inputMode="numeric" value={cashTendered} onChange={e=>setCashTendered(e.target.value)} placeholder="Contoh: 100000" /></label>
        <div className="change-box"><span>Kembalian</span><strong>{cashTendered ? money(change) : "Rp0"}</strong></div>
        <p className="muted tiny">Pastikan uang customer sudah ditaruh di cash drawer sebelum konfirmasi.</p>
        <button className="primary-btn" onClick={onConfirmCash}>✓ KONFIRMASI CASH</button>
      </>}
      {paymentModal === "QRIS" && <>
        <label>Catatan / referensi pembayaran<input value={paymentNote} onChange={e=>setPaymentNote(e.target.value)} placeholder="Nama customer / nomor referensi" /></label>
        <div className="pending-banner"><QrCode size={20}/><div><b>QR dibuat setelah lanjut</b><small>Order tetap PENDING sampai pembayaran dikonfirmasi.</small></div></div>
        <button className="primary-btn" onClick={onStartOnlinePayment}>BUAT QR & TUNGGU PEMBAYARAN</button>
      </>}
      {paymentModal === "Transfer" && <>
        <label>Bank<select value={transferBank} onChange={e=>setTransferBank(e.target.value)}><option value="bca">BCA</option><option value="bni">BNI</option><option value="bri">BRI</option><option value="permata">Permata</option><option value="cimb">CIMB</option></select></label>
        <label>Catatan / referensi pembayaran<input value={paymentNote} onChange={e=>setPaymentNote(e.target.value)} placeholder="Nama pengirim / nomor referensi" /></label>
        <div className="pending-banner"><WalletCards size={20}/><div><b>Transfer / VA</b><small>Nomor rekening/VA akan ditampilkan bila gateway aktif.</small></div></div>
        <button className="primary-btn" onClick={onStartOnlinePayment}>BUAT VA & TUNGGU PEMBAYARAN</button>
      </>}
    </div></div>}
  </section>;
}

function PaymentPending({ payment, onPoll, onManualConfirm, onCancel }) {
  const [qrSrc, setQrSrc] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    if (payment.qrString) QRCode.toDataURL(payment.qrString, { width: 320, margin: 1 }).then(src => active && setQrSrc(src)).catch(()=>{});
    return () => { active = false; };
  }, [payment.qrString]);
  useEffect(() => {
    if (payment.status !== "PENDING") return;
    const id = setInterval(() => onPoll(), 5000);
    return () => clearInterval(id);
  }, [payment.status, payment.orderId]);
  const manualPoll = async () => { setBusy(true); await onPoll(); setBusy(false); };
  return <div className="center-screen"><div className="payment-wait-card wide">
    <button className="back-btn" onClick={onCancel}><ArrowLeft size={18}/> Batal / kembali</button>
    <p className="eyebrow">{payment.method === "QRIS" ? "QRIS PAYMENT" : "BANK TRANSFER"}</p>
    <h1>{payment.status === "PENDING" ? "Menunggu pembayaran" : payment.status === "PAID" ? "Pembayaran diterima" : "Pembayaran gagal / expired"}</h1>
    <strong className="payment-wait-total">{money(payment.total)}</strong>
    {payment.method === "QRIS" && qrSrc && <div className="qr-frame"><img src={qrSrc} alt="QRIS pembayaran" /></div>}
    {payment.method === "QRIS" && !qrSrc && payment.qrUrl && <div className="qr-frame"><img src={payment.qrUrl} alt="QRIS pembayaran" /></div>}
    {payment.method === "Transfer" && <div className="va-card"><span>{String(payment.bank || "BANK").toUpperCase()} VIRTUAL ACCOUNT</span><strong>{payment.vaNumber || "Menunggu nomor VA..."}</strong>{payment.vaNumber && <button className="secondary-btn" onClick={()=>navigator.clipboard?.writeText(payment.vaNumber)}><Copy size={15}/> COPY NOMOR</button>}</div>}
    {payment.paymentNote && <div className="payment-note"><b>Catatan</b><span>{payment.paymentNote}</span></div>}
    {payment.manual && <div className="pending-banner"><CircleAlert size={20}/><div><b>Mode pembayaran manual</b><small>{payment.method === "QRIS" ? "Gateway QRIS belum terhubung, jadi QR asli belum dapat dibuat." : "Gateway transfer belum terhubung, jadi nomor VA belum dapat dibuat."} Setelah pembayaran benar-benar diterima, tekan konfirmasi manual.</small></div></div>}
    <div className={`payment-status ${payment.status.toLowerCase()}`}><Clock3 size={17}/><b>{payment.status === "PENDING" ? "MENUNGGU KONFIRMASI" : payment.status}</b></div>
    <p className="muted center-text">Jangan serahkan pesanan sebagai lunas sebelum status berubah menjadi <b>PAID</b>.</p>
    <div className="success-actions">{payment.manual ? <button className="primary-btn" onClick={onManualConfirm}>✓ KONFIRMASI DITERIMA</button> : <button className="primary-btn" onClick={manualPoll} disabled={busy}><RefreshCw size={16}/> {busy ? "CEK..." : "CEK STATUS"}</button>}<button className="secondary-btn" onClick={onCancel}>BATAL</button></div>
  </div></div>;
}

function MenuManagement({ language, showToast, products, setProducts, ingredients, recipes, setRecipes, transactions = [], getHpp, onOpenRecipe, onOpenInventory }) {
  const en=language==="EN";
  const [draft,setDraft]=useState(null);
  const categories=[...new Set(["Coffee","Non Coffee","Food","Other",...products.map(p=>p.category).filter(Boolean)])];
  const save=()=>{ if(!draft?.name?.trim()) return alert(en?"Product name is required":"Nama produk wajib diisi"); const price=Number(draft.price); if(!price) return alert(en?"Selling price is required":"Harga jual wajib diisi"); const product={...draft,id:draft.id||Date.now(),name:draft.name.trim(),price,category:draft.category||categories[0],imageUrl:draft.imageUrl||defaultProductImages.coffee,active:draft.active!==false}; setProducts(prev=>draft.id?prev.map(p=>p.id===draft.id?product:p):[...prev,product]); setDraft(null); };
  const removeProduct=(product)=>{ const hasHistory=transactions.some(t=>(t.items||[]).some(i=>i.productId===product.id)); const message=hasHistory ? (en?"This product already has sales history. It will be archived instead of deleted. Continue?":"Produk ini sudah punya riwayat penjualan. Produk akan diarsipkan agar laporan lama tetap aman. Lanjutkan?") : (en?"Delete this product? This cannot be undone.":"Hapus produk ini? Tindakan ini tidak dapat dibatalkan."); if(!window.confirm(message)) return; if(hasHistory){ setProducts(prev=>prev.map(p=>p.id===product.id?{...p,active:false}:p)); showToast?.(en?"Product archived":"Produk diarsipkan"); } else { setProducts(prev=>prev.filter(p=>p.id!==product.id)); setRecipes(prev=>(prev||[]).filter(r=>r.productId!==product.id)); showToast?.(en?"Product deleted":"Produk dihapus"); } setDraft(null); };
  const pickImage=(file)=>{ if(!file)return; const reader=new FileReader(); reader.onload=()=>setDraft(d=>({...d,imageUrl:String(reader.result)})); reader.readAsDataURL(file); };
  return <section>
    <div className="page-heading"><div><p className="eyebrow">MENU MANAGEMENT</p><h1>{en ? "Products & prices" : "Produk & harga"}</h1><p className="muted">{en ? "Add products, categories, prices, photos, and recipes." : "Tambah menu, kategori, harga, foto, dan recipe/HPP."}</p></div><div className="page-actions"><button className="secondary-btn" onClick={onOpenInventory}><Package size={16}/> {en?"Ingredients":"Bahan & Inventory"}</button><button className="primary-btn small" onClick={()=>setDraft({name:"",category:"Coffee",price:"",imageUrl:defaultProductImages.coffee})}><Plus size={17}/> {en ? "Add Product" : "Tambah Produk"}</button></div></div>
    <div className="panel"><div className="table-head menu-table"><span>Product</span><span>Category</span><span>HPP</span><span>Margin</span><span></span></div>
      {products.map(p=>{ const hpp=getHpp(p.id); const margin=p.price ? ((p.price-hpp)/p.price)*100 : 0; const hasRecipe=recipes.some(r=>r.productId===p.id); return <div className="table-row menu-table" key={p.id}><div className="prod-cell"><img src={p.imageUrl||defaultProductImages.coffee} alt=""/><b>{p.name}</b></div><span>{p.category}</span><strong>{hpp ? money(hpp) : "—"}</strong><span className={margin>=60?"status ok":"status warn"}>{hasRecipe ? `${margin.toFixed(0)}%` : (en?"No recipe":"Belum ada recipe")}</span><div className="row-actions"><button className="icon-btn" onClick={()=>setDraft({...p})} aria-label="Edit"><Edit3 size={16}/></button><button className="icon-btn danger-icon" onClick={()=>removeProduct(p)} aria-label="Delete"><Trash2 size={16}/></button></div></div>})}</div>
    <div className="info-grid"><button className="info-card clickable" onClick={()=>onOpenRecipe(products[0]?.id)}><Package size={20}/><b>{en?"Recipe":"Recipe"}</b><span>{en?"Set ingredients and quantities per menu.":"Atur bahan & takaran per menu."}</span></button><button className="info-card clickable" onClick={onOpenInventory}><Package size={20}/><b>{en?"Ingredients":"Bahan"}</b><span>{en?"Add and manage ingredients anytime.":"Tambah dan kelola bahan kapan saja."}</span></button><div className="info-card"><WalletCards size={20}/><b>Automatic HPP</b><span>{en?"Ingredient cost → COGS → margin automatically.":"Cost bahan → HPP → margin otomatis."}</span></div></div>
    {draft && <div className="modal-backdrop" onClick={()=>setDraft(null)}><div className="modal-card" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">{draft.id?"EDIT PRODUCT":"ADD PRODUCT"}</p><h2>{draft.id?(en?"Edit product":"Edit produk"):(en?"Add product":"Tambah produk")}</h2></div><button className="icon-btn" onClick={()=>setDraft(null)}><X size={18}/></button></div><div className="product-image-editor"><img src={draft.imageUrl||defaultProductImages.coffee} alt="Preview"/><div><label>{en?"Product photo":"Foto produk"}<input type="file" accept="image/*" onChange={e=>pickImage(e.target.files?.[0])}/></label><label>{en?"Image URL":"URL gambar"}<input value={draft.imageUrl||""} onChange={e=>setDraft({...draft,imageUrl:e.target.value})} placeholder="https://..."/></label><small>{en?"Upload your own photo later, or keep the startup default.":"Nanti tinggal upload foto produk sendiri, untuk sekarang pakai foto default."}</small></div></div><div className="form-grid"><label>{en?"Product name":"Nama produk"}<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} /></label><label>{en?"Category":"Kategori"}<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>{en?"Selling price":"Harga jual"}<input type="number" value={draft.price} onChange={e=>setDraft({...draft,price:e.target.value})} /></label></div><button className="primary-btn" onClick={save}><Save size={16}/> {en?"SAVE PRODUCT":"SIMPAN PRODUK"}</button></div></div>}
  </section>;
}

function InventoryPage({ language, ingredients, setIngredients, showToast }) {
  const en=language==="EN";
  const [draft,setDraft]=useState(null);
  const save=()=>{ if(!draft?.name?.trim()) return showToast(en?"Ingredient name is required":"Nama bahan wajib diisi"); const row={...draft,id:draft.id||Date.now(),name:draft.name.trim(),unit:draft.unit||"g",stock:Number(draft.stock||0),min:Number(draft.min||0),cost:Number(draft.cost||0)}; setIngredients(prev=>draft.id?prev.map(i=>i.id===draft.id?row:i):[...prev,row]); setDraft(null); showToast(draft.id?(en?"Ingredient updated":"Bahan diperbarui"):(en?"Ingredient added":"Bahan baru ditambahkan")); };
  const remove=ingredient=>{ if(!window.confirm(en?`Delete ${ingredient.name}?`: `Hapus ${ingredient.name}?`)) return; setIngredients(prev=>prev.filter(i=>i.id!==ingredient.id)); showToast(en?"Ingredient deleted":"Bahan dihapus"); };
  return <section><div className="page-heading"><div><p className="eyebrow">INVENTORY</p><h1>{en ? "Stock & ingredients" : "Stock & bahan"}</h1><p className="muted">{en ? "Add new ingredients anytime and use flexible recipe quantities." : "Tambah bahan baru kapan saja, lalu gunakan di recipe dengan takaran yang fleksibel."}</p></div><button className="primary-btn small" onClick={()=>setDraft({name:"",unit:"g",stock:0,min:0,cost:0})}><Plus size={17}/> {en ? "Add Ingredient" : "Tambah Bahan"}</button></div><div className="inventory-cards">{ingredients.map(i=>{const low=i.stock<=i.min;return <div className="inventory-card" key={i.id}><div className="inventory-card-head"><div className="ingredient-icon"><Package size={18}/></div><span className={low?"status warn":"status ok"}>{low?(en?"LOW STOCK":"STOK RENDAH"):"OK"}</span></div><b>{i.name}</b><strong>{Number(i.stock).toLocaleString("id-ID")} {i.unit}</strong><small>Cost: {money(i.cost)} / {i.unit}</small><div className="inventory-meter"><span className={low?"low":""} style={{width:`${Math.min(100,(i.stock/Math.max(i.min*2,1))*100)}%`}}/></div><div className="row-actions"><button className="secondary-btn" onClick={()=>setDraft({...i})}><Edit3 size={15}/> {en?"EDIT":"EDIT"}</button><button className="icon-btn danger-icon" onClick={()=>remove(i)} aria-label={en?"Delete ingredient":"Hapus bahan"}><Trash2 size={16}/></button></div></div>})}</div>{draft&&<div className="modal-backdrop" onClick={()=>setDraft(null)}><div className="modal-card" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">{draft.id?"EDIT":"ADD"} INGREDIENT</p><h2>{draft.id?draft.name:(en?"New ingredient":"Bahan baru")}</h2></div><button className="icon-btn" onClick={()=>setDraft(null)}><X size={18}/></button></div><div className="form-grid"><label>{en?"Ingredient name":"Nama bahan"}<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>{en?"Unit":"Unit"}<input value={draft.unit} onChange={e=>setDraft({...draft,unit:e.target.value})} placeholder="g / ml / pcs"/></label><label>{en?"Opening stock":"Stock awal"}<input type="number" value={draft.stock} onChange={e=>setDraft({...draft,stock:e.target.value})}/></label><label>{en?"Minimum stock":"Minimum stock"}<input type="number" value={draft.min} onChange={e=>setDraft({...draft,min:e.target.value})}/></label><label>{en?"Cost / unit":"Cost / unit"}<input type="number" value={draft.cost} onChange={e=>setDraft({...draft,cost:e.target.value})}/></label></div><button className="primary-btn" onClick={save}><Save size={16}/> {en?"SAVE INGREDIENT":"SIMPAN BAHAN"}</button></div></div>}</section>;
}

function RecipePage({ productId, products, ingredients, recipes, setRecipes, onBack, showToast }) {
  const product=products.find(p=>p.id===productId); const existing=recipes.find(r=>r.productId===productId); const [rows,setRows]=useState(existing?.ingredients||[]); const [selected,setSelected]=useState(ingredients[0]?.id||""); const [qty,setQty]=useState(0);
  const add=()=>{if(!selected||Number(qty)<=0)return showToast("Pilih bahan dan masukkan takaran");const id=Number(selected);setRows(prev=>{const f=prev.find(r=>r.ingredientId===id);return f?prev.map(r=>r.ingredientId===id?{...r,qty:Number(r.qty)+Number(qty)}:r):[...prev,{ingredientId:id,qty:Number(qty)}]});setQty(0)};
  const remove=id=>setRows(prev=>prev.filter(r=>r.ingredientId!==id)); const hpp=rows.reduce((sum,r)=>{const i=ingredients.find(x=>x.id===r.ingredientId);return sum+(i?i.cost*Number(r.qty):0)},0); const margin=product?.price?((product.price-hpp)/product.price)*100:0;
  const save=()=>{setRecipes(prev=>[...prev.filter(r=>r.productId!==productId),{productId,ingredients:rows}]);showToast("Recipe & HPP disimpan");onBack()};
  const deleteRecipe=()=>{ if(!existing) return showToast("Recipe belum ada"); if(!window.confirm("Hapus recipe produk ini? Bahan tetap tersimpan di inventory.")) return; setRecipes(prev=>prev.filter(r=>r.productId!==productId)); showToast("Recipe dihapus"); onBack(); };
  if(!product)return null; return <section className="recipe-page"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Kembali ke Menu</button><div className="page-heading"><div><p className="eyebrow">RECIPE & HPP</p><h1>{product.name}</h1><p className="muted">Harga jual {money(product.price)} • HPP dihitung otomatis.</p></div></div><div className="recipe-layout"><div className="panel"><div className="panel-title"><h3>Bahan & takaran</h3></div>{rows.length===0?<div className="empty-state"><Package size={28}/><b>Recipe masih kosong</b><span>Tambahkan bahan di bawah.</span></div>:rows.map(r=>{const i=ingredients.find(x=>x.id===r.ingredientId);return <div className="recipe-row" key={r.ingredientId}><div><b>{i?.name||"Unknown"}</b><small>{r.qty} {i?.unit||"unit"}</small></div><strong>{money((i?.cost||0)*r.qty)}</strong><button className="icon-btn" onClick={()=>remove(r.ingredientId)}><Trash2 size={15}/></button></div>})}<div className="add-ingredient"><select value={selected} onChange={e=>setSelected(e.target.value)}>{ingredients.map(i=><option value={i.id} key={i.id}>{i.name} ({i.unit})</option>)}</select><input type="number" min="0" step="0.1" value={qty} onChange={e=>setQty(e.target.value)} placeholder="Takaran"/><button className="secondary-btn" onClick={add}><Plus size={15}/> ADD</button></div></div><div className="panel hpp-card"><p className="eyebrow">AUTOMATIC HPP</p><strong className="hpp-number">{money(hpp)}</strong><div className="hpp-line"><span>Harga jual</span><b>{money(product.price)}</b></div><div className="hpp-line"><span>Gross profit</span><b>{money(product.price-hpp)}</b></div><div className="hpp-line"><span>Margin</span><b>{margin.toFixed(1)}%</b></div><div className={margin>=60?"margin-badge good":"margin-badge warn"}>{margin>=60?"Healthy margin":"Review pricing / recipe"}</div><button className="primary-btn" onClick={save}><Save size={16}/> SAVE RECIPE</button></div></div></section>;
}

function Reports({ transactions, ingredients, products, shiftReports = [], expenses = [], cashMovements = [], language = "ID", businessSettings = {}, appSettings = {} }) {
  const [period,setPeriod]=useState(7); const [mode,setMode]=useState("sales"); const cutoff=Date.now()-period*86400000; const rows=transactions.filter(t=>t.status==="PAID"&&new Date(t.createdAt).getTime()>=cutoff).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  const revenue=rows.reduce((s,t)=>s+t.total,0); const orders=rows.length; const items=rows.reduce((s,t)=>s+t.items.reduce((a,i)=>a+i.qty,0),0); const cash=rows.filter(t=>t.payment==="Cash").reduce((s,t)=>s+t.total,0); const qris=rows.filter(t=>t.payment==="QRIS").reduce((s,t)=>s+t.total,0); const transfer=rows.filter(t=>t.payment==="Transfer").reduce((s,t)=>s+t.total,0);
  const topMap={}; rows.forEach(t=>t.items.forEach(i=>{if(!topMap[i.productId])topMap[i.productId]={name:i.name,sold:0,revenue:0};topMap[i.productId].sold+=i.qty;topMap[i.productId].revenue+=i.price*i.qty;})); const topProducts=Object.values(topMap).sort((a,b)=>b.sold-a.sold).slice(0,5); const maxSold=Math.max(...topProducts.map(x=>x.sold),1);
  const byDay={}; rows.forEach(t=>{const key=t.businessDate||localDateISO(new Date(t.createdAt));if(!byDay[key])byDay[key]={date:key,orders:0,items:0,revenue:0,cash:0};byDay[key].orders++;byDay[key].items+=t.items.reduce((a,i)=>a+i.qty,0);byDay[key].revenue+=t.total;if(t.payment==="Cash")byDay[key].cash+=t.total;}); const daily=Object.values(byDay).sort((a,b)=>b.date.localeCompare(a.date));
  const reportExpense=expenses.filter(x=>new Date(x.createdAt).getTime()>=cutoff).reduce((s,x)=>s+Number(x.amount||0),0);
  return <section><div className="page-heading"><div><p className="eyebrow">SALES & SETTLEMENT</p><h1>{tr(language,"dailyReport")}</h1><p className="muted">Penjualan, cash drawer, pengeluaran, transaksi, dan settlement dalam satu tempat.</p></div><div className="report-actions"><button className="secondary-btn" onClick={()=>setMode("daily")}>{tr(language,"newReport")}</button><div className="period-toggle"><button className={period===7?"active":""} onClick={()=>setPeriod(7)}>7 HARI</button><button className={period===30?"active":""} onClick={()=>setPeriod(30)}>30 HARI</button></div></div></div>
    <div className="report-tabs"><button className={mode==="sales"?"active":""} onClick={()=>setMode("sales")}>Penjualan</button><button className={mode==="daily"?"active":""} onClick={()=>setMode("daily")}>Laporan Harian</button><button className={mode==="settlement"?"active":""} onClick={()=>setMode("settlement")}>Settlement</button></div>
    <div className="report-summary"><div><span>Total Penjualan</span><strong>{money(revenue)}</strong><small>{period} hari</small></div><div><span>Total Transaksi</span><strong>{orders}</strong></div><div><span>Cash</span><strong>{money(cash)}</strong></div><div><span>Pengeluaran</span><strong>{money(reportExpense)}</strong></div></div>
    {mode==="sales" && <><div className="dashboard-grid"><div className="panel"><PanelTitle title="Sales Trend" action={`${period}D`} /><LineChart transactions={rows}/></div><div className="panel"><PanelTitle title="Top 5 Menu" action="Terjual" />{topProducts.length?topProducts.map((p,i)=><div className="rank-row" key={p.name}><span className="rank">{i+1}</span><div className="rank-name"><b>{p.name}</b><small>{p.sold} sold • {money(p.revenue)}</small></div><div className="bar"><span style={{width:`${(p.sold/maxSold)*100}%`}}/></div></div>):<div className="empty-state"><BarChart3 size={28}/><b>Belum ada data</b></div>}</div></div>
      <div className="panel"><PanelTitle title="Detail Transaksi" action={`${rows.length} transaksi`} />{rows.length?<div className="transaction-list">{rows.map(t=>{const d=new Date(t.createdAt);return <details className="transaction-row" key={t.id}><summary><div><b>{t.id}</b><small>{d.toLocaleDateString("id-ID")} • {d.toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"})} • {t.payment} • {t.cashierName||"—"}</small></div><strong>{money(t.total)}</strong></summary><div className="transaction-detail"><div className="transaction-items">{t.items.map((i,idx)=><div key={`${t.id}-${i.productId}-${idx}`}><span>{i.name} × {i.qty}<small className="item-options"> {i.sugar||"Normal Sugar"} • {i.ice||"Normal Ice"}{i.itemNote?` • ${i.itemNote}`:""}</small></span><b>{money(i.price*i.qty)}</b></div>)}</div>{t.cashTendered&&<div className="transaction-meta"><span>Cash diterima</span><b>{money(t.cashTendered)}</b><span>Kembalian</span><b>{money(t.change||0)}</b></div>}{t.paymentNote&&<div className="payment-note"><b>Catatan pembayaran</b><span>{t.paymentNote}</span></div>}<button className="secondary-btn transaction-print" onClick={(e)=>{e.preventDefault();printTransaction(t,businessSettings,appSettings,language)}}><Printer size={15}/> {language==="EN"?"Print receipt":"Cetak struk"}</button></div></details>})}</div>:<div className="empty-state"><ReceiptText size={28}/><b>Belum ada transaksi</b></div>}</div></>}
    {mode==="daily" && <><div className="panel"><PanelTitle title="Penjualan per Hari" action={`${daily.length} hari`} />{daily.length?<div className="report-table"><div className="report-table-head"><span>Tanggal</span><span>Orders</span><span>Items</span><span>Penjualan</span></div>{daily.map(d=><div className="report-table-row" key={d.date}><span>{formatBusinessDate(d.date)}</span><strong>{d.orders}</strong><span>{d.items}</span><strong>{money(d.revenue)}</strong></div>)}</div>:<div className="empty-state">Belum ada penjualan</div>}</div><div className="panel"><PanelTitle title="Ringkasan Harian" action="Cash Drawer"/><div className="summary-list"><span>Cash Drawer Awal <b>{shiftReports.filter(r=>r.businessDate===daily[0]?.date)[0] ? money(shiftReports.filter(r=>r.businessDate===daily[0]?.date)[0].openingCash) : "—"}</b></span><span>Total Transaksi <b>{orders}</b></span><span>Cash <b>{money(cash)}</b></span><span>QRIS <b>{money(qris)}</b></span><span>Transfer <b>{money(transfer)}</b></span><span>Cash In <b>{money(cashMovements.filter(x=>new Date(x.createdAt).getTime()>=cutoff&&x.type==="CASH_IN").reduce((a,x)=>a+Number(x.amount||0),0))}</b></span><span>Pengeluaran / Cash Out <b>{money(reportExpense)}</b></span><span>Net Sales <b>{money(revenue-reportExpense)}</b></span></div></div><div className="panel"><PanelTitle title="Settlement & Selisih" action={`${shiftReports.length} shift`} />{shiftReports.length?<div className="transaction-list">{shiftReports.filter(r=>new Date(r.closedAt||r.openedAt).getTime()>=cutoff).map(r=><div className="transaction-row" key={r.id}><div className="transaction-row-static"><div><b>{r.businessDate} • {r.cashierName}</b><small>{r.reconciliationStatus || r.status} • {r.reconciliationNote || "Tidak ada catatan selisih"}</small></div><strong>{r.difference>0?`+${money(r.difference)}`:money(r.difference||0)}</strong></div></div>)}</div>:<div className="empty-state">Belum ada settlement</div>}</div></>}
    {mode==="settlement" && <><div className="panel"><PanelTitle title="Shift yang sudah di-settle" action={`${shiftReports.length} laporan`} />{shiftReports.length?<div className="transaction-list">{shiftReports.map(r=><details className="transaction-row" key={r.id}><summary><div><b>{r.businessDate} • {r.cashierName}</b><small>{r.id} • {r.status}</small></div><strong>{money(r.totalSales)}</strong></summary><div className="transaction-detail"><div className="summary-list"><span>Cash drawer awal <b>{money(r.openingCash)}</b></span><span>Transaksi <b>{r.transactions}</b></span><span>Cash sales <b>{money(r.cashSales)}</b></span><span>Cash in <b>{money(r.cashIn)}</b></span><span>Pengeluaran <b>{money(r.cashOut)}</b></span><span>Expected cash <b>{money(r.expectedCash)}</b></span><span>Actual cash <b>{money(r.actualCash)}</b></span><span>Selisih <b>{money(r.difference)}</b></span></div></div></details>)}</div>:<div className="empty-state"><BarChart3 size={28}/><b>Belum ada settlement</b><span>Setelah Close Shift, laporan harian akan muncul di sini.</span></div>}</div></>}
    <div className="panel"><PanelTitle title="Inventory Health" action="Live" />{ingredients.map(i=>{const low=i.stock<=i.min;return <div className="stock-row" key={i.id}><div><b>{i.name}</b><small>{Number(i.stock).toLocaleString("id-ID")} {i.unit}</small></div><div className="stock-bar"><span className={low?"low":""} style={{width:`${Math.min(100,(i.stock/Math.max(i.min*2,1))*100)}%`}}/></div><span className={low?"status warn":"status ok"}>{low?"Low":"OK"}</span></div>})}</div>
  </section>;
}

function SettingsPage({ language, setLanguage, appSettings, setAppSettings, onCloseShift, onOpenSetting, showToast }) {
  return <section>
    <div className="page-heading">
      <div>
        <p className="eyebrow">SETTINGS</p>
        <h1>Pengaturan arsPOS</h1>
        <p className="muted">Semua konfigurasi bisnis tanpa coding.</p>
      </div>
    </div>
    <div className="settings-grid">
      <SettingCard icon={<Store/>} title="Business Profile" desc="Nama, logo, alamat, kontak" onClick={()=>onOpenSetting("business")} />
      <SettingCard icon={<CreditCard/>} title="Payment Settings" desc="Cash, QRIS, Transfer" onClick={()=>onOpenSetting("payment")} />
      <SettingCard icon={<Printer/>} title="Thermal Printer" desc="58mm / 80mm, Bluetooth" onClick={()=>onOpenSetting("printer")} />
      <SettingCard icon={<ReceiptText/>} title="Receipt Settings" desc="Thermal & digital receipt" onClick={()=>onOpenSetting("receipt")} />
      <SettingCard icon={<Package/>} title="Inventory & HPP" desc="Recipe, stock, cost, margin" onClick={()=>onOpenSetting("inventory")} />
      <SettingCard icon={<WalletCards/>} title="Operasional" desc={`Cash awal ${money(appSettings.operations.defaultCashStart)}`} onClick={()=>onOpenSetting("operations") } />
      <SettingCard icon={<UserRound/>} title="Security / PIN" desc="PIN kasir untuk login" onClick={()=>onOpenSetting("security")} />
      <SettingCard icon={<Globe2/>} title="Language" desc={`Saat ini: ${language === "ID" ? "Indonesia" : "English"}`} onClick={()=>onOpenSetting("language")} />
      <SettingCard icon={<SlidersHorizontal/>} title="Appearance" desc={appSettings.appearance?.theme === "dark" ? "Dark mode aktif" : "Light mode aktif"} onClick={()=>onOpenSetting("appearance")} />
    </div>
    <div className="danger-panel">
      <div><b>Close Shift</b><span>Tutup shift dan hitung cash drawer.</span></div>
      <button className="secondary-btn danger" onClick={onCloseShift}>CLOSE SHIFT</button>
    </div>
  </section>;
}

function SettingsDetail({ type, language, setLanguage, businessSettings, setBusinessSettings, appSettings, setAppSettings, setCashStart, cashierName, setCashierName, businessDate, setBusinessDate, expenses, setExpenses, onBack, showToast, ingredients, setIngredients, setCashMovements, setStockMovements, persistCloudNow }) {
  const configs = {
    business: {
      eyebrow: "BUSINESS PROFILE",
      title: "Profil bisnis",
      desc: "Identitas Street Coffee yang tampil di arsPOS dan receipt.",
      icon: <Store/>
    },
    payment: {
      eyebrow: "PAYMENT SETTINGS",
      title: "Metode pembayaran",
      desc: "Atur metode pembayaran yang tersedia di kasir.",
      icon: <CreditCard/>
    },
    printer: {
      eyebrow: "THERMAL PRINTER",
      title: "Printer thermal",
      desc: "Siapkan printer Bluetooth untuk receipt fisik.",
      icon: <Printer/>
    },
    receipt: {
      eyebrow: "RECEIPT SETTINGS",
      title: "Pengaturan receipt",
      desc: "Atur receipt thermal dan digital.",
      icon: <ReceiptText/>
    },
    inventory: {
      eyebrow: "INVENTORY & HPP",
      title: "Inventory & HPP",
      desc: "Atur dasar stok, resep, biaya bahan, dan margin.",
      icon: <Package/>
    },
    language: {
      eyebrow: "LANGUAGE",
      title: "Bahasa aplikasi",
      desc: "Pilih bahasa yang digunakan oleh arsPOS.",
      icon: <Globe2/>
    },
    appearance: { eyebrow: "APPEARANCE", title: "Tampilan", desc: "Pilih tema nyaman untuk mata.", icon: <SlidersHorizontal/> },
    security: { eyebrow: "SECURITY", title: "Security & PIN", desc: "PIN kasir tersimpan sebagai hash di cloud.", icon: <UserRound/> }
  };
  const c = configs[type] || configs.business;

  const [businessDraft, setBusinessDraft] = useState(businessSettings);
  const [settingsDraft, setSettingsDraft] = useState(() => mergeSettings(appSettings));
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  useEffect(() => { if (type === "business") setBusinessDraft(businessSettings); if (type !== "business") setSettingsDraft(mergeSettings(appSettings)); }, [type, businessSettings, appSettings]);

  const save = async () => {
    if (type === "business") {
      setBusinessSettings(businessDraft);
      await persistCloudNow?.({ businessSettings: businessDraft });
    } else if (type === "security") {
      if (newPin && !/^\d{4}$/.test(newPin)) return showToast("PIN harus 4 digit");
      if (newPin !== confirmPin) return showToast("Konfirmasi PIN tidak sama");
      if (newPin) {
        const pinHash = await sha256(newPin);
        const nextSettings = { ...appSettings, security: { ...appSettings.security, pinHash } };
        setAppSettings(nextSettings);
        await persistCloudNow?.({ appSettings: nextSettings });
      }
    } else if (type !== "language") {
      setAppSettings(settingsDraft);
      await persistCloudNow?.({ appSettings: settingsDraft });
    }
    showToast("Pengaturan berhasil disimpan ke cloud");
    onBack();
  };

  return <section className="settings-detail">
    <div className="detail-heading">
      <button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Kembali ke Settings</button>
      <div className="detail-icon">{c.icon}</div>
      <p className="eyebrow">{c.eyebrow}</p>
      <h1>{c.title}</h1>
      <p className="muted">{c.desc}</p>
    </div>

    {type === "business" && <div className="settings-form panel">
      <div className="form-grid">
        <label>Nama bisnis<input value={businessDraft.name} onChange={e=>setBusinessDraft({...businessDraft,name:e.target.value})} /></label>
        <label>Nama di receipt<input value={businessDraft.receiptName} onChange={e=>setBusinessDraft({...businessDraft,receiptName:e.target.value})} /></label>
        <label>No. WhatsApp<input value={businessDraft.whatsapp} onChange={e=>setBusinessDraft({...businessDraft,whatsapp:e.target.value})} /></label>
        <label>Alamat<input value={businessDraft.address} onChange={e=>setBusinessDraft({...businessDraft,address:e.target.value})} /></label>
      </div>
      <div className="setting-toggle"><div><b>Tampilkan nama bisnis di receipt</b><small>Aktifkan identitas bisnis pada thermal/digital receipt.</small></div><input type="checkbox" checked={businessDraft.showNameOnReceipt} onChange={e=>setBusinessDraft({...businessDraft,showNameOnReceipt:e.target.checked})} /></div>
    </div>}

    {type === "payment" && <div className="settings-form panel">
      {["cash", "qris", "transfer"].map(key => <div className="setting-toggle" key={key}><div><b>{key.toUpperCase()}</b><small>{key === "cash" ? "Pembayaran tunai dan cash drawer." : key === "qris" ? "QRIS dinamis melalui payment gateway." : "Virtual Account / transfer melalui payment gateway."}</small></div><input type="checkbox" checked={settingsDraft.payment[key]} onChange={e=>setSettingsDraft({...settingsDraft,payment:{...settingsDraft.payment,[key]:e.target.checked}})} /></div>)}
    </div>}

    {type === "printer" && <div className="settings-form panel">
      <label>Ukuran kertas<select value={settingsDraft.printer.paper} onChange={e=>setSettingsDraft({...settingsDraft,printer:{...settingsDraft.printer,paper:e.target.value}})}><option>58mm</option><option>80mm</option></select></label>
      <label>Connection<select value={settingsDraft.printer.connection} onChange={e=>setSettingsDraft({...settingsDraft,printer:{...settingsDraft.printer,connection:e.target.value}})}><option>Bluetooth</option><option>USB</option><option>Network</option></select></label>
      <div className="printer-test"><div><b>Printer status</b><small>Physical connection not tested yet</small></div><button className="secondary-btn" onClick={()=>showToast("Printer test akan diaktifkan setelah hardware tersedia")}>TEST PRINT</button></div>
    </div>}

    {type === "receipt" && <div className="settings-form panel">
      <div className="setting-toggle"><div><b>Thermal receipt</b><small>Print receipt setelah pembayaran.</small></div><input type="checkbox" checked={settingsDraft.receipt.thermal} onChange={e=>setSettingsDraft({...settingsDraft,receipt:{...settingsDraft.receipt,thermal:e.target.checked}})} /></div>
      <div className="setting-toggle"><div><b>Digital receipt</b><small>Siapkan receipt digital untuk customer.</small></div><input type="checkbox" checked={settingsDraft.receipt.digital} onChange={e=>setSettingsDraft({...settingsDraft,receipt:{...settingsDraft.receipt,digital:e.target.checked}})} /></div>
      <label>Footer receipt<textarea value={settingsDraft.receipt.footer} onChange={e=>setSettingsDraft({...settingsDraft,receipt:{...settingsDraft.receipt,footer:e.target.value}})} /></label>
    </div>}

    {type === "inventory" && <div className="settings-form panel">
      <div className="info-banner"><Package size={19}/><span><b>Automatic HPP</b><small>HPP dihitung dari cost bahan × takaran resep.</small></span></div>
      <div className="form-grid">
        <label>Satuan berat<select value={settingsDraft.inventory.weightUnit} onChange={e=>setSettingsDraft({...settingsDraft,inventory:{...settingsDraft.inventory,weightUnit:e.target.value}})}><option>gram</option><option>kg</option></select></label>
        <label>Satuan cairan<select value={settingsDraft.inventory.liquidUnit} onChange={e=>setSettingsDraft({...settingsDraft,inventory:{...settingsDraft.inventory,liquidUnit:e.target.value}})}><option>ml</option><option>liter</option></select></label>
        <label>Warning stok (%)<input type="number" value={settingsDraft.inventory.warningPercent} onChange={e=>setSettingsDraft({...settingsDraft,inventory:{...settingsDraft.inventory,warningPercent:Number(e.target.value)}})} /></label>
        <label>Default margin (%)<input type="number" value={settingsDraft.inventory.defaultMargin} onChange={e=>setSettingsDraft({...settingsDraft,inventory:{...settingsDraft.inventory,defaultMargin:Number(e.target.value)}})} /></label>
      </div>
    </div>}

    {type === "operations" && <div className="settings-form panel"><div className="form-grid"><label>Default cash awal<input type="number" value={settingsDraft.operations.defaultCashStart} onChange={e=>setSettingsDraft({...settingsDraft,operations:{...settingsDraft.operations,defaultCashStart:Number(e.target.value)}})} /></label><label>Nama kasir default<input value={settingsDraft.cashier?.name || ""} onChange={e=>setSettingsDraft({...settingsDraft,cashier:{...settingsDraft.cashier,name:e.target.value}})} /></label><label>Tanggal kerja<input type="date" value={businessDate} onChange={e=>setBusinessDate(e.target.value)} /></label></div><p className="muted tiny">Tanggal kerja menjadi tanggal bisnis untuk shift baru. Saat shift aktif, tanggal shift tidak diubah oleh refresh/perangkat lain.</p><OperationsPage embedded ingredients={ingredients} setIngredients={setIngredients} setCashMovements={setCashMovements} setStockMovements={setStockMovements} expenses={expenses} setExpenses={setExpenses} onBack={()=>{}} showToast={showToast} /></div>}

    {type === "appearance" && <div className="settings-form panel"><div className="setting-toggle"><div><b>Dark mode</b><small>Kurangi cahaya putih dan gunakan tampilan abu-abu tie-dye yang lebih nyaman.</small></div><input type="checkbox" checked={settingsDraft.appearance?.theme === "dark"} onChange={e=>setSettingsDraft({...settingsDraft,appearance:{...settingsDraft.appearance,theme:e.target.checked?"dark":"light"}})} /></div></div>}

    {type === "security" && <div className="settings-form panel">
      <div className="info-banner"><UserRound size={19}/><span><b>PIN kasir</b><small>PIN login hanya diambil dari database cloud. Tidak ada PIN default lokal.</small></span></div>
      <div className="form-grid"><label>PIN baru<input inputMode="numeric" maxLength="4" type="password" value={newPin} onChange={e=>setNewPin(e.target.value.replace(/\D/g, "").slice(0,4))} placeholder="4 digit" /></label><label>Konfirmasi PIN<input inputMode="numeric" maxLength="4" type="password" value={confirmPin} onChange={e=>setConfirmPin(e.target.value.replace(/\D/g, "").slice(0,4))} placeholder="Ulangi PIN" /></label></div>
    </div>}

    {type === "language" && <div className="settings-form panel language-options">
      <button className={language === "ID" ? "selected" : ""} onClick={()=>setLanguage("ID")}><span className="lang-code">ID</span><div><b>Bahasa Indonesia</b><small>Gunakan Bahasa Indonesia di seluruh aplikasi.</small></div><span>{language === "ID" ? "✓" : ""}</span></button>
      <button className={language === "EN" ? "selected" : ""} onClick={()=>setLanguage("EN")}><span className="lang-code">EN</span><div><b>English</b><small>Use English throughout the application.</small></div><span>{language === "EN" ? "✓" : ""}</span></button>
    </div>}

    {type !== "language" && <button className="primary-btn save-settings" onClick={save}>SAVE SETTINGS</button>}
  </section>;
}

function SettingCard({ icon, title, desc, onClick }) {
  return <button className="setting-card" onClick={onClick}><span className="setting-icon">{icon}</span><span><b>{title}</b><small>{desc}</small></span><ChevronRight size={18}/></button>;
}

function OperationsPage({ cashMovements = [], ingredients, setIngredients, setCashMovements, setStockMovements, expenses = [], setExpenses, onBack, showToast, embedded = false }) {
  const [cashType,setCashType]=useState("CASH_IN"); const [cashAmount,setCashAmount]=useState(""); const [cashNote,setCashNote]=useState("");
  const [ingredientId,setIngredientId]=useState(ingredients?.[0]?.id || ""); const [stockQty,setStockQty]=useState(""); const [stockType,setStockType]=useState("RESTOCK"); const [stockNote,setStockNote]=useState("");
  const [expenseAmount,setExpenseAmount]=useState(""); const [expenseNote,setExpenseNote]=useState("");
  const saveCash=()=>{const amount=Number(cashAmount);if(!amount)return showToast("Nominal cash wajib diisi");setCashMovements(prev=>[...prev,{id:uid("CASH"),type:cashType,amount,note:cashNote,createdAt:new Date().toISOString()}]);setCashAmount("");setCashNote("");showToast("Pergerakan kas disimpan")};
  const saveStock=()=>{const qty=Number(stockQty);const id=Number(ingredientId);const item=ingredients.find(i=>i.id===id);if(!item||!qty)return showToast("Bahan dan jumlah wajib diisi");const signed=stockType==="RESTOCK"?qty:-qty;if(signed<0&&Number(item.stock)<Math.abs(signed))return showToast("Stok tidak cukup");setIngredients(prev=>prev.map(i=>i.id===id?{...i,stock:Number(i.stock)+signed}:i));setStockMovements(prev=>[...prev,{id:uid("STOCK"),type:stockType,ingredientId:id,qty:signed,note:stockNote,createdAt:new Date().toISOString()}]);setStockQty("");setStockNote("");showToast("Perubahan stok disimpan")};
  const saveExpense=()=>{const amount=Number(expenseAmount);if(!amount)return showToast("Nominal pengeluaran wajib diisi");setExpenses?.(prev=>[...prev,{id:uid("EXP"),amount,note:expenseNote,createdAt:new Date().toISOString()}]);setCashMovements(prev=>[...prev,{id:uid("CASH"),type:"CASH_OUT",amount,note:expenseNote,createdAt:new Date().toISOString(),source:"expense"}]);setExpenseAmount("");setExpenseNote("");showToast("Pengeluaran harian disimpan")};
  return <section className={embedded?"operations-embedded":""}><div className="detail-heading"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Kembali</button><p className="eyebrow">OPERATIONS</p><h1>Operasional harian</h1><p className="muted">Catat kas, pengeluaran, restock, dan waste. Semua ikut laporan settlement.</p></div>
    <div className="dashboard-grid"><div className="panel"><PanelTitle title="Cash In / Out" action="Drawer"/><label>Jenis<select value={cashType} onChange={e=>setCashType(e.target.value)}><option value="CASH_IN">Cash In</option><option value="CASH_OUT">Cash Out</option></select></label><label>Nominal<input type="number" value={cashAmount} onChange={e=>setCashAmount(e.target.value)} placeholder="Rp"/></label><label>Catatan<input value={cashNote} onChange={e=>setCashNote(e.target.value)} placeholder="Contoh: uang masuk / koreksi"/></label><button className="primary-btn" onClick={saveCash}><WalletCards size={16}/> SIMPAN CASH MOVEMENT</button></div>
      <div className="panel"><PanelTitle title="Pengeluaran Harian" action={`${expenses.length} tercatat`}/><label>Nominal<input type="number" value={expenseAmount} onChange={e=>setExpenseAmount(e.target.value)} placeholder="Rp"/></label><label>Catatan<input value={expenseNote} onChange={e=>setExpenseNote(e.target.value)} placeholder="Contoh: beli es / listrik"/></label><button className="primary-btn" onClick={saveExpense}><Banknote size={16}/> SIMPAN PENGELUARAN</button></div></div>
    <div className="panel"><PanelTitle title="Restock / Waste" action="Inventory"/><div className="form-grid"><label>Bahan<select value={ingredientId} onChange={e=>setIngredientId(e.target.value)}>{ingredients.map(i=><option key={i.id} value={i.id}>{i.name} ({i.stock} {i.unit})</option>)}</select></label><label>Jenis<select value={stockType} onChange={e=>setStockType(e.target.value)}><option value="RESTOCK">Restock (+)</option><option value="WASTE">Waste / Rusak (-)</option></select></label><label>Jumlah<input type="number" step="0.1" value={stockQty} onChange={e=>setStockQty(e.target.value)}/></label><label>Catatan<input value={stockNote} onChange={e=>setStockNote(e.target.value)} placeholder="Contoh: susu tumpah"/></label></div><button className="primary-btn" onClick={saveStock}><Package size={16}/> SIMPAN STOCK MOVEMENT</button></div>
    <div className="panel"><PanelTitle title="Riwayat Cash In / Cash Out" action={`${cashMovements.length} catatan`}/>{cashMovements.length ? <div className="transaction-list">{[...cashMovements].sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).map(m=><div className="transaction-row" key={m.id}><div><b>{m.type === "CASH_IN" ? "Cash In" : "Cash Out"}</b><small>{new Date(m.createdAt).toLocaleString("id-ID")} • {m.note || "Tanpa catatan"}</small></div><strong className={m.type === "CASH_IN" ? "cash-positive" : "cash-negative"}>{m.type === "CASH_IN" ? "+" : "-"}{money(m.amount)}</strong></div>)}</div> : <div className="empty-state"><WalletCards size={28}/><b>Belum ada pergerakan kas</b></div>}</div>
  </section>;
}

function CloseShift({ cashStart, cashActual, setCashActual, cashCountNote, setCashCountNote, transactions, cashMovements = [], businessDate, cashierName, shiftOpenedAt, onClose, onBack }) {
  const shiftTx=transactions.filter(t=>t.status==="PAID" && (shiftOpenedAt ? new Date(t.createdAt)>=new Date(shiftOpenedAt) : t.businessDate===businessDate));
  const shiftCashSales=shiftTx.filter(t=>t.payment==="Cash").reduce((s,t)=>s+t.total,0);
  const cashIn=cashMovements.filter(x=>x.type==="CASH_IN"&&(!shiftOpenedAt||new Date(x.createdAt)>=new Date(shiftOpenedAt))).reduce((s,x)=>s+Number(x.amount||0),0);
  const cashOut=cashMovements.filter(x=>x.type==="CASH_OUT"&&(!shiftOpenedAt||new Date(x.createdAt)>=new Date(shiftOpenedAt))).reduce((s,x)=>s+Number(x.amount||0),0);
  const totalSales=shiftTx.reduce((s,t)=>s+t.total,0);
  const expected=Number(cashStart)+shiftCashSales+cashIn-cashOut;
  const hasActual=cashActual !== "";
  const actual=Number(cashActual||0);
  const diff=actual-expected;
  const status=diff===0?"MATCHED":diff>0?"OVER":"SHORT";
  const statusLabel=status==="MATCHED"?"SESUAI":status==="OVER"?"LEBIH / OVER":"KURANG / SHORT";
  return <div className="center-screen"><div className="form-card wide"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Kembali</button><div className="eyebrow">CLOSE SHIFT / SETTLEMENT</div><h1>Settlement {businessDate}</h1><p className="muted">Kasir: <b>{cashierName}</b> • Semua angka diambil dari shift aktif.</p>
    <div className="summary-list"><span>Cash Drawer Awal <b>{money(cashStart)}</b></span><span>Cash Sales <b>{money(shiftCashSales)}</b></span><span>QRIS <b>{money(shiftTx.filter(t=>t.payment==="QRIS").reduce((s,t)=>s+t.total,0))}</b></span><span>Transfer <b>{money(shiftTx.filter(t=>t.payment==="Transfer").reduce((s,t)=>s+t.total,0))}</b></span><span>Total Transaksi <b>{shiftTx.length}</b></span><span>Total Penjualan <b>{money(totalSales)}</b></span><span>Cash In <b>{money(cashIn)}</b></span><span>Pengeluaran / Cash Out <b>{money(cashOut)}</b></span><span>Expected Cash <b>{money(expected)}</b></span></div>
    <label>Cash Count Aktual<input type="number" inputMode="numeric" min="0" value={cashActual} onChange={e=>setCashActual(e.target.value)} placeholder="Masukkan uang fisik yang dihitung" /></label>
    <div className={`difference ${hasActual?(status==="MATCHED"?"good":status==="OVER"?"over":"bad"):"neutral"}`}><span>{hasActual?statusLabel:"SELISIH"}</span><strong>{hasActual?(diff>=0?`+${money(diff)}`:money(diff)):"—"}</strong><small>{hasActual?(status==="MATCHED"?"Cash sesuai dengan sistem":status==="OVER"?"Uang fisik lebih dari expected cash":"Uang fisik kurang dari expected cash"):"Isi cash count untuk melihat hasil settlement"}</small></div>
    {hasActual && status!=="MATCHED" && <label>Catatan selisih <span className="required-mark">*</span><textarea rows="3" value={cashCountNote} onChange={e=>setCashCountNote(e.target.value)} placeholder="Contoh: salah memberi kembalian Rp10.000" /></label>}
    <button className="primary-btn" disabled={!hasActual || (status!=="MATCHED" && !cashCountNote.trim())} onClick={onClose}>✓ SETTLE & CLOSE SHIFT</button>
  </div></div>;
}

function Success({ transaction, businessSettings, appSettings, onNewOrder, onHome }) {
  const printReceipt=()=>window.print();
  return <div className="center-screen"><div className="success-card receipt-card"><div className="success-icon">✓</div><p className="eyebrow">PAYMENT SUCCESS</p><h1>{transaction?.id || "ORDER"}</h1><strong>{money(transaction?.total || 0)}</strong><p className="muted">{transaction?.payment || "Cash"} • {transaction?.cashierName || "—"}</p><div className="receipt-preview"><b>{businessSettings?.receiptName || businessSettings?.name || "Street Coffee"}</b><small>{businessSettings?.address || ""}</small><small>Kasir: {transaction?.cashierName || "—"}</small><small>Tanggal: {formatBusinessDate(transaction?.businessDate)} • {transaction ? new Date(transaction.createdAt).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}) : ""}</small>{transaction?.items?.map((i,idx)=><div key={idx}><span>{i.name} × {i.qty}<small>{i.sugar} • {i.ice}{i.itemNote?` • ${i.itemNote}`:""}</small></span><b>{money(i.price*i.qty)}</b></div>)}{transaction?.cashTendered&&<div><span>Cash diterima</span><b>{money(transaction.cashTendered)}</b><span>Kembalian</span><b>{money(transaction.change||0)}</b></div>}<small>{appSettings?.receipt?.footer || "Thank you!"}</small></div><div className="success-actions"><button className="primary-btn" onClick={printReceipt}><Printer size={16}/> CETAK / SIMPAN PDF</button><button className="secondary-btn" onClick={onNewOrder}>NEW ORDER</button><button className="secondary-btn" onClick={onHome}>HOME</button></div></div></div>;
}

function NavItem({ icon, label, active, onClick }) {
  return <button className={`nav-item ${active?"active":""}`} onClick={onClick}>{icon}<span>{label}</span></button>;
}