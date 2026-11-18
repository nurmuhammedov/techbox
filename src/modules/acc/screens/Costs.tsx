import {Button, Card, NumberFormattedInput, PageTitle, ReactTable, Select, Tab} from 'components'
import {useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {ReactNode, useEffect, useMemo, useState} from 'react'
import {Column} from 'react-table'
import {showMessage} from 'utilities/alert'
import {getSelectValue} from 'utilities/common'
import {FilterRow, MonthFilter, SearchFilter, useMonth} from '../components/Filters'
import {API, Badge, cur, date, money, Note, num, Page, StatCard, Stats} from '../helpers'

type Row = Record<string, any> & {id: string | number}
const big = (v: ReactNode) => <span style={{fontSize: '1.375rem'}}>{v}</span>
const TH = {textAlign: 'left' as const, padding: '.6rem .8rem', fontSize: '.75rem', color: '#64748b', textTransform: 'uppercase' as const, fontWeight: 600}
const TD = {padding: '.65rem .8rem', borderTop: '1px solid var(--gray-pale, #e2e8f0)', fontSize: '.9rem'}
const pct = (v: number | null | undefined) => v === null || v === undefined ? '—' : `${String(v).replace('.', ',')}%`

const Side = ({title, rows}: {title: string, rows: [string, ReactNode][]}) => (
	<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
		<b style={{display: 'block', marginBottom: '.5rem'}}>{title}</b>
		{rows.map(([l, v]) => (
			<div key={l} className="flex justify-between" style={{padding: '.6rem 0', borderBottom: '1px solid var(--gray-pale, #e2e8f0)', fontSize: '.9rem'}}>
				<span style={{color: '#64748b'}}>{l}</span><b>{v}</b>
			</div>
		))}
	</Card>
)

const OrderCost = ({orders}: {orders: Row[]}) => {
	const {paramsObject: {order}, addParams} = useSearchParams()
	const id = order ?? orders[0]?.order
	const {data: d, refetch} = useData<Row>(`${API}/costs/orders/${id}`, !!id)
	const [plan, setPlan] = useState('')
	useEffect(() => setPlan(d?.plan_unit_cost ? String(Number(d.plan_unit_cost)) : ''), [d])
	const opts = orders.map(o => ({value: String(o.order), label: `ORD-${o.order} · ${o.name} · ${money(o.quantity)} dona`}))
	if (!id) return <Card screen={false} style={{padding: '1.5rem', color: '#94a3b8'}}>Bu oyda yakunlangan buyurtma yo‘q</Card>
	if (!d) return null
	const savePlan = () => interceptor.patch(`${API}/costs/orders/${id}`, {plan_unit_cost: num(plan) || null}).then(() => {
		showMessage('Saqlandi', 'success')
		refetch()
	})
	const diff = d.plan_diff === null || d.plan_diff === undefined ? null : Number(d.plan_diff)
	return (
		<>
			<PageTitle>
				<Button onClick={() => interceptor.post(`${API}/costs/orders/${id}`, {}).then(() => {
					showMessage('Tannarx hisoblandi va saqlandi', 'success')
					refetch()
				})}>Tannarxni hisoblash</Button>
			</PageTitle>
			<Stats>
				<StatCard label="Buyurtma jami tannarxi" value={big(cur(d.total))}/>
				<StatCard label="Bir dona tannarx" value={big(money(d.unit_cost))} hint="so‘m / dona" hintColor="#64748b"/>
				<StatCard label="Sotuv narxi (bir dona)" value={big(money(d.sale_price))} hint="so‘m / dona" hintColor="#64748b"/>
				<StatCard label="Rentabellik" value={big(pct(d.profitability))} hint="foyda / sotuv narxi" hintColor="#64748b"/>
			</Stats>
			<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 2fr) minmax(17rem, 1fr)', overflowY: 'auto', minHeight: 0}}>
				<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
					<div className="flex align-center justify-between" style={{gap: '1rem', marginBottom: '.75rem'}}>
						<b>ORD-{d.order} · {d.product || d.name} · {money(d.quantity)} dona</b>
						<div style={{width: '22rem'}}><Select id="cost-order" options={opts} value={getSelectValue(opts, String(id))}
						                                      defaultValue={getSelectValue(opts, String(id))} handleOnChange={(v) => addParams({order: String(v)})}/></div>
					</div>
					<table style={{width: '100%', borderCollapse: 'collapse'}}>
						<thead><tr>{['Tannarx tarkibi', 'Turi', 'Manba', 'Summa', 'Ulush'].map(h => <th key={h} style={TH}>{h}</th>)}</tr></thead>
						<tbody>
						{(d.lines as Row[]).map(l => (
							<tr key={l.name}><td style={TD}>{l.name}</td><td style={TD}>{l.kind}</td><td style={TD}>{l.source}</td>
								<td style={TD}>{money(l.amount)}</td><td style={TD}>{pct(l.share)}</td></tr>
						))}
						{!(d.lines as Row[]).length && <tr><td style={TD} colSpan={5}>Sarf ma’lumoti topilmadi</td></tr>}
						<tr style={{background: '#eff6ff'}}><td style={{...TD, fontWeight: 600}} colSpan={3}>JAMI TANNARX</td>
							<td style={{...TD, fontWeight: 600}}>{money(d.total)}</td><td style={{...TD, fontWeight: 600}}>100%</td></tr>
						</tbody>
					</table>
					<Note style={{marginTop: '1rem'}}>Buyurtma tannarxi = Xomashyo + Bevosita ish haqi + Taqsimlangan bilvosita xarajatlar. Bir dona tannarx = Buyurtma tannarxi / Yaroqli tayyor mahsulot miqdori.
						{d.saved && ` Saqlangan hisob: ${date(d.saved.calculated_at)}${d.saved.changed ? ' — joriy ma’lumotlar bilan farq bor, qayta hisoblang.' : '.'}`}</Note>
				</Card>
				<div className="flex flex-col" style={{gap: '1rem'}}>
					<Side title="Ishlab chiqarish natijasi" rows={[['Buyurtma miqdori', `${money(d.quantity)} dona`],
						['Brak mahsulot', <span style={{color: d.defect ? '#b91c1c' : '#15803d'}}>{money(d.defect)} dona</span>],
						['Yaroqli tayyor mahsulot', `${money(d.good)} dona`]]}/>
					<Side title="Bilvosita xarajat taqsimoti" rows={[['Taqsimlash usuli', d.allocation?.method],
						['Oyda ishlab chiqarilgan', `${money(d.allocation?.month_quantity)} dona`], ['Buyurtma ulushi', pct(d.allocation?.share_percent)],
						['Taqsimlangan summa', cur(d.allocation?.indirect)]]}/>
					<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
						<b style={{display: 'block', marginBottom: '.5rem'}}>Reja va fakt</b>
						<div className="flex align-center" style={{gap: '.5rem', marginBottom: '.5rem'}}>
							<div style={{flex: 1}}><NumberFormattedInput id="plan" label="Reja (bir dona)" value={plan} allowDecimals disableGroupSeparators={false}
							                                              onChange={setPlan}/></div>
							<Button mini onClick={savePlan} disabled={!d.saved}>Saqlash</Button>
						</div>
						<div className="flex justify-between" style={{padding: '.5rem 0'}}><span style={{color: '#64748b'}}>Fakt (bir dona)</span><b>{money(d.unit_cost)} so‘m</b></div>
						<div className="flex justify-between" style={{padding: '.5rem 0'}}><span style={{color: '#64748b'}}>Farq</span>
							<b style={{color: diff === null ? undefined : diff > 0 ? '#b45309' : '#15803d'}}>{diff === null ? '—' : `${diff > 0 ? '+' : ''}${money(diff)} so‘m`}</b></div>
						{!d.saved && <div style={{color: '#94a3b8', fontSize: '.8rem'}}>Rejani saqlash uchun avval tannarxni hisoblang.</div>}
					</Card>
				</div>
			</div>
		</>
	)
}

