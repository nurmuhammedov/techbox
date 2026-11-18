import {CSSProperties, ReactNode} from 'react'
import {ISelectOption} from 'interfaces/form.interface'
import {ROLE_LIST} from 'constants/roles'
import {money} from 'modules/logistics/helpers'

export {Badge, date, index, money, PAGE_BODY, PAGE_FONT, STAT_GRID, StatCard} from 'modules/logistics/helpers'

type Row = Record<string, any>
export type Amounts = {uzs?: string | number, usd?: string | number}

export const CURRENCIES: ISelectOption[] = [
	{value: 'uzs', label: 'So‘m'},
	{value: 'usd', label: 'Dollar ($)'}
]

export const PAYMENT_METHODS: ISelectOption[] = [
	{value: 'cash', label: 'Naqd'},
	{value: 'bank_transfer', label: 'Pul o‘tkazish'},
	{value: 'card', label: 'Karta'}
]

export const SALARY_TYPES: ISelectOption[] = [
	{value: 'monthly', label: 'Oylik'},
	{value: 'daily', label: 'Kunlik'},
	{value: 'advance', label: 'Avans'},
	{value: 'bonus', label: 'Mukofot'}
]

export const UNITS: ISelectOption[] = ['litr', 'm³', 'kg', 'tonna', 'dona', 'xizmat', 'kVt·soat', 'metr']
	.map(u => ({value: u, label: u}))

export const DEBT_STATUSES: ISelectOption[] = [
	{value: '', label: 'Holat: Barchasi'},
	{value: 'debtor', label: 'Qarzdorlar'},
	{value: 'clear', label: 'Qarzi yo‘q'},
	{value: 'overpaid', label: 'Haqdorlar (ortiqcha to‘lagan)'}
]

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

export const today = () => new Date().toISOString().slice(0, 10)
export const thisMonth = () => new Date().toISOString().slice(0, 7)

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

export const CARD: CSSProperties = {background: '#fff', borderRadius: '1rem', border: '1px solid var(--gray-pale)'}

export const Panel = ({title, children, style}: {title?: ReactNode, children: ReactNode, style?: CSSProperties}) => (
	<div style={{...CARD, padding: '1.25rem 1.5rem', ...style}}>
		{title && <div style={{fontWeight: 600, fontSize: '1.0625rem', color: '#1e293b', marginBottom: '1rem'}}>{title}</div>}
		{children}
	</div>
)

export const Note = ({children}: {children: ReactNode}) => (
	<div style={{background: '#eff6ff', color: '#475569', borderRadius: '.75rem', padding: '1rem 1.25rem', fontSize: '.875rem'}}>
		{children}
	</div>
)

// Label above, value below: the right-hand summary panels of the forms
export const Fact = ({label, value}: {label: string, value: ReactNode}) => (
	<div style={{marginBottom: '.9rem'}}>
		<div style={{color: '#64748b', fontSize: '.8125rem'}}>{label}</div>
		<div style={{color: '#1e293b', fontWeight: 600, fontSize: '1rem'}}>{value}</div>
	</div>
)

export const PageHead = ({title, subtitle}: {title: string, subtitle?: string}) => (
	<div style={{marginBottom: '1rem'}}>
		<div style={{fontSize: '1.625rem', fontWeight: 700, color: '#1e293b'}}>{title}</div>
		{subtitle && <div style={{color: '#64748b', fontSize: '.875rem'}}>{subtitle}</div>}
	</div>
)

// After a change, refresh every list and summary whose endpoint starts with one of these
export const refreshKeys = (queryClient: {invalidateQueries: (f: {predicate: (q: {queryKey: readonly unknown[]}) => boolean}) => unknown}, ...prefixes: string[]) =>
	queryClient.invalidateQueries({
		predicate: (q) => typeof q.queryKey[0] === 'string' && prefixes.some(p => (q.queryKey[0] as string).startsWith(p))
	})
