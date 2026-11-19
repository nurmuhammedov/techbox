import {Button, Card, Form, Input, Modal, NumberFormattedInput, PageTitle} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {Fragment, useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts'
import {showMessage} from 'utilities/alert'
import {FilterRow, SearchFilter} from '../components/Filters'
import {useRange} from '../components/RangeChips'
import {API, cur, date, Fact, isLeader, money, num, Page, StatCard, Stats, StatusBadge, thisMonth} from '../helpers'
import {Grade} from './Sellers'

type Row = Record<string, any>
const big = (v: unknown) => <span style={{fontSize: '1.3rem'}}>{v as string}</span>
const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek']
const TH = {textAlign: 'left' as const, padding: '.6rem .7rem', fontSize: '.75rem', color: '#64748b', textTransform: 'uppercase' as const, fontWeight: 600}
const TD = {padding: '.65rem .7rem', borderTop: '1px solid var(--gray-pale, #e2e8f0)', fontSize: '.9rem'}

const AmountModal = ({id, title, url, withReason, onDone}: {id: string, title: string, url: string, withReason?: boolean, onDone: () => void}) => {
	const {removeParams} = useSearchParams()
	const [f, setF] = useState<Row>({month: thisMonth(), amount: '', reason: ''})
	const close = () => removeParams('modal')
	return (
		<Modal title={title} id={id} onClose={close} style={{width: '44rem', height: withReason ? '30rem' : '24rem'}}>
			<Form className="grid gap-xl" onSubmit={(e) => {
				e.preventDefault()
				interceptor.post(url, {...f, amount: num(f.amount)}).then(() => {
					showMessage('Saqlandi', 'success')
					onDone()
					close()
				})
			}}>
				<div className="span-6"><Input id={`${id}-m`} type="month" label="Oy" value={f.month} onChange={(e) => setF({...f, month: e.target.value})}/></div>
				<div className="span-6"><NumberFormattedInput id={`${id}-a`} label="Summa" value={f.amount} allowDecimals disableGroupSeparators={false}
				                                              onChange={(v) => setF({...f, amount: v})}/></div>
				{withReason && <div className="span-12"><Input id={`${id}-r`} label="Sabab" value={f.reason} onChange={(e) => setF({...f, reason: e.target.value})}/></div>}
				<div className="span-12 flex justify-end gap-lg">
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={close}>Bekor qilish</Button>
					<Button type={FIELD.SUBMIT}>Saqlash</Button>
				</div>
			</Form>
		</Modal>
	)
}

const SellerProfile = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const range = useRange()
	const {paramsObject: {search}, addParams} = useSearchParams()
	const {data: d, refetch} = useData<Row>(`${API}/sellers/${id}`, !!id, {start_date: range.start_date, end_date: range.end_date, search})
	const [open, setOpen] = useState<number | null>(null)
	if (!d) return null
	const chart = (d.dynamics ?? []).map((m: Row) => ({name: MONTHS[Number(m.month.slice(5)) - 1], Sotuv: Math.round(Number(m.sales) / 1e5) / 10,
		Tushum: Math.round(Number(m.paid) / 1e5) / 10}))
	return (
		<Page>
			<PageTitle title={d.name}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/acc/settle/sellers')}>Back</Button>
					{leader && <Button theme={BUTTON_THEME.OUTLINE} onClick={() => addParams({modal: 'plan'})}>Reja belgilash</Button>}
					{leader && <Button onClick={() => addParams({modal: 'bonus'})}>Bonus belgilash</Button>}
				</div>
			</PageTitle>
			<div style={{overflowY: 'auto', flex: 1, minHeight: 0}}>
				<div style={{color: '#64748b', fontSize: '.875rem', marginBottom: '.75rem'}}>
					{[d.phone, `${d.customers_count} ta mijoz`, `${d.active_orders} ta joriy buyurtma`].filter(Boolean).join(' · ')}
				</div>
				<Stats>
					<StatCard label="Jami sotuv" value={big(cur(d.sales))}/>
					<StatCard label="Jami tushum" value={big(cur(d.paid))}/>
					<StatCard label="Mijozlar qarzdorligi" value={big(cur(d.debt))}/>
					<StatCard label="Bonus" value={big(cur(d.bonus))}/>
					<StatCard label="Jarimalar" value={big(cur(d.penalties))}/>
				</Stats>
				<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 2fr) minmax(16rem, 1fr)', marginBottom: '1rem'}}>
					<Card screen={false} style={{padding: '1rem 1.25rem'}}>
						<b>Sotuv va tushum dinamikasi (mln so‘m)</b>
						<div style={{height: '15rem', marginTop: '.5rem'}}>
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={chart} margin={{top: 5, right: 5, left: -15, bottom: 0}}>
									<CartesianGrid strokeDasharray="3 3" vertical={false}/>
									<XAxis dataKey="name" fontSize={12}/><YAxis fontSize={12}/><Tooltip/><Legend/>
									<Bar dataKey="Sotuv" fill="#2563eb" radius={[3, 3, 0, 0]}/>
									<Bar dataKey="Tushum" fill="#16a34a" radius={[3, 3, 0, 0]}/>
								</BarChart>
							</ResponsiveContainer>
						</div>
					</Card>
					<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
						<b style={{display: 'block', marginBottom: '1rem'}}>Samaradorlik</b>
						<Fact label="Sotuv rejasi" value={Number(d.plan) ? cur(d.plan) : 'belgilanmagan'}/>
						<Fact label="Real natija (tushum)" value={cur(d.paid)}/>
						<Fact label="Samaradorlik" value={<Grade eff={d.efficiency} grade={d.grade}/>}/>
						<Fact label="Reja bajarilish darajasi" value={<span style={{color: d.grade === 'good' ? '#15803d' : '#b45309'}}>{d.grade === 'good' ? 'Yaxshi' : 'Past'}</span>}/>
					</Card>
				</div>
				<Card screen={false}>
					<FilterRow>
						<div style={{marginRight: 'auto'}}><b>Mijozlar kesimida monitoring</b>
							<div style={{color: '#64748b', fontSize: '.8rem'}}>Mijoz bo‘yicha sotuv, to‘lov va joriy buyurtmalar</div></div>
						<SearchFilter placeholder="Mijoz yoki STIR"/>
					</FilterRow>
					<table style={{width: '100%', borderCollapse: 'collapse'}}>
						<thead><tr>{['', 'Mijoz', 'Buyurtmalar', 'Faol buyurtmalar', 'Sotuv', 'To‘langan', 'Qarz', 'Kechikish', 'Oxirgi to‘lov', 'Keyingi muddat', 'Status']
							.map(h => <th key={h} style={TH}>{h}</th>)}</tr></thead>
						<tbody>
						{(d.customers as Row[]).map(c => (
							<Fragment key={c.id}>
								<tr style={{cursor: 'pointer', background: open === c.id ? '#f8fafc' : undefined}} onClick={() => setOpen(open === c.id ? null : c.id)}>
									<td style={TD}>{open === c.id ? '▾' : '▸'}</td>
									<td style={TD}><div>{c.name}</div><div style={{color: '#64748b', fontSize: '.8rem'}}>{c.stir ? `STIR ${c.stir}` : ''}</div></td>
									<td style={TD}>{c.orders} · {c.active} faol</td>
									<td style={{...TD, color: '#2563eb'}}>{money(c.active_sum)}</td>
									<td style={TD}>{money(c.sales)}</td><td style={TD}>{money(c.paid)}</td>
									<td style={{...TD, fontWeight: 600}}>{money(c.debt)}</td>
									<td style={{...TD, color: c.late ? '#b91c1c' : undefined}}>{c.late ? `${c.late} kun` : '—'}</td>
									<td style={TD}>{date(c.last_payment)}</td><td style={TD}>{date(c.next_due)}</td>
									<td style={TD}><StatusBadge status={c.status}/></td>
								</tr>
								{open === c.id && <tr><td colSpan={11} style={{padding: '0 .7rem .8rem 2.2rem', background: '#f8fafc'}}>
									<table style={{width: '100%', borderCollapse: 'collapse', background: '#fff', border: '1px solid var(--gray-pale, #e2e8f0)', borderRadius: '.5rem'}}>
										<thead><tr>{['Buyurtma', 'Mahsulot', 'Miqdor', 'Summa', 'To‘langan', 'Sana', 'Ishlab chiqarish', 'To‘lov'].map(h => <th key={h} style={TH}>{h}</th>)}</tr></thead>
										<tbody>{(c.items as Row[]).map((i, k) => (
											<tr key={k}><td style={{...TD, color: '#2563eb'}}>{i.order ? `ORD-${i.order}` : i.name}</td><td style={TD}>{i.product || i.name}</td>
												<td style={TD}>{money(i.count)} dona</td><td style={TD}>{money(i.total)}</td><td style={TD}>{money(i.paid)}</td>
												<td style={TD}>{date(i.date)}</td><td style={TD}>{i.production}</td><td style={TD}><StatusBadge status={i.payment}/></td></tr>
										))}</tbody>
									</table>
								</td></tr>}
							</Fragment>
						))}
						{!(d.customers as Row[]).length && <tr><td style={TD} colSpan={11}>Mijozlar yo‘q</td></tr>}
						</tbody>
					</table>
				</Card>
			</div>
			<AmountModal id="plan" title="Oylik sotuv rejasi" url={`${API}/sellers/${id}/plan`} onDone={refetch}/>
			<AmountModal id="bonus" title="Bonus belgilash" url={`${API}/sellers/${id}/bonus`} withReason onDone={refetch}/>
		</Page>
	)
}

export default SellerProfile
