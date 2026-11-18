import {Card} from 'components'
import {useData, useSearchParams} from 'hooks'
import {ReactNode, useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts'
import {API, cur, money, Page, StatCard} from '../helpers'

type Row = Record<string, any>

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

// Bugun, Kecha, Joriy hafta … → start/end
const RANGES: {key: string, label: string, range: () => [Date, Date]}[] = [
	{key: 'today', label: 'Bugun', range: () => [new Date(), new Date()]},
	{key: 'yesterday', label: 'Kecha', range: () => {
		const d = new Date(Date.now() - 86400000)
		return [d, d]
	}},
	{key: 'week', label: 'Joriy hafta', range: () => {
		const d = new Date()
		const s = new Date(d)
		s.setDate(d.getDate() - ((d.getDay() + 6) % 7))
		return [s, d]
	}},
	{key: 'month', label: 'Joriy oy', range: () => {
		const d = new Date()
		return [new Date(d.getFullYear(), d.getMonth(), 1), d]
	}},
	{key: 'quarter', label: 'Joriy chorak', range: () => {
		const d = new Date()
		return [new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1), d]
	}},
	{key: 'year', label: 'Joriy yil', range: () => {
		const d = new Date()
		return [new Date(d.getFullYear(), 0, 1), d]
	}}
]

const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#0ea5e9', '#64748b', '#a855f7', '#ef4444', '#14b8a6', '#eab308']
const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek']
const mln = (v: number) => Math.round(v / 100000) / 10

const Chip = ({active, children, onClick}: {active: boolean, children: ReactNode, onClick: () => void}) => (
	<button type="button" onClick={onClick} style={{
		padding: '.45rem 1rem', borderRadius: '.5rem', font: 'inherit', fontSize: '.875rem', cursor: 'pointer',
		border: `1px solid ${active ? 'var(--primary-blue, #2563eb)' : 'var(--gray-pale, #e2e8f0)'}`,
		background: active ? 'var(--primary-blue, #2563eb)' : '#fff', color: active ? '#fff' : '#1e293b'
	}}>{children}</button>
)

const Box = ({title, children, height = '16rem', right}: {title: string, children: ReactNode, height?: string, right?: ReactNode}) => (
	<Card screen={false} style={{padding: '1rem 1.25rem'}}>
		<div className="flex justify-between align-center" style={{marginBottom: '.75rem'}}>
			<b style={{color: '#1e293b'}}>{title}</b>{right}
		</div>
		<div style={{height}}>{children}</div>
	</Card>
)

