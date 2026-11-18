import {Button, DeleteButton, DeleteModal, PageTitle} from 'components'
import {Plus} from 'assets/icons'
import {useAppContext, useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {Link} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterBar, PeriodFilter, QuerySelect, SearchFilter, usePeriod} from '../components/Filters'
import {
	amounts, CURRENCIES, cur, date, isLeader, labelOf, Note, PAGE_BODY, PageHead, PAYMENT_METHODS, STAT_GRID, StatCard,
	refreshKeys, thisMonth
} from '../helpers'

type Row = Record<string, any>

const Incomes = () => {
	const {user} = useAppContext()
	const leader = isLeader(user)
	const {paramsObject: {search, payment_method, currency}} = useSearchParams()
	const period = usePeriod(thisMonth())
	const params = {search, payment_method, currency, ...period}
	const {data: summary} = useData<Row>('accounting/incomes/summary', true, params)
	const queryClient = useQueryClient()

	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <b>{date(r.date)}</b>},
		{Header: 'Mijoz', accessor: (r: Row) => r.customer_name},
		{Header: 'Tushum', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{cur(r.amount, r.currency)}</span>},
		{Header: 'To‘lov turi', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		...(leader ? [
			{Header: 'Foiz', accessor: (r: Row) => `${Number(r.rate)}%`},
			{Header: 'Ulush', accessor: (r: Row) => cur(r.fee_amount, r.currency)}
		] : []),
		{Header: 'Qarzdan yopildi', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{cur(r.effective_amount, r.currency)}</span>},
		{Header: 'Hujjat', accessor: (r: Row) => r.document_number || '-'},
		{
			Header: 'Amal', accessor: (r: Row) => (
				<div className="flex gap-lg align-center" style={{whiteSpace: 'nowrap'}}>
					<Link to={`/accounting/debts/${r.customer}`}>Batafsil</Link>
					<Link to={`/accounting/incomes/${r.id}/edit`}>Tahrirlash</Link>
					<DeleteButton id={r.id}/>
				</div>
			)
		}
	], [leader])

	const by = summary?.by_payment_method ?? {}
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto'}}>
			<PageTitle title="Tushumlar">
				<Button icon={<Plus/>} navigate="/accounting/incomes/add">Tushum qo‘shish</Button>
			</PageTitle>
			<PageHead title="Tushumlar" subtitle={leader ? 'Mijozlardan kelgan pul va kelishilgan foiz bo‘yicha ulushlar.' : 'Mijozlardan kelgan pul.'}/>
			<FilterBar>
				<SearchFilter placeholder="Mijoz bo‘yicha qidirish"/>
				<PeriodFilter defaultMonth={thisMonth()}/>
				<QuerySelect query="payment_method" options={[{value: '', label: 'To‘lov turi: Barchasi'}, ...PAYMENT_METHODS]}/>
				<QuerySelect query="currency" width="12rem" options={[{value: '', label: 'Valyuta: Barchasi'}, ...CURRENCIES]}/>
			</FilterBar>
			<div style={{...STAT_GRID, marginBottom: '1rem'}}>
				<StatCard label="Jami tushum" value={amounts(summary?.total)}/>
				<StatCard label="Naqd" value={amounts(by.cash)}/>
				<StatCard label="Pul o‘tkazish" value={amounts(by.bank_transfer)}/>
				<StatCard label="Karta" value={amounts(by.card)}/>
				{leader && <StatCard label="Hisoblangan ulush" value={amounts(summary?.fee_total)}/>}
			</div>
			<DataTable endpoint="accounting/incomes" params={params} columns={columns} title="Mijozlardan tushgan pullar"/>
			<div style={{marginTop: '1rem'}}>
				<Note>{leader
					? 'Naqd tushumda kelishilgan foiz chegiriladi: ulush = tushum × foiz, qarzdan tushum − ulush yopiladi. Pul o‘tkazishda foiz chegirilmaydi.'
					: 'Mijoz qarzi “Qarzdan yopildi” ustunidagi summaga kamayadi.'}</Note>
			</div>
			<DeleteModal endpoint="accounting/incomes/" onDelete={() => refreshKeys(queryClient, 'accounting/')}/>
		</div>
	)
}

export default Incomes
