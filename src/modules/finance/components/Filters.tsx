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
		<div style={{position: 'relative'}} ref={ref}>
			<button type="button" className={classes.monthYearTrigger} onClick={() => {
				setYear(y)
				setOpen(!open)
			}}>
				<Calendar size={18}/>
				<span>{MONTHS[m - 1]} {y}</span>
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
							        className={`${classes.monthButton} ${year === y && i === m - 1 ? classes.active : ''}`}
							        onClick={() => {
								        addParams({month: `${year}-${String(i + 1).padStart(2, '0')}`}, 'page')
								        setOpen(false)
							        }}>
								{name}
							</button>
						))}
					</div>
				</div>
			)}
		</div>
	)
}

// Free date range for the statement, with the app's date picker
export const DateRange = () => {
	const {paramsObject, addParams, removeParams} = useSearchParams()
	const set = (key: string) => (v: string | null) => v ? addParams({[key]: v}, 'page') : removeParams(key)
	return (
		<>
			<div style={{width: '16rem'}}>
				<DatePicker id="start_date" placeholder="Dan" value={(paramsObject.start_date as string) ?? null} onChange={set('start_date')}/>
			</div>
			<div style={{width: '16rem'}}>
				<DatePicker id="end_date" placeholder="Gacha" value={(paramsObject.end_date as string) ?? null} onChange={set('end_date')}/>
			</div>
		</>
	)
}

export const useMonth = () => {
	const {paramsObject} = useSearchParams()
	return {month: (paramsObject.month as string) || thisMonth()}
}
