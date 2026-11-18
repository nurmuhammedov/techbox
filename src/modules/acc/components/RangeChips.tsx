import {Tab} from 'components'
import {useSearchParams} from 'hooks'

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

// Kunlik / Haftalik / Oylik / Choraklik / Yillik → start_date, end_date (Figma ACC-08)
export const RANGES: {key: string, label: string, range: () => [Date, Date]}[] = [
	{key: 'day', label: 'Kunlik', range: () => [new Date(), new Date()]},
	{key: 'week', label: 'Haftalik', range: () => {
		const d = new Date(), s = new Date(d)
		s.setDate(d.getDate() - ((d.getDay() + 6) % 7))
		return [s, d]
	}},
	{key: 'month', label: 'Oylik', range: () => {
		const d = new Date()
		return [new Date(d.getFullYear(), d.getMonth(), 1), d]
	}},
	{key: 'quarter', label: 'Choraklik', range: () => {
		const d = new Date()
		return [new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1), d]
	}},
	{key: 'year', label: 'Yillik', range: () => {
		const d = new Date()
		return [new Date(d.getFullYear(), 0, 1), d]
	}}
]

export const useRange = (fallback = 'month') => {
	const {paramsObject: {range = fallback}} = useSearchParams()
	const [s, e] = (RANGES.find(r => r.key === range) ?? RANGES[2]).range()
	return {start_date: iso(s), end_date: iso(e), range: range as string}
}

// The app's tab row (as on Logistika / Jo'natmalar), bound to ?range=
const RangeChips = ({fallback = 'month'}: {fallback?: string}) => (
	<Tab query="range" fallbackValue={fallback} tabs={RANGES.map(r => ({value: r.key, label: r.label}))}/>
)

export default RangeChips
