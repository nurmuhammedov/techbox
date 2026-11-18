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

const RangeChips = ({fallback = 'month'}: {fallback?: string}) => {
	const {paramsObject: {range = fallback}, addParams} = useSearchParams()
	return (
		<div className="flex" style={{gap: '.5rem', flexWrap: 'wrap', marginBottom: '1rem'}}>
			{RANGES.map(r => {
				const on = range === r.key
				return <button key={r.key} type="button" onClick={() => addParams({range: r.key}, 'page')} style={{
					padding: '.45rem 1rem', borderRadius: '.5rem', font: 'inherit', fontSize: '.875rem', cursor: 'pointer',
					border: `1px solid ${on ? 'var(--primary-blue, #2563eb)' : 'var(--gray-pale, #e2e8f0)'}`,
					background: on ? 'var(--primary-blue, #2563eb)' : '#fff', color: on ? '#fff' : '#1e293b'
				}}>{r.label}</button>
			})}
		</div>
	)
}

export default RangeChips
