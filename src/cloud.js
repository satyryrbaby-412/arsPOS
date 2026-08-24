import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloudEnabled = Boolean(url && key);
export const supabase = cloudEnabled ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
export const storeKey = import.meta.env.VITE_STORE_KEY || 'street-coffee-main';
export const businessId = import.meta.env.VITE_BUSINESS_ID || '48284814-3993-4719-8dcd-f8d80101250a';

export async function loadCloudState() {
  if (!cloudEnabled) return null;

  // pos_state is the authoritative cross-device store. Do not make login
  // depend on the optional businesses row being readable.
  const { data: stateRow, error: stateError } = await supabase
    .from('pos_state')
    .select('state, updated_at')
    .eq('store_key', storeKey)
    .maybeSingle();

  if (stateError) {
    console.error('arsPOS cloud state load failed:', stateError);
    throw stateError;
  }

  const state = stateRow?.state ? { ...stateRow.state } : {};
  let businessFound = false;

  // Business profile is enrichment only. If RLS/schema does not expose it,
  // the POS must still be able to load PIN/settings from pos_state.
  try {
    const { data: business, error: businessError } = await supabase
      .from('businesses')
      .select('name,receipt_name,phone,address,language,default_margin,stock_warning_percent,settings,pin_hash')
      .eq('id', businessId)
      .maybeSingle();

    if (!businessError && business) {
      businessFound = true;
      state.businessSettings = {
        ...(state.businessSettings || {}),
        name: business.name || state.businessSettings?.name || 'Street Coffee',
        receiptName: business.receipt_name || state.businessSettings?.receiptName || business.name || 'Street Coffee',
        whatsapp: business.phone || state.businessSettings?.whatsapp || '',
        address: business.address || state.businessSettings?.address || '',
        showNameOnReceipt: state.businessSettings?.showNameOnReceipt ?? true
      };
      if (!state.language && business.language) state.language = business.language === 'en' ? 'EN' : 'ID';
      // pos_state is authoritative for appSettings (including PIN).
      // The businesses row is enrichment only. Never let an old/default
      // businesses.settings or businesses.pin_hash overwrite the cloud
      // state that the login flow reads.
      state.appSettings = {
        ...(state.appSettings || {}),
        inventory: {
          ...(state.appSettings?.inventory || {}),
          defaultMargin: Number(state.appSettings?.inventory?.defaultMargin ?? business.default_margin ?? 60),
          warningPercent: Number(state.appSettings?.inventory?.warningPercent ?? business.stock_warning_percent ?? 20)
        }
      };
    } else if (businessError) {
      console.warn('arsPOS business profile unavailable; continuing with pos_state:', businessError.message);
    }
  } catch (error) {
    console.warn('arsPOS business enrichment failed; continuing with pos_state:', error?.message);
  }

  return (stateRow || businessFound) ? state : null;
}

let cloudSaveQueue = Promise.resolve();
let lastCloudWriteAt = 0;

export async function saveCloudState(state) {
  if (!cloudEnabled) return;
  cloudSaveQueue = cloudSaveQueue.catch(() => {}).then(async () => {
    const updatedAt = new Date().toISOString();
    const payload = { ...state, _cloud: { version: 3, updatedAt } };
    const { error } = await supabase
      .from('pos_state')
      .upsert({ store_key: storeKey, state: payload, updated_at: updatedAt }, { onConflict: 'store_key' });
    if (error) {
      console.error('arsPOS cloud state save failed:', error);
      throw error;
    }
    lastCloudWriteAt = Date.now();
  });
  return cloudSaveQueue;
}

export function subscribeCloudState(onState) {
  if (!cloudEnabled) return () => {};
  const channel = supabase.channel(`arspos-${storeKey}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pos_state', filter: `store_key=eq.${storeKey}` }, payload => {
      const incoming = payload?.new?.state;
      if (!incoming) return;
      const incomingTime = Date.parse(incoming?._cloud?.updatedAt || "") || 0;
      if (incomingTime && incomingTime <= lastCloudWriteAt) return;
      onState(incoming);
    })
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}
