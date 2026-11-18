import {Button, Card, PageTitle, ReactTable, Tab} from 'components'
import {Plus} from 'assets/icons'
import {BUTTON_THEME} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {Column} from 'react-table'
import {DateRange, FilterRow} from '../components/Filters'
import {cur, date, isLeader, money, Stats, StatCard, Page, StatAmount} from '../helpers'

type Row = Record<string, any> & {id: string | number}

const Statement = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const {paramsObject: {currency = 'uzs', start_date, end_date}} = useSearchParams()
	const {data, isPending} = useData<Row>(`accounting/debts/${id}/statement`, !!id, {currency, start_date, end_date})
	const c = currency as string
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{date(r.date)}</span>},
		{Header: 'Hujjat / operatsiya', accessor: (r: Row) => [r.document, r.description].filter(Boolean).join(' · ')},
		{Header: 'Sotuv', accessor: (r: Row) => Number(r.debit) ? money(r.debit) : '—'},
		{Header: 'Tushum', accessor: (r: Row) => Number(r.credit) ? money(r.credit) : '—'},
		...(leader ? [{Header: 'Ulush', accessor: (r: Row) => r.fee_amount && Number(r.fee_amount) ? `${money(r.fee_amount)} (${Number(r.rate)}%)` : '—'}] : []),
		{Header: 'Qarz qoldig‘i', accessor: (r: Row) => money(r.balance)}
	], [leader])
	const rows = useMemo(() => {
		if (!data) return []
		const list = data.rows as Row[]
		return start_date ? [{id: 'opening', date: start_date, document: 'Boshlang‘ich qoldiq', debit: 0, credit: 0, balance: data.opening_balance}, ...list] : list
	}, [data, start_date])
	return (
		<Page>
			<PageTitle title={data?.customer?.company_name ?? ''}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/accounting/debts')}>Back</Button>
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => window.print()}>Chop etish</Button>
					<Button icon={<Plus/>} onClick={() => navigate(`/accounting/incomes/add?customer=${id}`)}>Tushum qo‘shish</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Sotuv" value={<StatAmount v={data?.totals?.sales}/>}/>
				<StatCard label="To‘langan" value={<StatAmount v={data?.totals?.paid}/>}/>
				<StatCard label="Qarzdorlik" value={<StatAmount v={data?.totals?.debt}/>}/>
				{leader && <StatCard label="Kelishilgan foiz" value={data?.rate === null || data?.rate === undefined ? '-' : `${Number(data.rate)}%`}/>}
			</Stats>
			<Card>
				<FilterRow>
					<Tab query="currency" fallbackValue="uzs" tabs={[{value: 'uzs', label: 'So‘m'}, {value: 'usd', label: 'Dollar'}]}/>
					<div className="flex gap-lg" style={{marginLeft: 'auto'}}><DateRange/></div>
				</FilterRow>
				<ReactTable columns={columns} data={rows} isLoading={isPending}/>
				{data && <div style={{padding: '.8rem 1rem', borderTop: '1px solid var(--gray-pale)', fontSize: '.9375rem'}}>
					Sotuv: <b>{cur(data.total_debit, c)}</b> · Tushum: <b>{cur(data.total_credit, c)}</b> · Yakuniy qoldiq: <b>{cur(data.closing_balance, c)}</b>
				</div>}
			</Card>
		</Page>
	)
}

export default Statement
