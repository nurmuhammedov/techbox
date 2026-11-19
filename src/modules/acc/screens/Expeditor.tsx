import {Button, Form, Modal, Select, Tab} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useQueryClient} from '@tanstack/react-query'
import {useCallback, useMemo, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import {showMessage} from 'utilities/alert'
import {getSelectValue} from 'utilities/common'
import Crud from 'modules/logistics/components/Crud'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import ReasonModal from '../components/ReasonModal'
import {API, Badge, cur, date, isLeader, money, Money, Page, refreshKeys, StatCard, Stats} from '../helpers'

type Row = Record<string, any>
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{v as string}</span>
export const FR_STATUS: Record<string, [string, string]> = {
	pending: ['Kutilmoqda', '#b45309'], approved: ['Tasdiqlangan', '#1d4ed8'], issued: ['Pul berildi', '#0369a1'],
	reported: ['Hisobot topshirildi', '#475569'], verified: ['Tekshirilgan', '#15803d'], returned: ['Qoldiq qaytarildi', '#15803d'],
	rejected: ['Rad etilgan', '#b91c1c']
}
export const FrBadge = ({s}: {s: string}) => <Badge label={FR_STATUS[s]?.[0] ?? s} color={FR_STATUS[s]?.[1] ?? '#64748b'}/>

const IssueModal = ({row, onDone}: {row: Row | null, onDone: () => void}) => {
	const {removeParams} = useSearchParams()
	const {data: accounts = []} = useData<Row[]>(`${API}/accounts/select`, !!row, {currency: 'uzs'})
	const [acc, setAcc] = useState<unknown>(undefined)
	const opts = (accounts as Row[]).map(a => ({value: a.value, label: `${a.label} · ${cur(a.balance)}`}))
	const value = acc ?? row?.account
	const close = () => removeParams('modal')
	return (
		<Modal title={row ? `${row.number} · pul berish` : ''} id="issue" onClose={close} style={{width: '44rem', height: '24rem'}}>
			{row && <Form className="flex flex-col gap-lg" onSubmit={(e) => {
				e.preventDefault()
				interceptor.post(`${API}/fund-requests/${row.id}/issue`, {account: value}).then(() => {
					showMessage('Pul berildi', 'success')
					onDone()
					close()
				})
			}}>
				<div style={{color: '#475569'}}>{row.expeditor_name} · {row.purpose} — <b>{cur(row.amount)}</b></div>
				<Select id="issue-account" label="Qaysi hisobdan" options={opts} value={getSelectValue(opts, value)}
				        defaultValue={getSelectValue(opts, value)} handleOnChange={(v) => setAcc(v)}/>
				<div className="flex justify-end gap-lg">
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={close}>Bekor qilish</Button>
					<Button type={FIELD.SUBMIT} disabled={!value}>Pul berish</Button>
				</div>
			</Form>}
		</Modal>
	)
}

const Expeditor = () => {
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const queryClient = useQueryClient()
	const refresh = () => refreshKeys(queryClient, API)
	const {paramsObject: {tab = 'requests', status, expeditor, search}, addParams} = useSearchParams()
	const month = useMonth()
	const {data: s} = useData<Row>(`${API}/fund-requests/summary`, true, month)
	const {data: emps = []} = useData<Row[]>(`${API}/employees/select`)
	const {data: cats = []} = useData<Row[]>(`${API}/categories`)
	const foodSubs = ((cats as Row[]).find(c => c.code === 'food')?.subcategories ?? []).map((x: Row) => ({value: x.id, label: x.name}))
	const [issueRow, setIssueRow] = useState<Row | null>(null)
	const approve = (r: Row) => interceptor.post(`${API}/fund-requests/${r.id}/approve`, {}).then(() => {
		showMessage('Tasdiqlandi', 'success')
		refresh()
	})

	const requestCols = useCallback(() => [
		{Header: 'So‘rov', accessor: (r: Row) => <div style={{whiteSpace: 'nowrap'}}><div>{r.number}</div><div style={{color: '#64748b', fontSize: '.8rem'}}>{date(r.date)}</div></div>},
		{Header: 'Ekspeditor', accessor: (r: Row) => r.expeditor_name},
		{Header: 'Maqsad', accessor: (r: Row) => r.purpose},
		{Header: 'Ajratilgan', accessor: (r: Row) => money(r.amount)},
		{Header: 'Sarflangan', accessor: (r: Row) => Number(r.spent) ? money(r.spent) : '—'},
		{Header: 'Qoldiq', accessor: (r: Row) => r.left === null ? '—' : money(r.left)},
		{Header: 'Status', accessor: (r: Row) => <FrBadge s={r.status}/>}
	], [])

	const itemCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Hisobot', accessor: (r: Row) => <a style={{cursor: 'pointer'}} onClick={() => navigate(`${r.request_id}/report`)}>{r.request}</a>},
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		{Header: 'Ekspeditor', accessor: (r: Row) => r.expeditor},
		{Header: 'Mahsulot', accessor: (r: Row) => r.name},
		{Header: 'O‘lchov', accessor: (r: Row) => r.unit},
		{Header: 'Miqdor', accessor: (r: Row) => money(Number(r.quantity))},
		{Header: 'Birlik narxi', accessor: (r: Row) => money(r.unit_price)},
		{Header: 'Jami', accessor: (r: Row) => <Money v={r.total}/>},
		{Header: 'Chek', accessor: (r: Row) => r.has_receipt ? <span style={{color: '#15803d'}}>Bor</span> : <span style={{color: '#b91c1c'}}>Yo‘q</span>}
	], [navigate])

	const empOpts = [{value: '', label: 'Ekspeditor: barchasi'}, ...(emps as Row[]).map(e => ({value: String(e.value), label: e.label}))]
	const statusOpts = [{value: '', label: 'Status: barchasi'}, ...Object.entries(FR_STATUS).map(([k, [l]]) => ({value: k, label: l}))]
	const c = s?.counts ?? {}
	return (
		<Page>
			<Stats>
				<StatCard label="Ajratilgan mablag‘" value={big(cur(s?.allocated ?? 0))}/>
				<StatCard label="Sarflangan (tasdiqlangan)" value={big(cur(s?.spent ?? 0))}/>
				<StatCard label="Qoldiq (ekspeditorlarda)" value={big(cur(s?.left ?? 0))}/>
				<StatCard label="Tasdiqlanmagan hisobotlar" value={big(`${s?.unverified ?? 0} ta`)} hint="tekshirish kutilmoqda" hintColor="#64748b"/>
			</Stats>
			<Tab fallbackValue="requests" tabs={[{value: 'requests', label: `So‘rovlar · ${c.requests ?? 0}`}, {value: 'items', label: `Xaridlar · ${c.items ?? 0}`},
				{value: 'reports', label: `Hisobotlar · ${c.reports ?? 0}`}]}/>
			{tab === 'items' ? (
				<DataTable endpoint={`${API}/fund-requests/items`} params={{search, ...month}} columns={itemCols} numbered={false}
				           filters={<FilterRow><SearchFilter placeholder="Mahsulot yoki hisobot"/><div style={{marginLeft: 'auto'}}><MonthFilter/></div></FilterRow>}/>
			) : (
				<Crud
					endpoint={`${API}/fund-requests`}
					addLabel="Mablag‘ so‘rovi"
					hideAdd={tab === 'reports'}
					columns={requestCols}
					params={{status, expeditor, search, tab, ...month}}
					onChanged={refresh}
					canModify={(r) => ['pending', 'rejected'].includes(r.status)}
					toolbar={<>
						<SearchFilter placeholder="So‘rov yoki maqsad"/>
						<QuerySelect query="expeditor" width="16rem" options={empOpts}/>
						<QuerySelect query="status" width="16rem" options={statusOpts}/>
						<div style={{marginLeft: 'auto'}}><MonthFilter/></div>
					</>}
					rowActions={(r) => (
						<div className="flex gap-lg" style={{whiteSpace: 'nowrap'}}>
							{leader && r.status === 'pending' && <>
								<Button mini onClick={() => approve(r)}>Tasdiqlash</Button>
								<Button mini theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'reject-fr', target: r.id})}>Rad etish</Button>
							</>}
							{r.status === 'approved' && <Button mini onClick={() => {
								setIssueRow(r)
								addParams({modal: 'issue'})
							}}>Pul berish</Button>}
							{['issued', 'reported', 'verified', 'returned'].includes(r.status)
								? <Button mini theme={BUTTON_THEME.OUTLINE} onClick={() => navigate(`${r.id}/report`)}>
									{['issued', 'reported'].includes(r.status) ? 'Mahsulotlarni kiritish' : 'Hisobot'}</Button>
								: ['pending', 'approved'].includes(r.status) &&
								<span style={{color: '#94a3b8', fontSize: '.8rem'}}>Mahsulotlar pul berilgach kiritiladi</span>}
						</div>
					)}
					fields={[
						{name: 'expeditor', label: 'Ekspeditor', type: 'select', required: true, span: 6, source: {endpoint: `${API}/employees/select`, label: (r) => r.label}},
						{name: 'date', label: 'Sana', type: 'date', required: true, span: 3},
						{name: 'amount', label: 'Ajratiladigan summa', type: 'number', required: true, span: 3},
						{name: 'purpose', label: 'Maqsad', required: true, span: 6},
						{name: 'subcategory', label: 'Turi', type: 'select', span: 3, options: foodSubs},
						{name: 'account', label: 'Qaysi hisobdan', type: 'select', span: 3, source: {endpoint: `${API}/accounts/select`, label: (r) => r.label}},
						{name: 'comment', label: 'Izoh', span: 12}
					]}
				/>
			)}
			<IssueModal row={issueRow} onDone={refresh}/>
			<ReasonModal id="reject-fr" title="So‘rovni rad etish" label="Sabab" field="comment" button="Rad etish"
			             url={(t) => `${API}/fund-requests/${t}/reject`} onDone={refresh}/>
		</Page>
	)
}

export default Expeditor
