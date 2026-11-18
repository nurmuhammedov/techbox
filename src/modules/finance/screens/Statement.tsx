import {Button, Card, PageTitle, ReactTable, Tab} from 'components'
import {Plus} from 'assets/icons'
import {useAppContext, useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {useParams} from 'react-router-dom'
import {Column} from 'react-table'
import {FilterBar, QueryInput} from '../components/Filters'
import {amounts, cur, date, isLeader, money, Note, PAGE_BODY, PageHead, STAT_GRID, StatCard} from '../helpers'

type Row = Record<string, any> & {id: string | number}

const Statement = () => {
	const {id} = useParams()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const {paramsObject: {currency = 'uzs', start_date, end_date}} = useSearchParams()
	const {data} = useData<Row>(`accounting/debts/${id}/statement`, !!id, {currency, start_date, end_date})
	const c = currency as string
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <b>{date(r.date)}</b>},
		{Header: 'Hujjat / operatsiya', accessor: (r: Row) => `${r.document} · ${r.description}`},
		{Header: 'Sotuv (debet)', accessor: (r: Row) => Number(r.debit) ? money(r.debit) : '—'},
		{Header: 'Tushum (kredit)', accessor: (r: Row) => Number(r.credit) ? money(r.credit) : '—'},
		...(leader ? [{Header: 'Ulush', accessor: (r: Row) => r.fee_amount && Number(r.fee_amount) ? `${money(r.fee_amount)} (${Number(r.rate)}%)` : '—'}] : []),
		{Header: 'Qarz qoldig‘i', accessor: (r: Row) => <b>{money(r.balance)}</b>}
	], [leader])
	if (!data) return null
	const name = data.customer.company_name
	const rows = start_date ? [{id: 'opening', date: start_date, document: 'Boshlang‘ich qoldiq', description: '', debit: 0, credit: 0, balance: data.opening_balance}, ...data.rows] : data.rows
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto'}}>
			<PageTitle title={`${name} — hisob-kitob`}>
				<div className="flex gap-lg">
					<Button navigate={`/accounting/incomes/add?customer=${id}`} icon={<Plus/>}>Tushum qo‘shish</Button>
					<Button onClick={() => window.print()}>Chop etish</Button>
				</div>
			</PageTitle>
			<PageHead title={`${name} — hisob-kitob`} subtitle="Sotilgan tovarlar, tushumlar va qarzning o‘zgarish tarixi (akt-sverka)."/>
			<div style={{...STAT_GRID, marginBottom: '1rem'}}>
				<StatCard label="Sotuv" value={amounts(data.totals.sales)}/>
				<StatCard label="To‘langan" value={amounts(data.totals.paid)}/>
				<StatCard label="Qarzdorlik" value={amounts(data.totals.debt)}/>
				{leader && <StatCard label="Kelishilgan foiz" value={data.rate === null || data.rate === undefined ? '—' : `${Number(data.rate)}%`}/>}
			</div>
			<FilterBar>
				<Tab query="currency" fallbackValue="uzs" tabs={[{value: 'uzs', label: 'So‘m'}, {value: 'usd', label: 'Dollar'}]}/>
				<QueryInput query="start_date" type="date" title="Dan"/>
				<QueryInput query="end_date" type="date" title="Gacha"/>
			</FilterBar>
			<Card>
				<div style={{padding: '1rem 1.25rem 0', fontWeight: 600}}>Hisob-kitob tarixi</div>
				<ReactTable columns={columns} data={rows as Row[]}/>
				<div style={{padding: '.6rem 1.25rem', color: '#475569', fontSize: '.875rem'}}>
					Davr bo‘yicha: sotuv {cur(data.total_debit, c)}, tushum {cur(data.total_credit, c)}, yakuniy qoldiq <b>{cur(data.closing_balance, c)}</b>
				</div>
			</Card>
			{leader && data.totals.fee && <div style={{marginTop: '1rem'}}><Note>{name} tushumlaridan hisoblangan jami ulush: {amounts(data.totals.fee)}.</Note></div>}
		</div>
	)
}

export default Statement