const Costs = () => {
	const {paramsObject: {tab = 'order', search}, addParams} = useSearchParams()
	const month = useMonth()
	const {data: list, isPending} = useData<Row>(`${API}/costs/orders`, true, {...month, search})
	const {data: products = [], isPending: pPending} = useData<Row[]>(`${API}/costs/products`, tab === 'product', month)
	const t = list?.totals ?? {}
	const orderCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Buyurtma', accessor: (r: Row) => <a style={{cursor: 'pointer'}} onClick={() => addParams({tab: 'order', order: String(r.order)})}>ORD-{r.order} · {r.name}</a>},
		{Header: 'Mahsulot', accessor: (r: Row) => r.product || '-'},
		{Header: 'Yaroqli', accessor: (r: Row) => `${money(r.good)} dona`},
		{Header: 'Jami tannarx', accessor: (r: Row) => money(r.total)},
		{Header: 'Bir dona', accessor: (r: Row) => money(r.unit_cost)},
		{Header: 'Sotuv narxi', accessor: (r: Row) => money(r.sale_price)},
		{Header: 'Rentabellik', accessor: (r: Row) => r.profitability === null ? '—' :
				<Badge label={pct(r.profitability)} color={r.profitability >= 15 ? '#15803d' : r.profitability >= 0 ? '#b45309' : '#b91c1c'}/>},
		{Header: 'Hisob', accessor: (r: Row) => r.saved_at ? date(r.saved_at) : <span style={{color: '#94a3b8'}}>joriy</span>}
	], [addParams])
	const productCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Mahsulot', accessor: (r: Row) => r.product},
		{Header: 'Buyurtmalar', accessor: (r: Row) => r.orders},
		{Header: 'Miqdor', accessor: (r: Row) => `${money(r.quantity)} dona`},
		{Header: 'Jami tannarx', accessor: (r: Row) => money(r.total)},
		{Header: 'O‘rtacha bir dona', accessor: (r: Row) => money(r.unit_cost)},
		{Header: 'O‘rtacha sotuv narxi', accessor: (r: Row) => money(r.sale_price)},
		{Header: 'Rentabellik', accessor: (r: Row) => pct(r.profitability)}
	], [])
	return (
		<Page>
			<PageTitle><MonthFilter/></PageTitle>
			<Tab fallbackValue="order" tabs={[{value: 'order', label: 'Buyurtma bo‘yicha'}, {value: 'month', label: 'Oylik ishlab chiqarish'},
				{value: 'product', label: 'Mahsulot turi bo‘yicha'}]}/>
			{tab === 'order' && <OrderCost orders={(list?.results ?? []) as Row[]}/>}
			{tab !== 'order' && <Stats>
				<StatCard label="Oy davomida tannarx" value={big(cur(t.total ?? 0))}/>
				<StatCard label="O‘rtacha bir dona" value={big(money(t.unit_cost ?? 0))} hint={`${money(t.quantity ?? 0)} dona`} hintColor="#64748b"/>
				<StatCard label="O‘rtacha sotuv narxi" value={big(money(t.sale_price ?? 0))}/>
				<StatCard label="Rentabellik" value={big(pct(t.profitability))}/>
			</Stats>}
			{tab === 'month' && <Card>
				<FilterRow><SearchFilter placeholder="Buyurtma yoki mahsulot"/></FilterRow>
				<ReactTable columns={orderCols} data={((list?.results ?? []) as Row[]).map(r => ({...r, id: r.order}) as Row)} isLoading={isPending}/>
			</Card>}
			{tab === 'product' && <Card><ReactTable columns={productCols} data={(products as Row[]).map(r => ({...r, id: r.product}) as Row)} isLoading={pPending}/></Card>}
		</Page>
	)
}

export default Costs
