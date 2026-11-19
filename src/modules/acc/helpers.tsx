import {CSSProperties, ReactNode} from 'react'
import {ISelectOption} from 'interfaces/form.interface'
import {ROLE_LIST} from 'constants/roles'
import {money, PAGE_BODY as PAGE_BODY_STYLE, STAT_GRID as STAT_GRID_STYLE} from 'modules/logistics/helpers'

export {Badge, date, index, money, PAGE_BODY, PAGE_FONT, STAT_GRID, StatCard} from 'modules/logistics/helpers'
import {Badge} from 'modules/logistics/helpers'

type Row = Record<string, any>
export type Amounts = {uzs?: string | number, usd?: string | number}

export const API = 'accounting/acc'

export const CURRENCIES: ISelectOption[] = [
	{value: 'uzs', label: 'UZS'},
	{value: 'usd', label: 'USD'}
]

export const PAYMENT_METHODS: ISelectOption[] = [
	{value: 'cash', label: 'Naqd pul'},
	{value: 'bank_transfer', label: 'Bank o‘tkazmasi'},
	{value: 'card', label: 'Plastik karta'},
	{value: 'terminal', label: 'Terminal'}
]

export const ACCOUNT_KINDS: ISelectOption[] = [
	{value: 'cash', label: 'Kassa'},
	{value: 'bank', label: 'Bank hisob raqami'},
	{value: 'terminal', label: 'Terminal / karta'}
]

export const DEPARTMENTS: ISelectOption[] = [
	{value: 'production', label: 'Ishlab chiqarish'},
	{value: 'admin', label: 'Ma’muriy'},
	{value: 'logistics', label: 'Logistika'},
	{value: 'sales', label: 'Savdo'},
	{value: 'warehouse', label: 'Ombor'},
	{value: 'finance', label: 'Moliya'},
	{value: 'hr', label: 'HR'}
]

export const SALARY_TYPES: ISelectOption[] = [
	{value: 'monthly', label: 'Oylik'},
	{value: 'daily', label: 'Kunlik'},
	{value: 'piecework', label: 'Ishbay'},
	{value: 'percent', label: 'Foiz'},
	{value: 'monthly_trips', label: 'Oylik+qatnov'}
]

export const RECEIPT_SOURCES: ISelectOption[] = [
	{value: 'customer_payment', label: 'Mijoz to‘lovi'},
	{value: 'advance', label: 'Mijoz avansi'},
	{value: 'other', label: 'Boshqa tushum'}
]

// Status → [label, colour]: one table for every list, so the same word has the same colour everywhere
const STATUS: Record<string, [string, string]> = {
	draft: ['Qoralama', '#64748b'],
	posted: ['Hisobga olingan', '#15803d'],
	cancelled: ['Bekor qilingan', '#b91c1c'],
	pending: ['Tasdiqlash kutilmoqda', '#b45309'],
	approved: ['Tasdiqlangan', '#1d4ed8'],
	rejected: ['Rad etilgan', '#b91c1c'],
	paid: ['To‘langan', '#15803d'],
	partially_paid: ['Qisman to‘langan', '#0369a1'],
	calculated: ['Hisoblangan', '#475569'],
	not_due: ['Muddati kelmagan', '#64748b'],
	due_soon: ['Muddati yaqin', '#b45309'],
	overdue: ['Muddati o‘tgan', '#b91c1c'],
	partial: ['Qisman to‘langan', '#0369a1'],
	p_applied: ['Qo‘llangan', '#0369a1'],
	p_partially_collected: ['Qisman undirilgan', '#0e7490'],
	p_collected: ['Undirilgan', '#15803d'],
	p_disputed: ['Nizoli', '#c2410c']
}

export const StatusBadge = ({status, label}: {status: string, label?: string}) => {
	const [text, color] = STATUS[status] ?? [label ?? status, '#64748b']
	return <Badge label={label ?? text} color={color}/>
}

export const statusOptions = (keys: string[], all = 'Status: barchasi'): ISelectOption[] =>
	[{value: '', label: all}, ...keys.map(k => ({value: k, label: STATUS[k]?.[0] ?? k}))]

const SYMBOL: Record<string, string> = {uzs: 'so‘m', usd: '$'}

// One amount with its currency: 1 200 000 so‘m, 350 $
export const cur = (value: unknown, currency = 'uzs') =>
	value === null || value === undefined || value === '' ? '-' : `${money(value)} ${SYMBOL[currency] ?? currency}`

// Both currencies kept apart (no exchange rate): shows so‘m, and dollars only when there are any
export const amounts = (v?: Amounts | null, zero = '0 so‘m') => {
	if (!v) return zero
	const parts = (['uzs', 'usd'] as const)
		.filter(c => Number(v[c] ?? 0) !== 0)
		.map(c => cur(v[c], c))
	return parts.length ? parts.join(' · ') : zero
}

