import {Card, PageTitle, ReactTable} from 'components'
import {useData} from 'hooks'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import {MonthFilter, useMonth} from '../components/Filters'
import {AmountsCell, Stats, StatCard, Page, StatAmount} from '../helpers'

type Row = Record<string, any> & {id: string | number}

const Overview = () => {
	const navigate = useNavigate()
	const period = useMonth()
	const {data, isPending} = useData<Row>('accounting/dashboard/overview', true, period)
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Mijoz', accessor: (r: Row) => <a style={{cursor: 'pointer'}} onClick={() => navigate(`/accounting/debts/${r.id}`)}>{r.company_name}</a>},
		{Header: 'Sotuv', accessor: (r: Row) => <AmountsCell v={r.sales}/>},
		{Header: 'Tushum', accessor: (r: Row) => <AmountsCell v={r.income}/>},
		{Header: 'Qarzdorlik', accessor: (r: Row) => <AmountsCell v={r.debt}/>}
	], [navigate])
	return (
		<Page>
			<PageTitle><MonthFilter/></PageTitle>
			<Stats>
				<StatCard label="Jami tushum" value={<StatAmount v={data?.income}/>}/>
				<StatCard label="Operatsion xarajat" value={<StatAmount v={data?.expenses}/>}/>
				<StatCard label="To‘langan maosh" value={<StatAmount v={data?.salaries}/>}/>
				<StatCard label="Mijozlar qarzdorligi" value={<StatAmount v={data?.debt}/>}/>
			</Stats>
			<Card>
				<ReactTable columns={columns} data={(data?.customers ?? []) as Row[]} isLoading={isPending}/>
			</Card>
		</Page>
	)
}

export default Overview
