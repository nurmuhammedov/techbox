import {DatePicker, FilterInput, Select} from 'components'
import {useSearchParams} from 'hooks'
import {ISelectOption} from 'interfaces/form.interface'
import {Calendar, ChevronLeft, ChevronRight} from 'lucide-react'
import {ReactNode, useEffect, useRef, useState} from 'react'
import {getSelectValue} from 'utilities/common'
import classes from 'modules/communals/screens/Table/Dashboard.module.scss'
import {thisMonth} from '../helpers'

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
const MONTHS_SHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyu', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek']

// Filters sit inside the table card, as on the Clients page
export const FilterRow = ({children}: {children: ReactNode}) => (
	<div className="flex gap-lg align-center" style={{padding: '.8rem .8rem .3rem .8rem', flexWrap: 'wrap'}}>
		{children}
	</div>
)

export const SearchFilter = ({placeholder}: {placeholder: string}) => (
	<FilterInput id="search" query="search" placeholder={placeholder}/>
)

// A select bound to one URL query parameter; an empty value removes it
export const QuerySelect = ({query, options, width = '18rem'}: {query: string, options: ISelectOption[], width?: string}) => {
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

// The month button and dropdown of the Communal statistics page, bound to ?month=YYYY-MM
export const MonthFilter = () => {
	const {paramsObject, addParams} = useSearchParams()
	const hasRange = Boolean(paramsObject.start_date || paramsObject.end_date)
	const month = (paramsObject.month as string) || thisMonth()
	const [y, m] = month.split('-').map(Number)
	const [open, setOpen] = useState(false)
	const [year, setYear] = useState(y)
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const close = (e: MouseEvent) => {
			if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
		}
		document.addEventListener('mousedown', close)
		return () => document.removeEventListener('mousedown', close)
	}, [])

	return (
		<div className="flex gap-lg align-center" style={{flexWrap: 'wrap'}}>
			<div style={{position: 'relative'}} ref={ref}>
				<button type="button" className={classes.monthYearTrigger}
				        style={hasRange ? {opacity: 0.65} : undefined}
				        onClick={() => {
					        setYear(y)
					        setOpen(!open)
				        }}>
					<Calendar size={18}/>
					<span>{hasRange ? 'Oy tanlash' : `${MONTHS[m - 1]} ${y}`}</span>
				</button>
				{open && (
					<div className={classes.monthDropdown} style={{right: 0}}>
						<div className={classes.dropdownHeader}>
							<button type="button" className={classes.yearButton} onClick={() => setYear(year - 1)}><ChevronLeft size={16}/></button>
							<span className={classes.yearLabel}>{year}</span>
							<button type="button" className={classes.yearButton} onClick={() => setYear(year + 1)}><ChevronRight size={16}/></button>
						</div>
						<div className={classes.monthsGrid}>
							{MONTHS_SHORT.map((name, i) => (
								<button key={name} type="button"
								        className={`${classes.monthButton} ${!hasRange && year === y && i === m - 1 ? classes.active : ''}`}
								        onClick={() => {
									        addParams({month: `${year}-${String(i + 1).padStart(2, '0')}`}, 'page', 'start_date', 'end_date')
									        setOpen(false)
								        }}>
									{name}
								</button>
							))}
						</div>
					</div>
				)}
			</div>
			<DateRange/>
		</div>
	)
}

// Free date range for the statement, with the app's date picker
export const DateRange = () => {
	const {paramsObject, addParams, removeParams} = useSearchParams()
	const set = (key: string) => (v: string | null) => v ? addParams({[key]: v}, 'page', 'month') : removeParams(key, 'page')
	return (
		<>
			<div style={{width: '13rem'}}>
				<DatePicker id="start_date" placeholder="Dan" value={(paramsObject.start_date as string) ?? null} onChange={set('start_date')}/>
			</div>
			<div style={{width: '13rem'}}>
				<DatePicker id="end_date" placeholder="Gacha" value={(paramsObject.end_date as string) ?? null} onChange={set('end_date')}/>
			</div>
		</>
	)
}

export const useMonth = () => {
	const {paramsObject} = useSearchParams()
	const start_date = paramsObject.start_date as string | undefined
	const end_date = paramsObject.end_date as string | undefined
	if (start_date || end_date) {
		return {
			...(start_date ? {start_date} : {}),
			...(end_date ? {end_date} : {}),
		}
	}
	return {month: (paramsObject.month as string) || thisMonth()}
}
