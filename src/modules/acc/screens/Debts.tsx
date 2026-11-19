import {Button, DetailButton, Tab} from 'components'
import {useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, QuerySelect, SearchFilter} from '../components/Filters'
import {API, cur, date, money, Money, Note, Page, StatCard, Stats, statusOptions, StatusBadge} from '../helpers'

type Row = Record<string, any>
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{cur(v ?? 0)}</span>

const Debts = () => {
	const navigate = useNavigate()
	const {paramsObject: {tab = 'receivables', search, status, seller, due}} = useSearchParams()
	const {data: sellerList = []} = useData<Row[]>(`${API}/sellers/select`, tab === 'receivables')
	const sellerOpts = [{value: '', label: 'Sotuvchi: barchasi'}, ...(sellerList as Row[]).map(x => ({value: String(x.value), label: x.label}))]
	const dueOpts = [{value: '', label: 'Muddat: barchasi'}, {value: 'overdue', label: 'Muddati o‘tgan'},
		{value: 'week', label: '7 kun ichida'}, {value: 'month', label: '30 kun ichida'}]
	const {data: r} = useData<Row>(`${API}/receivables/summary`, tab === 'receivables')
	const {data: p} = useData<Row>(`${API}/payables/summary`, tab === 'payables')
	const b = r?.buckets ?? {}

	const recvCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Mijoz', accessor: (x: Row) => <div><div>{x.company_name}</div><div style={{color: '#64748b', fontSize: '.8rem'}}>{x.stir ? `STIR ${x.stir}` : x.phone}</div></div>},
		{Header: 'Sotuvchi', accessor: (x: Row) => (x.sellers ?? []).map((s: Row) => s.name).join(', ') || '—'},
		{Header: 'Jami summa', accessor: (x: Row) => <Money v={x.total}/>},
		{Header: 'To‘langan', accessor: (x: Row) => <Money v={x.paid}/>},
		{Header: 'Qolgan', accessor: (x: Row) => {
			const over = x.credit_limit !== null && x.credit_limit !== undefined && Number(x.debt) > Number(x.credit_limit)
			return <div><b style={{color: over ? '#b91c1c' : undefined}}><Money v={x.debt}/></b>
				{x.credit_limit !== null && x.credit_limit !== undefined &&
					<div style={{color: over ? '#b91c1c' : '#64748b', fontSize: '.8rem'}}>limit {money(x.credit_limit)}</div>}</div>
		}},
		{Header: 'Muddat', accessor: (x: Row) => date(x.due_date)},
		{Header: 'Kechikish', accessor: (x: Row) => x.overdue_days ? <span style={{color: '#b91c1c'}}>{x.overdue_days} kun</span> : '—'},
		{Header: 'Status', accessor: (x: Row) => <StatusBadge status={x.status}/>},
		{Header: 'Amallar', accessor: (x: Row) => <div className="flex items-start gap-lg">
			<DetailButton onClick={() => navigate(`${x.id}`)}/>
		</div>}
	], [navigate])

	const payCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Ta’minotchi', accessor: (x: Row) => x.name},
		{Header: 'Hujjat', accessor: (x: Row) => x.document || '-'},
		{Header: 'Yetkazilgan', accessor: (x: Row) => <Money v={x.total}/>},
		{Header: 'To‘langan', accessor: (x: Row) => <Money v={x.paid}/>},
		{Header: 'Qolgan', accessor: (x: Row) => <b><Money v={x.debt}/></b>},
		{Header: 'Muddat', accessor: (x: Row) => date(x.due_date)},
		{Header: 'Mas’ul', accessor: (x: Row) => x.responsible || '-'},
		{Header: 'Status', accessor: (x: Row) => <StatusBadge status={x.status}/>},
		{Header: 'Amallar', accessor: (x: Row) => <Button mini onClick={() => navigate(`/acc/money/expenses?supplier=${x.id}&status=unpaid`)}>To‘lovlar</Button>}
	], [navigate])

	const statuses = statusOptions(['overdue', 'due_soon', 'not_due', 'partial', 'paid'])
	return (
		<Page>
			<Tab fallbackValue="receivables" tabs={[{value: 'receivables', label: 'Debitorlik · Mijozlar'}, {value: 'payables', label: 'Kreditorlik · Ta’minotchilar'}]}/>
			{tab === 'receivables' ? <>
				<Stats>
					<StatCard label="Jami debitorlik" value={big(r?.total)}/>
					<StatCard label="1–30 kun" value={big(b.d1_30)}/>
					<StatCard label="31–60 kun" value={big(b.d31_60)}/>
					<StatCard label="61–90 kun" value={big(b.d61_90)}/>
					<StatCard label="90 kundan ortiq" value={big(b.d90_plus)}/>
				</Stats>
				{!!r?.overdue_customers && <Note style={{background: '#fef2f2', color: '#991b1b', marginBottom: '1rem'}}>
					Muddati o‘tgan qarzdorlik: {r.overdue_customers} ta mijoz, jami {cur(r.overdue_total)}.</Note>}
				<DataTable endpoint={`${API}/receivables`} params={{search, status, seller, due}} columns={recvCols}
				           filters={<FilterRow>
					           <SearchFilter placeholder="Mijoz yoki STIR"/>
					           <QuerySelect query="seller" width="16rem" options={sellerOpts}/>
					           <QuerySelect query="status" width="16rem" options={statuses}/>
					           <QuerySelect query="due" width="16rem" options={dueOpts}/>
				           </FilterRow>}/>
			</> : <>
				<Stats>
					<StatCard label="Jami kreditorlik" value={big(p?.total)}/>
					<StatCard label="Muddati kelmagan" value={big(p?.not_due)}/>
					<StatCard label="Muddati yaqin (7 kun)" value={big(p?.due_soon)}/>
					<StatCard label="Muddati o‘tgan" value={big(p?.overdue)}/>
				</Stats>
				<DataTable endpoint={`${API}/payables`} params={{search, status}} columns={payCols}
				           filters={<FilterRow><SearchFilter placeholder="Ta’minotchi"/><QuerySelect query="status" options={statuses}/></FilterRow>}/>
			</>}
		</Page>
	)
}

export default Debts
