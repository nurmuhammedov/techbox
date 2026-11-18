import {Button, DeleteButton, DeleteModal, DetailButton, EditButton, PageTitle} from 'components'
import {Plus} from 'assets/icons'
import {useAppContext, useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import {CURRENCIES, date, isLeader, labelOf, PAYMENT_METHODS, refreshKeys, Stats, StatCard, Money, Page, StatAmount} from '../helpers'

type Row = Record<string, any>

const Incomes = () => {
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const {paramsObject: {search, payment_method, currency}} = useSearchParams()
	const params = {search, payment_method, currency, ...useMonth()}
	const {data: summary} = useData<Row>('accounting/incomes/summary', true, params)
	const queryClient = useQueryClient()

	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{date(r.date)}</span>},
		{Header: 'Mijoz', accessor: (r: Row) => r.customer_name},
		{Header: 'Tushum', accessor: (r: Row) => <Money v={r.amount} c={r.currency}/>},
		{Header: 'To‘lov turi', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		...(leader ? [
			{Header: 'Foiz', accessor: (r: Row) => `${Number(r.rate)}%`},
			{Header: 'Ulush', accessor: (r: Row) => <Money v={r.fee_amount} c={r.currency}/>}
		] : []),
		{Header: 'Qarzdan yopildi', accessor: (r: Row) => <Money v={r.effective_amount} c={r.currency}/>},
		{Header: 'Hujjat', accessor: (r: Row) => r.document_number || '-'},
		{
			Header: 'Amallar', accessor: (r: Row) => (
				<div className="flex items-start gap-lg">
					<DetailButton onClick={() => navigate(`/accounting/debts/${r.customer}`)}/>
					<EditButton onClick={() => navigate(`${r.id}/edit`)}/>
					<DeleteButton id={r.id}/>
				</div>
			)
		}
	], [leader, navigate])

	const by = summary?.by_payment_method ?? {}
	return (
		<Page>
			<PageTitle>
				<div className="flex gap-lg align-center">
					<MonthFilter/>
					<Button icon={<Plus/>} onClick={() => navigate('add')}>Tushum qo‘shish</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Jami tushum" value={<StatAmount v={summary?.total}/>}/>
				<StatCard label="Naqd" value={<StatAmount v={by.cash}/>}/>
				<StatCard label="Pul o‘tkazish" value={<StatAmount v={by.bank_transfer}/>}/>
				<StatCard label="Karta" value={<StatAmount v={by.card}/>}/>
				{leader && <StatCard label="Hisoblangan ulush" value={<StatAmount v={summary?.fee_total}/>}/>}
			</Stats>
			<DataTable
				endpoint="accounting/incomes"
				params={params}
				columns={columns}
				filters={<FilterRow>
					<SearchFilter placeholder="Mijoz"/>
					<QuerySelect query="payment_method" options={[{value: '', label: 'To‘lov turi: barchasi'}, ...PAYMENT_METHODS]}/>
					<QuerySelect query="currency" width="14rem" options={[{value: '', label: 'Valyuta: barchasi'}, ...CURRENCIES]}/>
				</FilterRow>}
			/>
			<DeleteModal endpoint="accounting/incomes/" onDelete={() => refreshKeys(queryClient, 'accounting/')}/>
		</Page>
	)
}

export default Incomes
