import {Button, Card, PageTitle, ReactTable} from 'components'
import {Plus} from 'assets/icons'
import {BUTTON_THEME} from 'constants/fields'
import {useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {Column} from 'react-table'
import {DateRange, FilterRow} from '../components/Filters'
import {API, cur, date, money, Page, StatCard, Stats, StatusBadge} from '../helpers'

type Row = Record<string, any> & {id: string | number}
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{cur(v ?? 0)}</span>

const Statement = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {paramsObject: {start_date, end_date}} = useSearchParams()
	const {data, isPending} = useData<Row>(`${API}/receivables/${id}/statement`, !!id, {start_date, end_date})
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		{Header: 'Hujjat / operatsiya', accessor: (r: Row) => `${r.document} · ${r.description}`},
		{Header: 'Sotuv', accessor: (r: Row) => Number(r.debit) ? money(r.debit) : '—'},
		{Header: 'Tushum', accessor: (r: Row) => Number(r.credit) ? money(r.credit) : '—'},
		{Header: 'Qarz qoldig‘i', accessor: (r: Row) => <b>{money(r.balance)}</b>}
	], [])
	const rows = useMemo(() => !data ? [] : (start_date
		? [{id: 'open', date: start_date, document: 'Boshlang‘ich qoldiq', description: '', debit: 0, credit: 0, balance: data.opening_balance}, ...data.rows]
		: data.rows) as Row[], [data, start_date])
	return (
		<Page>
			<PageTitle title={data?.customer?.company_name ?? ''}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/acc/settle/debts')}>Back</Button>
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => window.print()}>Chop etish</Button>
					<Button icon={<Plus/>} onClick={() => navigate(`/acc/money/receipts/add?customer=${id}`)}>Kirim qo‘shish</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Sotuv" value={big(data?.sales)}/>
				<StatCard label="To‘langan" value={big(data?.paid)}/>
				<StatCard label="Qarzdorlik" value={big(data?.debt)}/>
				<StatCard label="Avans (ortiqcha)" value={big(data?.advance)}/>
				<StatCard label="Holati" value={data ? <StatusBadge status={data.status}/> : '-'}/>
			</Stats>
			<Card>
				<FilterRow><b style={{marginRight: 'auto'}}>Akt-sverka</b><DateRange/></FilterRow>
				<ReactTable columns={columns} data={rows} isLoading={isPending}/>
				{data && <div style={{padding: '.8rem 1rem', borderTop: '1px solid var(--gray-pale)'}}>Yakuniy qoldiq: <b>{cur(data.closing_balance)}</b></div>}
			</Card>
		</Page>
	)
}

export default Statement