export const AmountsCell = ({v, color}: {v?: Amounts | null, color?: string}) => (
	<span style={{whiteSpace: 'nowrap', color}}>{amounts(v)}</span>
)

export const labelOf = (options: ISelectOption[], value: unknown) =>
	options.find(o => o.value === value)?.label ?? (value as string) ?? '-'

export const isLeader = (user?: Row | null) =>
	!!user && (user.role === ROLE_LIST.ADMIN || (user.categories ?? []).includes('leader'))

const local = () => {
	const d = new Date()
	return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString()
}
export const today = () => local().slice(0, 10)
export const thisMonth = () => local().slice(0, 7)

// Plain number for API from a formatted input ("1 200 000" → "1200000")
export const num = (v: unknown) => v === null || v === undefined ? '' : String(v).replace(/\s/g, '')

// Date picker gives a Date or string, the API wants YYYY-MM-DD in local time
export const isoDate = (v: unknown): string | undefined => {
	if (!v) return undefined
	if (typeof v === 'string') return v.slice(0, 10)
	if (v instanceof Date) {
		const d = new Date(v.getTime() - v.getTimezoneOffset() * 60000)
		return d.toISOString().slice(0, 10)
	}
	return undefined
}

// Right-hand summary of a form: a small heading, then label above value
export const AsideTitle = ({children}: {children: ReactNode}) => (
	<div style={{fontWeight: 600, fontSize: '1rem', color: 'var(--navy-dark, #1e293b)', marginBottom: '1rem'}}>{children}</div>
)

export const Fact = ({label, value}: {label: string, value: ReactNode}) => (
	<div style={{marginBottom: '.9rem'}}>
		<div style={{color: '#64748b', fontSize: '.875rem'}}>{label}</div>
		<div style={{color: 'var(--navy-dark, #1e293b)', fontWeight: 600, fontSize: '1rem'}}>{value}</div>
	</div>
)

export const Note = ({children, style}: {children: ReactNode, style?: CSSProperties}) => (
	<div style={{background: '#eff6ff', color: '#475569', borderRadius: '.625rem', padding: '.8rem 1rem', fontSize: '.875rem', ...style}}>
		{children}
	</div>
)

// Stat cards row as on the Logistika and Jo‘natmalar pages
export const Stats = ({children, cols}: {children: ReactNode, cols?: number}) => (
	<div style={{...STAT_GRID_STYLE, ...(cols ? {gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`} : {}), marginBottom: '1rem'}}>{children}</div>
)

// After a change, refresh every list and summary whose endpoint starts with one of these
export const refreshKeys = (queryClient: {invalidateQueries: (f: {predicate: (q: {queryKey: readonly unknown[]}) => boolean}) => unknown}, ...prefixes: string[]) =>
	queryClient.invalidateQueries({
		predicate: (q) => typeof q.queryKey[0] === 'string' && prefixes.some(p => (q.queryKey[0] as string).startsWith(p))
	})

// Page body as on the Logistika pages: the app font (set per component, not on body) and a table that fills the height
export const Page = ({children}: {children: ReactNode}) => (
	<div className="flex flex-col flex-1" style={PAGE_BODY_STYLE}>{children}</div>
)

// Amount in one currency that does not wrap inside a table cell
export const Money = ({v, c = 'uzs'}: {v: unknown, c?: string}) => <span style={{whiteSpace: 'nowrap'}}>{cur(v, c)}</span>

// A sum in a stat card: a notch smaller than a count, so long amounts fit five cards in a row
export const StatAmount = ({v}: {v?: Amounts | null}) => <span style={{fontSize: '1.375rem'}}>{amounts(v)}</span>

// Who enters and who approves — the same block as on the penalty page, for every place that needs approval
export const Authority = ({title = 'Vakolatlar — kim kiritadi, kim tasdiqlaydi', rows, note}: {title?: string, rows: [string, ReactNode][], note?: string}) => (
	<div style={{background: '#fff', borderRadius: '.75rem', padding: '1.25rem 1.5rem', border: '1px solid var(--gray-pale, #e2e8f0)'}}>
		<b>{title}</b>
		{rows.map(([label, value]) => (
			<div key={label} className="flex justify-between" style={{padding: '.7rem 0', borderBottom: '1px solid var(--gray-pale, #e2e8f0)', gap: '1rem'}}>
				<span style={{color: '#64748b'}}>{label}</span><span style={{fontWeight: 500, textAlign: 'right'}}>{value}</span>
			</div>
		))}
		{note && <div style={{color: '#64748b', fontSize: '.85rem', marginTop: '.75rem'}}>{note}</div>}
	</div>
)

export const Leader = () => <span style={{color: '#1d4ed8'}}>Rahbar</span>
