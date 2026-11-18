import {Button, DeleteButton, DeleteModal, EditButton, PageTitle} from 'components'
import {Plus} from 'assets/icons'
import {useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import {Badge, CURRENCIES, date, labelOf, money, PAYMENT_METHODS, refreshKeys, Stats, StatCard, Money, Page, StatAmount} from '../helpers'

type Row = Record<string, any>

const Expenses = () => {
	const navigate = useNavigate()
	const {paramsObject: {search, category, payment_method, currency}} = useSearchParams()
	const params = {search, category, payment_method, currency, ...useMonth()}
	const {data: summary} = useData<Row>('accounting/expenses/summary', true, params)
	const {data: categories = []} = useData<Row[]>('accounting/expense-categories/select')
	const queryClient = useQueryClient()
	const categoryOptions = useMemo(() => [
		{value: '', label: 'Xarajat turi: barchasi'},
		...(categories as Row[]).map(c => ({value: String(c.value), label: c.label})),
		{value: 'vehicle', label: 'Avtopark xarajatlari'}
	], [categories])

	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{date(r.date)}</span>},
		{Header: 'Xarajat turi', accessor: (r: Row) => r.source === 'vehicle'
				? <div className="flex align-center gap-sm">{r.category_name}<Badge label="Avtopark" color="#0369a1"/></div>
				: r.category_name},
		{Header: 'To‘lov maqsadi', accessor: (r: Row) => r.purpose || '-'},
		{Header: 'Miqdor', accessor: (r: Row) => r.quantity ? `${money(Number(r.quantity))} ${r.unit ?? ''}` : '-'},
		{Header: 'To‘lov turi', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		{Header: 'Summa', accessor: (r: Row) => <Money v={r.amount} c={r.currency}/>},
		{
			Header: 'Amallar', accessor: (r: Row) => r.source === 'vehicle' ? null : (
				<div className="flex items-start gap-lg">
					<EditButton onClick={() => navigate(`${r.id}/edit`)}/>
					<DeleteButton id={r.id}/>
				</div>
			)
		}
	], [navigate])

	const by = summary?.by_payment_method ?? {}
	return (
		<Page>
			<PageTitle>
				<div className="flex gap-lg align-center">
					<MonthFilter/>
					<Button icon={<Plus/>} onClick={() => navigate('add')}>Xarajat qo‘shish</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Jami xarajat" value={<StatAmount v={summary?.total}/>}/>
				<StatCard label="Naqd" value={<StatAmount v={by.cash}/>}/>
				<StatCard label="Pul o‘tkazish" value={<StatAmount v={by.bank_transfer}/>}/>
				<StatCard label="Karta" value={<StatAmount v={by.card}/>}/>
			</Stats>
			<DataTable
				endpoint="accounting/expenses"
				params={params}
				columns={columns}
				filters={<FilterRow>
					<SearchFilter placeholder="Qidirish"/>
					<QuerySelect query="category" width="16rem" options={categoryOptions}/>
					<QuerySelect query="payment_method" width="16rem" options={[{value: '', label: 'To‘lov turi: barchasi'}, ...PAYMENT_METHODS]}/>
					<QuerySelect query="currency" width="12rem" options={[{value: '', label: 'Valyuta: barchasi'}, ...CURRENCIES]}/>
				</FilterRow>}
			/>
			<DeleteModal endpoint="accounting/expenses/" onDelete={() => refreshKeys(queryClient, 'accounting/')}/>
		</Page>
	)
}

export default Expenses
