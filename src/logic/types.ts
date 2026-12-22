// The shape of the saved data. Loose on purpose for now (old backups carry extra fields);
// it gets tightened when data/ moves out of index.html.
export interface Payment { amount: number | string; method?: string; date: string; note?: string }
export interface Payout { name: string; amount?: number | string; pct?: number; rule?: boolean }
export interface Invoice { number?: number; sentAt?: string; terms?: number | string; items?: any[] | null; auto?: boolean; manual?: boolean; from?: string; notes?: string }
export interface Gig {
  id: string; no?: number; title: string; date: string; start?: string; end?: string; loadIn?: string; call?: string;
  clientId?: string; venueId?: string; roomId?: string; venue?: string; address?: string;
  act: string; lineupId?: string; pay: number | string; status: string; notes?: string;
  payments?: Payment[]; payouts?: Payout[]; invoice?: Invoice | null;
  tips?: number | string | null; pool?: number | string; poolN?: number | string;
  terms?: number | string | null; splitLock?: boolean; cx?: boolean; later?: string; needsInfo?: boolean;
  linkId?: string; locks?: Record<string, boolean>; seriesId?: string; calKey?: string; calSrc?: string; tplId?: string;
  [extra: string]: any;
}
export interface SplitRule { id?: string; min?: number | string | null; max?: number | string | null; top?: { who: string; amount?: number | string; pct?: number }[]; rest?: "even" | Record<string, number | string> }
export interface Lineup { id: string; name?: string; members: string[]; [extra: string]: any }
export interface Band { id: string; name: string; short?: string; invoiceAs?: string; lineups: Lineup[]; rules?: SplitRule[]; [extra: string]: any }
export interface Client { id: string; name: string; contacts: any[]; terms?: number | string | null; autoInvoice?: boolean; diamond?: boolean; [extra: string]: any }
export interface Venue { id: string; name: string; address?: string; rooms: { id: string; name: string }[]; [extra: string]: any }
export interface Musician { id: string; name: string; me?: boolean; [extra: string]: any }
export interface LinkRule { id: string; name: string; months: number[]; set: Record<string, any> }
export interface Link { id: string; name: string; match?: string; d: Record<string, any>; rules?: LinkRule[]; tipFloor?: number | string; tipRules?: { id: string; name: string; months: number[]; amount: number | string }[]; notes?: string }
export interface Data {
  gigs: Gig[]; clients: Client[]; venues: Venue[]; musicians: Musician[]; bands: Band[];
  links?: Link[]; templates?: any[]; templatesOld?: any[];
  settings: { cut: { silver: number; gold: number; diamondGig: number; v?: number }; terms?: number | string; tipFloor?: number | string; nextNo?: number; [extra: string]: any };
  [extra: string]: any;
}
