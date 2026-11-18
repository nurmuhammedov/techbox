import {Button, DeleteButton, DeleteModal, EditButton, PageTitle, Tab} from 'components'
import {Plus} from 'assets/icons'
import {BUTTON_THEME} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useQueryClient} from '@tanstack/react-query'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import {showMessage} from 'utilities/alert'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import PayModal from '../components/PayModal'
import ReasonModal from '../components/ReasonModal'
import {
	API, cur, date, DEPARTMENTS, isLeader, money, Money, Page, PAYMENT_METHODS, refreshKeys, StatCard, Stats,
	statusOptions, StatusBadge
} from '../helpers'

type Row = Record<string, any>
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{cur(v ?? 0)}</span>

const Chip = ({active, label, total, onClick}: {active: boolean, label: string, total?: unknown, onClick: () => void}) => (
	<button type="button" onClick={onClick} style={{
		padding: '.35rem .9rem', borderRadius: '1rem', font: 'inherit', fontSize: '.85rem', cursor: 'pointer',
		border: `1px solid ${active ? 'var(--primary-blue, #2563eb)' : 'var(--gray-pale, #e2e8f0)'}`,
		background: active ? 'var(--primary-blue, #2563eb)' : '#fff', color: active ? '#fff' : '#1e293b', whiteSpace: 'nowrap'
	}}>
		{label}{total !== undefined && <span style={{opacity: .7, marginLeft: '.4rem', fontSize: '.75rem'}}>{(Number(total) / 1e6).toFixed(1)} mln</span>}
	</button>
)

