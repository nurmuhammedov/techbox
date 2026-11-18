import {Card, PageTitle, ReactTable} from 'components'
import {useData} from 'hooks'
import {useMemo} from 'react'
import {Link} from 'react-router-dom'
import {Column} from 'react-table'
import {FilterBar, PeriodFilter, usePeriod} from '../components/Filters'
import {amounts, AmountsCell, date, PAGE_BODY, PageHead, STAT_GRID, StatCard, thisMonth} from '../helpers'

type Row = Record<string, any> & {id: string | number}

const Overview = () => {
	const period = usePeriod(thisMonth())
	const {data} = useData<Row>('accounting/dashboard/overview', true, period)
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Mijoz', accessor: (r: Row) => <Link to={`/accounting/debts/${r.id}`}><b>{r.company_name}</b></Link>},
		{Header: 'Sotuv', accessor: (r: Row) => <AmountsCell v={r.sales}/>},
		{Header: 'Tushum', accessor: (r: Row) => <AmountsCell v={r.income}/>},
		{Header: 'Qarzdorlik', accessor: (r: Row) => <AmountsCell v={r.debt}/>}
	], [])
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto'}}>
			<PageTitle title="Buxgalteriya"/>
			<PageHead title="Buxgalteriya" subtitle="Maoshlar, xarajatlar, tushumlar va mijozlar hisob-kitobi."/>
			<FilterBar><PeriodFilter defaultMonth={thisMonth()}/></FilterBar>
			<div style={{...STAT_GRID, marginBottom: '1rem'}}>
				<StatCard label="Jami tushum" value={amounts(data?.income)}/>
				<StatCard label="Operatsion xarajat" value={amounts(data?.expenses)}/>
				<StatCard label="To‘langan maosh" value={amounts(data?.salaries)}/>
				<StatCard label="Mijozlar qarzdorligi" value={amounts(data?.debt)} hint="Umumiy, davrdan qat’i nazar" hintColor="#64748b"/>
			</div>
			<Card>
				<div style={{padding: '1rem 1.25rem 0', fontWeight: 600}}>Mijozlar bo‘yicha ko‘rsatkichlar</div>
				<ReactTable columns={columns} data={(data?.customers ?? []) as Row[]}/>
				{data && <div style={{padding: '.6rem 1.25rem', color: '#94a3b8', fontSize: '.8125rem'}}>
					{data.customers?.length ?? 0} ta mijoz · {date(data.start_date)} — {date(data.end_date)}
				</div>}
			</Card>
		</div>
	)
}

export default Overview
