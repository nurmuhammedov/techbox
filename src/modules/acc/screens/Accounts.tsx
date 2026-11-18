import {Button, Tab} from 'components'
import {BUTTON_THEME} from 'constants/fields'
import {useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {useCallback, useMemo} from 'react'
import {Column} from 'react-table'
import Crud from 'modules/logistics/components/Crud'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import ReasonModal from '../components/ReasonModal'
import {
	ACCOUNT_KINDS, API, Badge, CURRENCIES, cur, date, index, labelOf, Money, Page, refreshKeys, StatCard, Stats,
	StatusBadge
} from '../helpers'

type Row = Record<string, any>

const sumCur = (v?: Row) => v ? Object.entries(v).filter(([, x]) => Number(x)).map(([c, x]) => cur(x, c)).join(' · ') || '0 so‘m' : '0 so‘m'

const Accounts = () => {
	const {paramsObject: {tab = 'accounts', account, type}, addParams} = useSearchParams()
	const month = useMonth()
	const queryClient = useQueryClient()
	const refresh = () => refreshKeys(queryClient, API)
	const {data: s} = useData<Row>(`${API}/accounts/summary`, true, month)
	const {data: accounts = []} = useData<Row[]>(`${API}/accounts/select`)
	const accountOptions = useMemo(() => [{value: '', label: 'Hisob: barchasi'},
		...(accounts as Row[]).map(a => ({value: String(a.value), label: a.label}))], [accounts])

	const accountCols = useCallback((page: number, size: number) => [
		index(page, size),
		{Header: 'Nomi', accessor: (r: Row) => <div><div>{r.name}</div>
			<div style={{color: '#64748b', fontSize: '.8rem'}}>{[r.kind_display, r.bank_name, r.account_number, labelOf(CURRENCIES, r.currency)].filter(Boolean).join(' · ')}</div></div>},
		{Header: 'Boshlang‘ich', accessor: (r: Row) => <Money v={r.opening_balance} c={r.currency}/>},
		{Header: 'Kirim', accessor: (r: Row) => <Money v={r.balance?.in} c={r.currency}/>},
		{Header: 'Chiqim', accessor: (r: Row) => <Money v={r.balance?.out} c={r.currency}/>},
		{Header: 'Qoldiq', accessor: (r: Row) => <b><Money v={r.balance?.balance} c={r.currency}/></b>},
		{Header: 'Holati', accessor: (r: Row) => r.is_active ? <Badge label="Faol" color="#15803d"/> : <Badge label="Nofaol" color="#6b7280"/>}
	], [])

	const moveCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		{Header: 'Raqam', accessor: (r: Row) => r.number},
		{Header: 'Turi', accessor: (r: Row) => r.type_display},
		{Header: 'Hisob', accessor: (r: Row) => r.account},
		{Header: 'Tavsif', accessor: (r: Row) => r.description || '-'},
		{Header: 'Kirim', accessor: (r: Row) => Number(r.in) ? <span style={{color: '#15803d'}}><Money v={r.in} c={r.currency}/></span> : '—'},
		{Header: 'Chiqim', accessor: (r: Row) => Number(r.out) ? <span style={{color: '#b91c1c'}}><Money v={r.out} c={r.currency}/></span> : '—'}
	], [])

	const transferCols = useCallback((page: number, size: number) => [
		index(page, size),
		{Header: 'Raqam', accessor: (r: Row) => r.number},
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		{Header: 'Qaysi hisobdan', accessor: (r: Row) => r.from_account_name},
		{Header: 'Qaysi hisobga', accessor: (r: Row) => r.to_account_name},
		{Header: 'Summa', accessor: (r: Row) => <Money v={r.amount}/>},
		{Header: 'Izoh', accessor: (r: Row) => r.comment || r.cancel_reason || '-'},
		{Header: 'Holati', accessor: (r: Row) => <StatusBadge status={r.status}/>}
	], [])

	return (
		<Page>
			<Stats>
				<StatCard label="Kassa qoldig‘i" value={<span style={{fontSize: '1.375rem'}}>{sumCur(s?.cash)}</span>}/>
				<StatCard label="Bank qoldig‘i" value={<span style={{fontSize: '1.375rem'}}>{sumCur(s?.bank)}</span>}/>
				<StatCard label="Terminal / karta" value={<span style={{fontSize: '1.375rem'}}>{sumCur(s?.terminal)}</span>}/>
				<StatCard label="Oy davomida kirim" value={<span style={{fontSize: '1.375rem'}}>{cur(s?.period_in ?? 0)}</span>}/>
				<StatCard label="Oy davomida chiqim" value={<span style={{fontSize: '1.375rem'}}>{cur(s?.period_out ?? 0)}</span>}
				          hint={s ? `${s.transfers_count} ta o‘tkazma` : undefined} hintColor="#64748b"/>
			</Stats>
			<Tab fallbackValue="accounts" tabs={[{value: 'accounts', label: 'Hisoblar'}, {value: 'movements', label: 'Harakatlar'},
				{value: 'transfers', label: 'O‘tkazmalar'}]}/>
			{tab === 'accounts' && (
				<Crud
					endpoint={`${API}/accounts`}
					addLabel="Hisob qo‘shish"
					columns={accountCols}
					onChanged={refresh}
					toForm={(r) => ({...r, is_active: r.is_active ? 'true' : 'false'})}
					fields={[
						{name: 'name', label: 'Nomi', required: true, span: 6},
						{name: 'kind', label: 'Turi', type: 'select', options: ACCOUNT_KINDS, required: true, span: 3},
						{name: 'currency', label: 'Valyuta', type: 'select', options: CURRENCIES, required: true, span: 3},
						{name: 'bank_name', label: 'Bank nomi', span: 6},
						{name: 'account_number', label: 'Hisob raqami', span: 6},
						{name: 'opening_balance', label: 'Boshlang‘ich qoldiq', type: 'number', span: 4},
						{name: 'opening_date', label: 'Qoldiq sanasi', type: 'date', span: 4},
						{name: 'is_active', label: 'Holati', type: 'select', options: [{value: 'true', label: 'Faol'}, {value: 'false', label: 'Nofaol'}], span: 4}
					]}
				/>
			)}
			{tab === 'movements' && (
				<DataTable endpoint={`${API}/accounts/movements`} params={{...month, account, type}} columns={moveCols} numbered={false}
				           filters={<FilterRow>
					           <QuerySelect query="account" options={accountOptions}/>
					           <QuerySelect query="type" options={[{value: '', label: 'Turi: barchasi'}, {value: 'receipt', label: 'Kirim'},
						           {value: 'expense', label: 'Chiqim'}, {value: 'transfer', label: 'O‘tkazma'}]}/>
					           <div style={{marginLeft: 'auto'}}><MonthFilter/></div>
				           </FilterRow>}/>
			)}
			{tab === 'transfers' && (
				<Crud
					endpoint={`${API}/transfers`}
					addLabel="Pul o‘tkazmasi"
					columns={transferCols}
					params={month}
					onChanged={refresh}
					canModify={() => false}
					toolbar={<><SearchFilter placeholder="Raqam yoki izoh"/><div style={{marginLeft: 'auto'}}><MonthFilter/></div></>}
					rowActions={(r) => r.status === 'posted'
						? <Button mini theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'cancel-transfer', target: r.id})}>Bekor qilish</Button>
						: null}
					fields={[
						{name: 'from_account', label: 'Qaysi hisobdan', type: 'select', required: true, span: 6, source: {endpoint: `${API}/accounts/select`, label: (r) => r.label}},
						{name: 'to_account', label: 'Qaysi hisobga', type: 'select', required: true, span: 6, source: {endpoint: `${API}/accounts/select`, label: (r) => r.label}},
						{name: 'amount', label: 'Summa', type: 'number', required: true, span: 4},
						{name: 'date', label: 'Sana', type: 'date', required: true, span: 4},
						{name: 'comment', label: 'Izoh', span: 4}
					]}
				/>
			)}
			<ReasonModal id="cancel-transfer" title="O‘tkazmani bekor qilish" label="Sabab" button="Bekor qilish"
			             url={(t) => `${API}/transfers/${t}/cancel`} onDone={refresh}/>
		</Page>
	)
}

export default Accounts
