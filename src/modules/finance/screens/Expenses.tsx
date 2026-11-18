import {Button, DeleteButton, DeleteModal, PageTitle} from 'components'
import {Plus} from 'assets/icons'
import {useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {Link} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterBar, PeriodFilter, QuerySelect, SearchFilter, usePeriod} from '../components/Filters'
import {amounts, Badge, CURRENCIES, cur, date, labelOf, money, PAGE_BODY, PageHead, PAYMENT_METHODS, refreshKeys, STAT_GRID, StatCard, thisMonth} from '../helpers'

type Row = Record<string, any>

const Expenses = () => {
	const {paramsObject: {search, category, payment_method, currency}} = useSearchParams()
	const period = usePeriod(thisMonth())
	const params = {search, category, payment_method, currency, ...period}
	const {data: summary} = useData<Row>('accounting/expenses/summary', true, params)
	const {data: categories = []} = useData<Row[]>('accounting/expense-categories/select')
	const queryClient = useQueryClient()
	const categoryOptions = useMemo(() => [
		{value: '', label: 'Xarajat turi: Barchasi'},
		...(categories as Row[]).map(c => ({value: String(c.value), label: c.label})),
		{value: 'vehicle', label: 'Avtopark xarajatlari'}
	], [categories])

	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <b>{date(r.date)}</b>},
		{Header: 'Xarajat turi', accessor: (r: Row) => r.source === 'vehicle' ? <span>{r.category_name} <Badge label="Avtopark" color="#0369a1"/></span> : r.category_name},
		{Header: 'To‘lov maqsadi', accessor: (r: Row) => r.purpose || '-'},
		{Header: 'Miqdor', accessor: (r: Row) => r.quantity ? `${money(Number(r.quantity))} ${r.unit ?? ''}` : '-'},
		{Header: 'To‘lov turi', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		{Header: 'Summa', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{cur(r.amount, r.currency)}</span>},
		{
			Header: 'Amal', accessor: (r: Row) => r.source === 'vehicle'
				? <span style={{color: '#94a3b8', fontSize: '.8125rem'}}>Avtopark bo‘limida</span>
				: <div className="flex gap-lg align-center">
					<Link to={`/accounting/expenses/${r.id}/edit`}>Tahrirlash</Link>
					<DeleteButton id={r.id}/>
				</div>
		}
	], [])

	const by = summary?.by_payment_method ?? {}
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto'}}>
			<PageTitle title="Xarajatlar">
				<Button icon={<Plus/>} navigate="/accounting/expenses/add">Xarajat qo‘shish</Button>
			</PageTitle>
			<PageHead title="Xarajatlar" subtitle="Xarajat turini tanlab, amalga oshirilgan to‘lovlarni kiriting."/>
			<FilterBar>
				<SearchFilter placeholder="Qidirish..."/>
				<PeriodFilter defaultMonth={thisMonth()}/>
				<QuerySelect query="category" options={categoryOptions}/>
				<QuerySelect query="payment_method" options={[{value: '', label: 'To‘lov turi: Barchasi'}, ...PAYMENT_METHODS]}/>
				<QuerySelect query="currency" width="12rem" options={[{value: '', label: 'Valyuta: Barchasi'}, ...CURRENCIES]}/>
			</FilterBar>
			<div style={{...STAT_GRID, marginBottom: '1rem'}}>
				<StatCard label="Jami xarajat" value={amounts(summary?.total)}/>
				<StatCard label="Naqd to‘lov" value={amounts(by.cash)}/>
				<StatCard label="Pul o‘tkazish" value={amounts(by.bank_transfer)}/>
				<StatCard label="Karta" value={amounts(by.card)}/>
			</div>
			<DataTable endpoint="accounting/expenses" params={params} columns={columns} title="Xarajatlar ro‘yxati"
			           footer="Avtopark xarajatlari logistikada rahbar tasdiqlagandan keyin shu yerda ko‘rinadi."/>
			<DeleteModal endpoint="accounting/expenses/" onDelete={() => refreshKeys(queryClient, 'accounting/')}/>
		</div>
	)
}

export default Expenses
