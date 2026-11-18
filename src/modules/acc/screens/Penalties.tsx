import {Button, DeleteButton, DeleteModal, DetailButton, EditButton, PageTitle, Tab} from 'components'
import {Plus} from 'assets/icons'
import {useData, useSearchParams} from 'hooks'
import {useQueryClient} from '@tanstack/react-query'
import {ReactNode, useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterRow, MonthFilter, QuerySelect, SearchFilter, useMonth} from '../components/Filters'
import {API, cur, date, DEPARTMENTS, labelOf, Money, Note, Page, refreshKeys, StatCard, Stats, StatusBadge} from '../helpers'

type Row = Record<string, any>
const TAB_LABELS: Record<string, string> = {customer: 'Mijozlar', worker: 'Ishchilar', seller: 'Sotuvchilar', logistics: 'Logistika', supplier: 'Ta’minotchilar'}
const big = (v: ReactNode) => <span style={{fontSize: '1.375rem'}}>{v}</span>
const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
const monthOf = (v?: string | null) => v ? `${MONTHS[Number(v.slice(5, 7)) - 1]} maoshi` : '—'

export const PENALTY_STATUSES = ['calculated', 'pending', 'approved', 'applied', 'partially_collected', 'collected', 'disputed', 'rejected']
export const PENALTY_STATUS: Record<string, [string, string]> = {
	calculated: ['Hisoblangan', '#475569'], pending: ['Tasdiqlash kutilmoqda', '#b45309'], approved: ['Tasdiqlangan', '#1d4ed8'],
	applied: ['Qo‘llangan', '#0369a1'], partially_collected: ['Qisman undirilgan', '#0e7490'], collected: ['Undirilgan', '#15803d'],
	disputed: ['Nizoli', '#c2410c'], rejected: ['Rad etilgan', '#b91c1c']
}
export const PenaltyBadge = ({status}: {status: string}) => {
	const [l] = PENALTY_STATUS[status] ?? [status]
	return <StatusBadge status={status === 'applied' || status === 'collected' || status === 'partially_collected' || status === 'disputed' ? `p_${status}` : status} label={l}/>
}

// Har tabning sarlavhasi va kartalari — Figma ACC-05.1
const TABS: Record<string, {title: string, hint: string, cards: (s: Row) => [string, ReactNode, string?][]}> = {
	'': {title: 'Jarimalar', hint: 'Mijoz, ishchi, sotuvchi, logistika va ta’minotchilar bo‘yicha jarimalar', cards: (s) => [
		['Aniqlangan jarimalar', `${s.count ?? 0} ta`, 'shu oy'], ['Tasdiqlash kutilmoqda', `${s.pending_count ?? 0} ta`, cur(s.pending_total ?? 0)],
		['Tasdiqlangan summa', cur(s.approved_total ?? 0)], ['Undirilgan / ushlangan', cur(s.collected_total ?? 0)]]},
	customer: {title: 'Jarimalar · Mijozlar', hint: 'To‘lov kechikishi, shartnoma va buyurtma majburiyatlari buzilishi — tasdiqlangan jarima mijoz qarzdorligiga qo‘shiladi', cards: (s) => [
		['Mijoz jarimalari', cur(s.total ?? 0), `${s.count ?? 0} ta`], ['Tasdiqlash kutilmoqda', `${s.pending_count ?? 0} ta`, cur(s.pending_total ?? 0)],
		['Nizoli', `${s.disputed_count ?? 0} ta`], ['Undirilgan', cur(s.collected_total ?? 0)]]},
	worker: {title: 'Jarimalar · Ishchilar', hint: 'Davomat va mehnat intizomi — tasdiqlangan jarima maoshdan ushlanadi', cards: (s) => [
		['Ishchi jarimalari', cur(s.total ?? 0), `${s.count ?? 0} ta`], ['Maoshdan ushlanadi', cur(s.deduct_total ?? 0), `${s.employees_count ?? 0} xodim`],
		['Tasdiqlash kutilmoqda', `${s.pending_count ?? 0} ta`, cur(s.pending_total ?? 0)], ['Rad etilgan / nizoli', `${(s.rejected_count ?? 0) + (s.disputed_count ?? 0)} ta`]]},
	seller: {title: 'Jarimalar · Sotuvchilar', hint: 'Mijoz to‘lovini nazorat qilmaslik, noto‘g‘ri buyurtma va KPI — bonusdan / maoshdan ushlanadi', cards: (s) => [
		['Sotuvchi jarimalari', cur(s.total ?? 0), `${s.count ?? 0} ta`], ['Tasdiqlash kutilmoqda', `${s.pending_count ?? 0} ta`, cur(s.pending_total ?? 0)],
		['Eng ko‘p jarima', s.top?.name ?? '—', s.top ? `${s.top.count} ta · ${cur(s.top.total)}` : undefined], ['Ushlangan', cur(s.collected_total ?? 0)]]},
	logistics: {title: 'Jarimalar · Logistika', hint: 'Kech yetkazish, shikastlangan tovar va tovar kam chiqishi', cards: (s) => [
		['Logistika jarimalari', cur(s.total ?? 0), `${s.count ?? 0} ta`],
		['Kech yetkazish', `${s.by_reason?.late_delivery?.count ?? 0} ta`, cur(s.by_reason?.late_delivery?.total ?? 0)],
		['Shikast va kamomad', `${(s.by_reason?.damaged?.count ?? 0) + (s.by_reason?.shortage?.count ?? 0)} ta`], ['Undirilgan', cur(s.collected_total ?? 0)]]},
	supplier: {title: 'Jarimalar · Ta’minotchilar', hint: 'Brak, kam miqdor va sifat talablariga mos kelmaslik — kreditorlikdan ushlanadi', cards: (s) => [
		['Ta’minotchi jarimalari', cur(s.total ?? 0), `${s.count ?? 0} ta`], ['Tasdiqlash kutilmoqda', `${s.pending_count ?? 0} ta`, cur(s.pending_total ?? 0)],
		['Nizoli', `${s.disputed_count ?? 0} ta`], ['Kreditorlikdan ushlangan', cur(s.approved_total ?? 0)]]}
}