const Expenses = () => {
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const queryClient = useQueryClient()
	const refresh = () => refreshKeys(queryClient, API)
	const {paramsObject: {category = '', subcategory, search, status, payment_method, department}, addParams, removeParams} = useSearchParams()
	const month = useMonth()
	const params = {category, subcategory, search, status, payment_method, department, ...month}
	const {data: s} = useData<Row>(`${API}/expenses/summary`, true, params)
	const {data: cats = []} = useData<Row[]>(`${API}/categories`, true, month)
	const current = (cats as Row[]).find(c => c.code === category)

	const approve = (r: Row) => interceptor.post(`${API}/expenses/${r.id}/approve`, {}).then(() => {
		showMessage('Tasdiqlandi', 'success')
		refresh()
	})

	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'ID', accessor: (r: Row) => r.number},
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		...(category ? [] : [{Header: 'Kategoriya', accessor: (r: Row) => r.category_name}]),
		{Header: 'Turi / kontragent', accessor: (r: Row) => (
			<div><div>{r.subcategory_name || r.description}</div>
				<div style={{color: '#64748b', fontSize: '.8rem'}}>{[r.subcategory_name ? r.description : '', r.supplier_name || r.counterparty].filter(Boolean).join(' — ')}</div></div>
		)},
		...(category === 'raw_material' ? [
			{Header: 'Miqdor', accessor: (r: Row) => r.quantity ? `${money(Number(r.quantity))} ${r.unit}` : '-'},
			{Header: 'Narx', accessor: (r: Row) => r.unit_price ? money(r.unit_price) : '-'}
		] : [{Header: 'Bo‘lim', accessor: (r: Row) => r.department_display || '-'}]),
		{Header: 'Summa', accessor: (r: Row) => <Money v={r.amount} c={r.currency}/>},
		{Header: 'To‘lov', accessor: (r: Row) => r.payment_method_display || '-'},
		{Header: 'Mas’ul', accessor: (r: Row) => r.responsible_name || r.created_by_name || '-'},
		{Header: 'Status', accessor: (r: Row) => <StatusBadge status={r.payment_status}/>},
		{
			Header: 'Amallar', accessor: (r: Row) => (
				<div className="flex items-start gap-lg" style={{whiteSpace: 'nowrap'}}>
					{leader && r.status === 'pending' && <>
						<Button mini onClick={() => approve(r)}>Tasdiqlash</Button>
						<Button mini theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'reject-expense', target: r.id})}>Rad etish</Button>
					</>}
					{r.status === 'approved' && r.payment_status !== 'paid' &&
						<Button mini onClick={() => addParams({modal: 'pay', target: r.id})}>To‘lash</Button>}
					{r.source === 'manual' && ['draft', 'rejected'].includes(r.status) && <>
						<EditButton onClick={() => navigate(`${r.id}/edit`)}/>
						<DeleteButton id={r.id}/>
					</>}
				</div>
			)
		}
	], [category, leader, navigate, addParams]) // eslint-disable-line

	return (
		<Page>
			<PageTitle>
				<div className="flex gap-lg align-center">
					<MonthFilter/>
					<Button icon={<Plus/>} onClick={() => navigate(`add${category && category !== 'salary' ? `?category=${category}` : ''}`)}>Chiqim qo‘shish</Button>
				</div>
			</PageTitle>
			<Tab query="category" fallbackValue="" tabs={[{value: '', label: 'Barchasi'}, ...(cats as Row[]).map(c => ({value: c.code, label: c.name}))]}/>
			<Stats>
				<StatCard label={current ? `${current.name} chiqimlari` : 'Jami chiqim'} value={big(s?.total)}/>
				<StatCard label="Tasdiqlash kutilmoqda" value={big(s?.pending)} hint={s ? `${s.pending_count} ta` : undefined} hintColor="#64748b"/>
				<StatCard label="To‘lanmagan qoldiq" value={big(s?.unpaid)}/>
				{s?.budget
					? <StatCard label="Budjet limiti" value={`${s.budget.used_percent}%`} hint={`limit: ${money(s.budget.limit)}`} hintColor="#64748b"/>
					: <StatCard label="Takroriy shubhali" value={`${s?.duplicates ?? 0} ta`} hint="tekshirish kerak" hintColor="#64748b"/>}
			</Stats>
			{current && current.subcategories?.length > 0 && (
				<div className="flex align-center" style={{gap: '.5rem', flexWrap: 'wrap', marginBottom: '1rem'}}>
					<span style={{color: '#64748b', fontSize: '.875rem'}}>Sub-kategoriya:</span>
					<Chip active={!subcategory} label="Barchasi" total={current.total} onClick={() => removeParams('subcategory')}/>
					{current.subcategories.filter((x: Row) => x.is_active).map((x: Row) => (
						<Chip key={x.id} active={String(subcategory) === String(x.id)} label={x.name} total={x.total}
						      onClick={() => addParams({subcategory: x.id}, 'page')}/>
					))}
				</div>
			)}
			<DataTable
				endpoint={`${API}/expenses`}
				params={params}
				columns={columns}
				numbered={false}
				filters={<FilterRow>
					<SearchFilter placeholder="Tavsif, kontragent yoki ID"/>
					<QuerySelect query="department" width="15rem" options={[{value: '', label: 'Bo‘lim: barchasi'}, ...DEPARTMENTS]}/>
					<QuerySelect query="payment_method" width="15rem" options={[{value: '', label: 'To‘lov: barchasi'}, ...PAYMENT_METHODS]}/>
					<QuerySelect query="status" width="17rem" options={statusOptions(['pending', 'approved', 'partially_paid', 'paid', 'unpaid', 'rejected', 'draft'])
						.map(o => o.value === 'unpaid' ? {...o, label: 'To‘lanmagan'} : o)}/>
				</FilterRow>}
			/>
			<PayModal onDone={refresh}/>
			<ReasonModal id="reject-expense" title="Chiqimni rad etish" label="Rad etish sababi" field="comment" button="Rad etish"
			             url={(t) => `${API}/expenses/${t}/reject`} onDone={refresh}/>
			<DeleteModal endpoint={`${API}/expenses/`} onDelete={refresh}/>
		</Page>
	)
}

export default Expenses
