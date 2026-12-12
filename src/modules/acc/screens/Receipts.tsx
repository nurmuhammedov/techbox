import {Button, DeleteButton, DeleteModal, EditButton, PageTitle} from 'components'
import {Plus} from 'assets/icons'
import {BUTTON_THEME} from 'constants/fields'
import {useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import ReasonModal from '../components/ReasonModal'
import {API, cur, date, Money, Page, PAYMENT_METHODS, refreshKeys, StatCard, Stats, statusOptions, StatusBadge} from '../helpers'

type Row = Record<string, any>
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{cur(v ?? 0)}</span>

const Receipts = () => {
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const {paramsObject: {search, status, payment_method, account}, addParams} = useSearchParams()
	const params = {search, status, payment_method, account, ...useMonth()}
	const {data: s} = useData<Row>(`${API}/receipts/summary`, true, params)
	const {data: accounts = []} = useData<Row[]>(`${API}/accounts/select`)
	const refresh = () => refreshKeys(queryClient, API)

	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'ID', accessor: (r: Row) => r.number},
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		{Header: 'Mijoz', accessor: (r: Row) => r.customer_name || r.source_display},
		{Header: 'Buyurtma', accessor: (r: Row) => r.orders?.length ? r.orders.map((o: Row) => o.order).join(', ') : (r.source === 'advance' ? 'Avans' : '-')},
		{Header: 'Summa', accessor: (r: Row) => <Money v={r.amount} c={r.currency}/>},
		{Header: 'To‘lov usuli', accessor: (r: Row) => r.payment_method_display},
		{Header: 'Hisob', accessor: (r: Row) => r.account_name},
		{Header: 'Mas’ul', accessor: (r: Row) => r.created_by_name || '-'},
		{Header: 'Status', accessor: (r: Row) => <StatusBadge status={r.status}/>},
		{
			Header: 'Amallar', accessor: (r: Row) => (
				<div className="flex items-start gap-lg">
					{r.status !== 'cancelled' && <EditButton onClick={() => navigate(`${r.id}/edit`)}/>}
					{r.status === 'draft' && <DeleteButton id={r.id}/>}
					{r.status === 'posted' && <Button mini theme={BUTTON_THEME.DANGER_OUTLINE} style={{whiteSpace: 'nowrap'}}
					                                  onClick={() => addParams({modal: 'cancel-receipt', target: r.id})}>Bekor qilish</Button>}
				</div>
			)
		}
	], [navigate, addParams])

	return (
		<Page>
			<PageTitle>
				<div className="flex gap-lg align-center">
					<MonthFilter/>
					<Button icon={<Plus/>} onClick={() => navigate('add')}>Kirim qo‘shish</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Jami kirim" value={big(s?.total)} hint={Number(s?.total_usd) ? cur(s?.total_usd, 'usd') : undefined} hintColor="#64748b"/>
				<StatCard label="Qoralamalar" value={big(s?.drafts)} hint={s ? `${s.drafts_count} ta` : undefined} hintColor="#64748b"/>
				<StatCard label="Mijoz avanslari" value={big(s?.advances)}/>
				<StatCard label="Qarzdorlikni yopish" value={big(s?.debt_closed)}/>
			</Stats>
			<DataTable
				endpoint={`${API}/receipts`}
				params={params}
				columns={columns}
				numbered={false}
				filters={<FilterRow>
					<SearchFilter placeholder="ID, mijoz yoki hujjat"/>
					<QuerySelect query="payment_method" width="16rem" options={[{value: '', label: 'To‘lov usuli: barchasi'}, ...PAYMENT_METHODS]}/>
					<QuerySelect query="account" width="16rem" options={[{value: '', label: 'Hisob: barchasi'},
						...(accounts as Row[]).map(a => ({value: String(a.value), label: a.label}))]}/>
					<QuerySelect query="status" width="16rem" options={statusOptions(['posted', 'draft', 'cancelled'])}/>
				</FilterRow>}
			/>
			<ReasonModal id="cancel-receipt" title="Kirimni bekor qilish" label="Sabab (teskari operatsiya)" button="Bekor qilish"
			             url={(t) => `${API}/receipts/${t}/cancel`} onDone={refresh}/>
			<DeleteModal endpoint={`${API}/receipts/`} onDelete={refresh}/>
		</Page>
	)
}

export default Receipts