const Chip = ({active, label, n, onClick}: {active: boolean, label: string, n?: number, onClick: () => void}) => (
	<button type="button" onClick={onClick} style={{
		padding: '.35rem .9rem', borderRadius: '1rem', font: 'inherit', fontSize: '.85rem', cursor: 'pointer', whiteSpace: 'nowrap',
		border: `1px solid ${active ? 'var(--primary-blue, #2563eb)' : 'var(--gray-pale, #e2e8f0)'}`,
		background: active ? 'var(--primary-blue, #2563eb)' : '#fff', color: active ? '#fff' : '#1e293b'
	}}>{label}{n !== undefined && <span style={{opacity: .7, marginLeft: '.4rem', fontSize: '.75rem'}}>{n}</span>}</button>
)

const Penalties = () => {
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const {paramsObject: {subject = '', reason, status, method, search, department}, addParams, removeParams} = useSearchParams()
	const params = {subject, reason, status, method, search, department, ...useMonth()}
	const {data: s = {}} = useData<Row>(`${API}/penalties/summary`, true, params)
	const {data: meta} = useData<Row>(`${API}/penalties/meta`)
	const {data: reasonsSummary = {}} = useData<Row>(`${API}/penalties/summary`, !!subject, {subject, ...useMonth()})
	const tab = TABS[subject as string] ?? TABS['']
	const reasons: Row[] = subject ? meta?.reasons?.[subject as string] ?? [] : []

	const columns = useMemo<Column<Row>[]>(() => {
		const base: Column<Row>[] = [
			{Header: 'ID', accessor: (r: Row) => r.number},
			{Header: 'Sana', accessor: (r: Row) => date(r.date)}
		]
		const tail: Column<Row>[] = [
			{Header: 'Summa', accessor: (r: Row) => <Money v={r.amount}/>},
			{Header: 'Status', accessor: (r: Row) => <PenaltyBadge status={r.status}/>},
			{Header: 'Amallar', accessor: (r: Row) => (
				<div className="flex items-start gap-lg">
					<DetailButton onClick={() => navigate(`${r.id}`)}/>
					{['calculated', 'disputed'].includes(r.status) && <EditButton onClick={() => navigate(`${r.id}/edit`)}/>}
					{r.status === 'calculated' && <DeleteButton id={r.id}/>}
				</div>
			)}
		]
		const mid: Record<string, Column<Row>[]> = {
			'': [{Header: 'Subyekt', accessor: (r: Row) => r.subject_display}, {Header: 'Jarima subyekti', accessor: (r: Row) => r.subject_name},
				{Header: 'Sabab', accessor: (r: Row) => r.reason_display}, {Header: 'Hisoblash usuli', accessor: (r: Row) => r.method_display}],
			customer: [{Header: 'Mijoz', accessor: (r: Row) => r.subject_name}, {Header: 'Sabab', accessor: (r: Row) => r.reason_display},
				{Header: 'Asos', accessor: (r: Row) => r.order_name || r.basis || '-'}, {Header: 'Hisoblash', accessor: (r: Row) => r.calc_text}],
			worker: [{Header: 'Xodim', accessor: (r: Row) => r.subject_name}, {Header: 'Bo‘lim', accessor: (r: Row) => labelOf(DEPARTMENTS, r.department) || '-'},
				{Header: 'Sabab', accessor: (r: Row) => r.description ? `${r.reason_display} (${r.description})` : r.reason_display},
				{Header: 'Ushlanadi', accessor: (r: Row) => r.status === 'rejected' ? '—' : monthOf(r.deduct_period)}],
			seller: [{Header: 'Sotuvchi', accessor: (r: Row) => r.subject_name}, {Header: 'Sabab', accessor: (r: Row) => r.reason_display},
				{Header: 'Bog‘liq', accessor: (r: Row) => r.order_name || r.basis || '-'}, {Header: 'Hisoblash', accessor: (r: Row) => r.calc_text}],
			logistics: [{Header: 'Haydovchi / transport', accessor: (r: Row) => r.subject_name}, {Header: 'Buyurtma', accessor: (r: Row) => r.order_name || '-'},
				{Header: 'Sabab', accessor: (r: Row) => r.reason_display}, {Header: 'Hisoblash', accessor: (r: Row) => r.calc_text}],
			supplier: [{Header: 'Ta’minotchi', accessor: (r: Row) => r.subject_name}, {Header: 'Xarid', accessor: (r: Row) => r.basis || '-'},
				{Header: 'Sabab', accessor: (r: Row) => r.reason_display}, {Header: 'Hisoblash', accessor: (r: Row) => r.calc_text}]
		}
		return [...base, ...(mid[subject as string] ?? mid['']), ...tail]
	}, [subject, navigate])

	const counts = s.counts ?? {}
	return (
		<Page>
			<PageTitle>
				<div className="flex gap-lg align-center">
					<MonthFilter/>
					<Button icon={<Plus/>} onClick={() => navigate(`add${subject ? `?subject=${subject}` : ''}`)}>Jarima qo‘shish</Button>
				</div>
			</PageTitle>
			<Tab query="subject" fallbackValue="" tabs={[{value: '', label: `Barchasi · ${Object.values(counts).reduce((a: number, b) => a + Number(b), 0)}`},
				...Object.entries(TAB_LABELS).map(([k, l]) => ({value: k, label: `${l} · ${counts[k] ?? 0}`}))]}/>
			<Stats>{tab.cards(s).map(([l, v, h]) => <StatCard key={l} label={l} value={big(v)} hint={h} hintColor="#64748b"/>)}</Stats>
			{subject && reasons.length > 0 && (
				<div className="flex align-center" style={{gap: '.5rem', flexWrap: 'wrap', marginBottom: '1rem'}}>
					<span style={{color: '#64748b', fontSize: '.875rem'}}>Sabab:</span>
					<Chip active={!reason} label="Barchasi" n={reasonsSummary.count} onClick={() => removeParams('reason')}/>
					{reasons.map(r => <Chip key={r.value} active={reason === r.value} label={r.label} n={reasonsSummary.by_reason?.[r.value]?.count ?? 0}
					                        onClick={() => addParams({reason: r.value}, 'page')}/>)}
				</div>
			)}
			<DataTable endpoint={`${API}/penalties`} params={params} columns={columns} numbered={false}
			           filters={<FilterRow>
				           <SearchFilter placeholder="ID yoki subyekt bo‘yicha qidirish"/>
				           {!subject && <QuerySelect query="subject" width="15rem" options={[{value: '', label: 'Subyekt turi: barchasi'}, ...(meta?.subjects ?? [])]}/>}
				           {subject === 'worker' && <QuerySelect query="department" width="15rem" options={[{value: '', label: 'Bo‘lim: barchasi'}, ...DEPARTMENTS]}/>}
				           <QuerySelect query="status" width="16rem" options={[{value: '', label: 'Status: barchasi'}, ...PENALTY_STATUSES.map(k => ({value: k, label: PENALTY_STATUS[k][0]}))]}/>
				           <QuerySelect query="method" width="16rem" options={[{value: '', label: 'Hisoblash usuli: barchasi'}, ...(meta?.methods ?? [])]}/>
			           </FilterRow>}/>
			<Note style={{marginTop: '1rem'}}>{tab.hint}</Note>
			<DeleteModal endpoint={`${API}/penalties/`} onDelete={() => refreshKeys(queryClient, API)}/>
		</Page>
	)
}

export default Penalties