const Bars = ({rows, color}: {rows: {name: string, value: number}[], color: string}) => {
	const max = Math.max(1, ...rows.map(r => r.value))
	return rows.length ? (
		<div className="flex flex-col" style={{gap: '.7rem'}}>
			{rows.map(r => (
				<div key={r.name} className="flex align-center gap-lg" style={{fontSize: '.875rem'}}>
					<span style={{width: '9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{r.name}</span>
					<div style={{flex: 1, background: '#f1f5f9', borderRadius: '.3rem', height: '.55rem'}}>
						<div style={{width: `${(r.value / max) * 100}%`, background: color, height: '100%', borderRadius: '.3rem'}}/>
					</div>
					<span style={{width: '8.5rem', textAlign: 'right', whiteSpace: 'nowrap'}}>{money(r.value)}</span>
				</div>
			))}
		</div>
	) : <span style={{color: '#94a3b8'}}>Ma’lumot yo‘q</span>
}

const Dashboard = () => {
	const navigate = useNavigate()
	const {paramsObject: {range = 'month'}, addParams} = useSearchParams()
	const [start, end] = (RANGES.find(r => r.key === range) ?? RANGES[3]).range()
	const {data} = useData<Row>(`${API}/dashboard`, true, {start_date: iso(start), end_date: iso(end)})
	const d = data ?? {}
	const dynamics = useMemo(() => (d.dynamics ?? []).map((m: Row) => ({
		name: MONTHS[Number(m.month.slice(5)) - 1], kirim: mln(Number(m.income)), chiqim: mln(Number(m.expense)),
		maosh: mln(Number(m.payroll))
	})), [d.dynamics])
	const daily = useMemo(() => (d.daily_flow ?? []).map((x: Row) => ({name: Number(String(x.date).slice(8)), net: mln(Number(x.net))})), [d.daily_flow])
	const pie = useMemo(() => (d.expense_by_category ?? []).map((x: Row) => ({name: x.name, value: Number(x.total)})), [d.expense_by_category])
	const pieTotal = pie.reduce((a: number, x: Row) => a + x.value, 0)

	const card = (label: string, value: unknown, link?: string) => (
		<StatCard label={label} value={<span style={{fontSize: '1.2rem'}}>{cur(value ?? 0)}</span>} onClick={link ? () => navigate(link) : undefined}/>
	)
	const grid = {display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', marginBottom: '1rem'}

	return (
		<Page>
			<div style={{overflowY: 'auto', flex: 1, minHeight: 0}}>
				<div className="flex gap-sm" style={{flexWrap: 'wrap', marginBottom: '1rem', gap: '.5rem'}}>
					{RANGES.map(r => <Chip key={r.key} active={range === r.key} onClick={() => addParams({range: r.key})}>{r.label}</Chip>)}
				</div>
				<div style={grid}>
					{card('Jami kirim', d.income, '/acc/money/receipts')}
					{card('Jami chiqim', d.expense, '/acc/money/expenses')}
					{card('Sof pul oqimi', d.net_flow)}
					{card('Kassa qoldig‘i', d.cash_balance, '/acc/money/accounts')}
					{card('Bank qoldig‘i', d.bank_balance, '/acc/money/accounts')}
					{card('Debitorlik', d.receivable, '/acc/settle/debts')}
					{card('Kreditorlik', d.payable, '/acc/settle/debts?tab=payables')}
					{card('Maosh fondi', d.payroll_fund, '/acc/staff/payroll')}
					{card('Xomashyo xarajati', d.production_cost)}
					{card('Sof foyda', d.net_profit)}
				</div>
				<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', marginBottom: '1rem'}}>
					<Card screen={false} style={{padding: '1rem 1.25rem'}}>
						<b style={{color: '#1e293b'}}>Bugun e’tibor talab qiladi</b>
						<div className="flex flex-col" style={{marginTop: '.75rem'}}>
							{(d.attention ?? []).map((a: Row) => (
								<div key={a.key} className="flex justify-between align-center"
								     style={{padding: '.6rem 0', borderBottom: '1px solid var(--gray-pale, #e2e8f0)', fontSize: '.9rem'}}>
									<span><span style={{color: a.danger ? '#ef4444' : '#f59e0b', marginRight: '.5rem'}}>●</span>{a.label}</span>
									<span style={{color: a.danger && a.count ? '#b91c1c' : '#1e293b'}}>
										{a.count} ta{a.amount && Number(a.amount) ? ` · ${cur(a.amount)}` : ''}
									</span>
								</div>
							))}
						</div>
					</Card>
					<Card screen={false} style={{padding: '1rem 1.25rem'}}>
						<b style={{color: '#1e293b'}}>Tezkor amallar</b>
						<div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.75rem', marginTop: '.75rem'}}>
							{[['+ Kirim qo‘shish', '/acc/money/receipts/add'], ['+ Chiqim qo‘shish', '/acc/money/expenses/add'],
								['Maoshni hisoblash', '/acc/staff/payroll'], ['Pul o‘tkazmasi', '/acc/money/accounts?tab=transfers']].map(([l, h]) => (
								<button key={h} type="button" onClick={() => navigate(h)} style={{
									padding: '1.1rem .8rem', borderRadius: '.625rem', border: '1px solid var(--gray-pale, #e2e8f0)',
									background: '#f8fafc', cursor: 'pointer', font: 'inherit', fontSize: '.9rem', color: '#1e293b'
								}}>{l}</button>
							))}
						</div>
					</Card>
				</div>
				<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', marginBottom: '1rem'}}>
					<Box title="Kirim va chiqim dinamikasi (mln so‘m)">
						<ResponsiveContainer width="100%" height="100%">
							<BarChart data={dynamics} margin={{top: 5, right: 5, left: -15, bottom: 0}}>
								<CartesianGrid strokeDasharray="3 3" vertical={false}/>
								<XAxis dataKey="name" fontSize={12}/><YAxis fontSize={12}/><Tooltip/><Legend/>
								<Bar dataKey="kirim" name="Kirim" fill="#2563eb" radius={[3, 3, 0, 0]}/>
								<Bar dataKey="chiqim" name="Chiqim" fill="#f59e0b" radius={[3, 3, 0, 0]}/>
							</BarChart>
						</ResponsiveContainer>
					</Box>
					<Box title="Xarajatlar kategoriyalari">
						{pie.length ? (
							<ResponsiveContainer width="100%" height="100%">
								<PieChart>
									<Pie data={pie} dataKey="value" nameKey="name" innerRadius="50%" outerRadius="80%">
										{pie.map((_: Row, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
									</Pie>
									<Tooltip formatter={(v) => money(v as number)}/>
									<Legend formatter={(v: string, e: Row) => `${v} · ${pieTotal ? Math.round(e.payload.value / pieTotal * 100) : 0}%`}
									        layout="vertical" align="right" verticalAlign="middle" wrapperStyle={{fontSize: '.8rem'}}/>
								</PieChart>
							</ResponsiveContainer>
						) : <span style={{color: '#94a3b8'}}>Ma’lumot yo‘q</span>}
					</Box>
				</div>
				<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', marginBottom: '1rem'}}>
					<Box title="Kunlik pul oqimi (mln so‘m)" height="13rem">
						<ResponsiveContainer width="100%" height="100%">
							<LineChart data={daily} margin={{top: 5, right: 5, left: -15, bottom: 0}}>
								<CartesianGrid strokeDasharray="3 3" vertical={false}/>
								<XAxis dataKey="name" fontSize={12}/><YAxis fontSize={12}/><Tooltip/>
								<Line dataKey="net" name="Sof oqim" stroke="#2563eb" dot={false}/>
							</LineChart>
						</ResponsiveContainer>
					</Box>
					<Box title="Maosh fondi dinamikasi (mln so‘m)" height="13rem">
						<ResponsiveContainer width="100%" height="100%">
							<LineChart data={dynamics} margin={{top: 5, right: 5, left: -15, bottom: 0}}>
								<CartesianGrid strokeDasharray="3 3" vertical={false}/>
								<XAxis dataKey="name" fontSize={12}/><YAxis fontSize={12}/><Tooltip/>
								<Line dataKey="maosh" name="Maosh" stroke="#16a34a"/>
							</LineChart>
						</ResponsiveContainer>
					</Box>
				</div>
				<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)'}}>
					<Box title="Mijozlar qarzdorligi" height="auto">
						<Bars color="#ef4444" rows={(d.top_receivables ?? []).map((x: Row) => ({name: x.name, value: Number(x.debt)}))}/>
					</Box>
					<Box title="Ta’minotchilar qarzdorligi" height="auto">
						<Bars color="#f59e0b" rows={(d.top_payables ?? []).map((x: Row) => ({name: x.name, value: Number(x.debt)}))}/>
					</Box>
				</div>
			</div>
		</Page>
	)
}

export default Dashboard
