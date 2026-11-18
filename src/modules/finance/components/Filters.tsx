import {FilterInput, Select} from 'components'
import {useSearchParams} from 'hooks'
import {ISelectOption} from 'interfaces/form.interface'
import {CSSProperties, ReactNode} from 'react'
import {getSelectValue} from 'utilities/common'

const BAR: CSSProperties = {
	display: 'flex', flexWrap: 'wrap', gap: '.75rem', alignItems: 'flex-end',
	background: '#fff', border: '1px solid var(--gray-pale)', borderRadius: '1rem', padding: '.9rem 1rem',
	marginBottom: '1rem'
}
const NATIVE: CSSProperties = {
	height: '4rem', border: '1px solid var(--gray-pale, #e2e8f0)', borderRadius: '.6rem', padding: '0 1rem',
	font: 'inherit', fontSize: '.9375rem', color: '#1e293b', background: '#f8fafc'
}

export const FilterBar = ({children}: {children: ReactNode}) => <div style={BAR}>{children}</div>

export const SearchFilter = ({placeholder}: {placeholder: string}) => (
	<div style={{minWidth: '18rem', flex: '1 1 18rem'}}><FilterInput id="search" query="search" placeholder={placeholder}/></div>
)

// A select bound to one URL query parameter; an empty value removes it
export const QuerySelect = ({query, options, width = '16rem'}: {query: string, options: ISelectOption[], width?: string}) => {
	const {paramsObject, addParams, removeParams} = useSearchParams()
	const value = (paramsObject[query] as string) ?? ''
	return (
		<div style={{width}}>
			<Select
				id={`filter-${query}`}
				options={options}
				value={getSelectValue(options, value)}
				defaultValue={getSelectValue(options, value)}
				handleOnChange={(v) => (v === '' || v === null || v === undefined ? removeParams(query) : addParams({[query]: String(v)}, 'page'))}
			/>
		</div>
	)
}

// Native month / date inputs: small, keyboard friendly, no extra dependencies
export const QueryInput = ({query, type, title}: {query: string, type: 'month' | 'date', title: string}) => {
	const {paramsObject, addParams, removeParams} = useSearchParams()
	return (
		<label style={{display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.8125rem', color: '#64748b'}}>
			{title}
			<input
				type={type}
				style={NATIVE}
				value={(paramsObject[query] as string) ?? ''}
				onChange={(e) => e.target.value ? addParams({[query]: e.target.value}, 'page') : removeParams(query)}
			/>
		</label>
	)
}

// Month, or a free date range: picking one clears the other
export const PeriodFilter = ({defaultMonth}: {defaultMonth?: string}) => {
	const {paramsObject, addParams, removeParams} = useSearchParams()
	const month = (paramsObject.month as string) ?? (paramsObject.start_date || paramsObject.end_date ? '' : defaultMonth ?? '')
	return (
		<>
			<label style={{display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.8125rem', color: '#64748b'}}>
				Davr (oy)
				<input type="month" style={NATIVE} value={month}
				       onChange={(e) => {
					       if (e.target.value) addParams({month: e.target.value}, 'start_date', 'end_date', 'page')
					       else removeParams('month')
				       }}/>
			</label>
			<label style={{display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.8125rem', color: '#64748b'}}>
				Dan
				<input type="date" style={NATIVE} value={(paramsObject.start_date as string) ?? ''}
				       onChange={(e) => e.target.value ? addParams({start_date: e.target.value}, 'month', 'page') : removeParams('start_date')}/>
			</label>
			<label style={{display: 'flex', flexDirection: 'column', gap: '.25rem', fontSize: '.8125rem', color: '#64748b'}}>
				Gacha
				<input type="date" style={NATIVE} value={(paramsObject.end_date as string) ?? ''}
				       onChange={(e) => e.target.value ? addParams({end_date: e.target.value}, 'month', 'page') : removeParams('end_date')}/>
			</label>
		</>
	)
}

// The period params to send: month, else start/end, else the default month
export const usePeriod = (defaultMonth?: string) => {
	const {paramsObject} = useSearchParams()
	const {month, start_date, end_date} = paramsObject as Record<string, string | undefined>
	if (month) return {month}
	if (start_date || end_date) return {start_date, end_date}
	return defaultMonth ? {month: defaultMonth} : {}
}
