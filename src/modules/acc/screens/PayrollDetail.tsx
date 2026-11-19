import {Button, Card, Input, NumberFormattedInput, PageTitle} from 'components'
import {BUTTON_THEME} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useQueryClient} from '@tanstack/react-query'
import {ReactNode, useEffect, useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {showMessage} from 'utilities/alert'
import ReasonModal from '../components/ReasonModal'
import {API, Authority, cur, date, Fact, isLeader, Leader, money, Note, num, Page, refreshKeys} from '../helpers'

type Row = Record<string, any>
const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
const STEPS = [['calculated', 'Hisoblangan'], ['pending', 'Tasdiqlash kutilmoqda'], ['approved', 'Tasdiqlangan'],
	['partially_paid', 'Qisman to‘langan'], ['paid', 'To‘langan']]

const Stepper = ({status}: {status: string}) => {
	const at = STEPS.findIndex(([k]) => k === status)
	return (
		<div className="flex align-center" style={{gap: '.5rem'}}>
			{STEPS.map(([k, label], i) => (
				<div key={k} className="flex align-center" style={{gap: '.5rem', flex: i < STEPS.length - 1 ? 1 : undefined}}>
					<span style={{
						width: '1.6rem', height: '1.6rem', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
						fontSize: '.8rem', color: '#fff', background: i < at ? '#16a34a' : i === at ? '#2563eb' : '#cbd5e1'
					}}>{i < at ? '✓' : i + 1}</span>
					<span style={{fontSize: '.85rem', color: i <= at ? '#1e293b' : '#94a3b8', whiteSpace: 'nowrap'}}>{label}</span>
					{i < STEPS.length - 1 && <div style={{flex: 1, height: 2, background: i < at ? '#16a34a' : '#e2e8f0'}}/>}
				</div>
			))}
		</div>
	)
}

const Line = ({label, hint, value, sign, children}: {label: string, hint?: string, value?: unknown, sign?: '+' | '−', children?: ReactNode}) => (
	<div className="flex justify-between align-center" style={{padding: '.75rem 0', borderBottom: '1px solid var(--gray-pale, #e2e8f0)', gap: '1rem'}}>
		<div><div>{label}</div>{hint && <div style={{color: '#64748b', fontSize: '.8rem'}}>{hint}</div>}</div>
		{children ?? <b style={{color: sign === '−' ? '#b91c1c' : sign === '+' ? '#15803d' : '#1e293b', whiteSpace: 'nowrap'}}>
			{sign ?? ''} {money(value)}</b>}
	</div>
)

const PayrollDetail = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {user} = useAppContext()
	const leader = isLeader(user)
	const {addParams} = useSearchParams()
	const queryClient = useQueryClient()
	const {data: p, refetch} = useData<Row>(`${API}/payrolls/${id}`, !!id)
	const [f, setF] = useState<Row>({})
	useEffect(() => {
		if (p) setF({manual_amount: p.manual_amount, bonus: p.bonus, extra: p.extra, extra_reason: p.extra_reason})
	}, [p])
	if (!p) return null
	const editable = p.status === 'calculated' || p.status === 'draft'
	const done = () => {
		refreshKeys(queryClient, API)
		refetch()
	}
	const post = (url: string, body: Row = {}, msg = 'Saqlandi') => interceptor.post(url, body).then(() => {
		showMessage(msg, 'success')
		done()
	})
	const save = () => interceptor.patch(`${API}/payrolls/${id}`, Object.fromEntries(Object.entries(f).map(([k, v]) => [k, k === 'extra_reason' ? v : (num(v) || '0')])))
		.then(() => {
			showMessage('Saqlandi', 'success')
			done()
		})
	const [y, m] = String(p.period).split('-')
	const edit = (k: string) => (
		<div style={{width: '12rem'}}><NumberFormattedInput id={k} value={f[k] ?? ''} allowDecimals disableGroupSeparators={false} onChange={(v) => setF({...f, [k]: v})}/></div>
	)
	return (
		<Page>
			<PageTitle title={`${p.employee_name} — ${MONTHS[Number(m) - 1]}, ${y}`}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate(`/acc/staff/payroll?month=${y}-${m}`)}>Back</Button>
					{editable && <>
						<Button theme={BUTTON_THEME.OUTLINE} onClick={() => post(`${API}/payrolls/calculate`, {month: `${y}-${m}`, employee: p.employee}, 'Qayta hisoblandi')}>Qayta hisoblash</Button>
						<Button theme={BUTTON_THEME.OUTLINE} onClick={save}>Saqlash</Button>
						<Button onClick={() => post(`${API}/payrolls/submit`, {ids: [p.id]}, 'Tasdiqlashga yuborildi')}>Tasdiqlashga yuborish</Button>
					</>}
					{leader && p.status === 'pending' && <>
						<Button theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'reject-payroll', target: p.id})}>Rad etish</Button>
						<Button onClick={() => post(`${API}/payrolls/${p.id}/approve`, {}, 'Tasdiqlandi')}>Tasdiqlash</Button>
					</>}
				</div>
			</PageTitle>
			<div style={{overflowY: 'auto', flex: 1, minHeight: 0}}>
				<Card screen={false} style={{padding: '1.25rem 1.5rem', marginBottom: '1rem'}}>
					<div style={{color: '#64748b', fontSize: '.875rem', marginBottom: '1rem'}}>
						{[p.position_name, p.department_display, p.salary_type_display].filter(Boolean).join(' · ')}
						{p.reviewed_by_name ? ` · Ko‘rib chiqdi: ${p.reviewed_by_name}` : ''}
					</div>
					<Stepper status={p.status}/>
					{p.review_comment && <Note style={{marginTop: '1rem', background: '#fef2f2', color: '#991b1b'}}>Izoh: {p.review_comment}</Note>}
				</Card>
				<div style={{display: 'grid', gap: '1rem', gridTemplateColumns: 'minmax(0, 2fr) minmax(16rem, 1fr)'}}>
					<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
						<b>Hisoblash tafsiloti</b>
						<Line label="Asosiy maosh" value={p.base_amount} sign="+"
						      hint={p.salary_type === 'daily' ? `${p.worked_days} kun × ${money(p.daily_rate)}` : `Stavka: ${money(p.base_salary)} · xodim kartasi`}/>
						<Line label="Ishbay / foiz (qo‘lda)" hint="Buxgalter kiritadi">{editable ? edit('manual_amount') : <b>+ {money(p.manual_amount)}</b>}</Line>
						{Number(p.kpi_bonus) > 0 && <Line label="Bonus (KPI natijasi)" hint="Sotuvchilar analitikasi · rahbar belgilagan" value={p.kpi_bonus} sign="+"/>}
						<Line label="Bonus" hint="Rahbar qarori (qo‘lda)">{editable ? edit('bonus') : <b>+ {money(p.bonus)}</b>}</Line>
						{(p.salary_type === 'monthly_trips' || Number(p.trip_bonus) > 0) &&
							<Line label={`Qatnov bonusi (${p.trips_count} qatnov × ${money(p.trip_rate)})`} hint="Manba: logistika · yakunlangan reyslar" value={p.trip_bonus} sign="+"/>}
						<Line label="Ustama" hint={editable ? undefined : p.extra_reason}>
							{editable ? <div className="flex gap-sm" style={{gap: '.5rem'}}>
								<div style={{width: '14rem'}}><Input id="extra_reason" placeholder="Sabab" value={f.extra_reason ?? ''} onChange={(e) => setF({...f, extra_reason: e.target.value})}/></div>
								{edit('extra')}</div> : <b>+ {money(p.extra)}</b>}
						</Line>
						<Line label="Jarimalar" hint="Jarimalar bo‘limida tasdiqlangan, shu oydan ushlanadigan">
							<span className="flex align-center" style={{gap: '.75rem'}}>
								<a style={{cursor: 'pointer', fontSize: '.85rem'}} onClick={() => navigate(`/acc/staff/penalties?employee=${p.employee}`)}>ro‘yxat</a>
								<b style={{color: '#b91c1c'}}>− {money(p.penalties)}</b></span>
						</Line>
						<Line label="Avans" hint="Shu davrda berilgan avanslar" value={p.advances} sign="−"/>
						<Line label={`Soliq va majburiy ushlanmalar (${Number(p.tax_percent)}%)`} hint="Avtomatik · sozlamalardagi foiz" value={p.tax} sign="−"/>
						<div className="flex justify-between align-center" style={{marginTop: '1rem', padding: '1rem 1.25rem', background: '#eff6ff', borderRadius: '.625rem'}}>
							<b>Yakuniy maosh</b><b style={{fontSize: '1.5rem', color: '#1d4ed8'}}>{cur(p.total)}</b>
						</div>
						<Note style={{marginTop: '1rem'}}>Yakuniy maosh = Asosiy + Ishbay/foiz + Bonus + KPI bonus + Qatnov + Ustama − Jarimalar − Avans − Soliq.
							Tasdiqlangandan keyin stavka o‘zgarsa ham bu hisob o‘zgarmaydi.</Note>
					</Card>
					<div className="flex flex-col" style={{gap: '1rem'}}>
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<b style={{display: 'block', marginBottom: '1rem'}}>Davomat va ish ko‘rsatkichlari</b>
							<Fact label="Ishlagan kunlar" value={`${p.worked_days} / ${p.norm_days}`}/>
							<Fact label="Ishlagan soatlar" value={`${Number(p.worked_hours)} soat`}/>
							<Fact label="Qatnovlar" value={`${p.trips_count} ta`}/>
							<Fact label="Hisoblangan" value={p.calculated_at ? new Date(p.calculated_at).toLocaleString('ru-RU') : '-'}/>
						</Card>
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<b style={{display: 'block', marginBottom: '1rem'}}>To‘lovlar</b>
							{(p.payments ?? []).length ? (p.payments as Row[]).map(x => (
								<Fact key={x.number} label={`${x.number} · ${date(x.date)} · ${x.kind}${x.status === 'cancelled' ? ' (bekor)' : ''}`} value={cur(x.amount)}/>
							)) : <span style={{color: '#94a3b8'}}>To‘lov yo‘q</span>}
							<Fact label="To‘langan / qoldiq" value={`${money(p.paid_amount)} / ${money(Math.max(Number(p.total) - Number(p.paid_amount), 0))}`}/>
						</Card>
						<Authority rows={[['Hisoblaydi', 'Buxgalter'], ['Tasdiqlaydi', <Leader key="l"/>], ['To‘laydi', 'Buxgalter — tasdiqdan keyin']]}
						           note="Maoshni hisoblagan kishi va xodimning o‘zi uni tasdiqlay olmaydi. Tasdiqlanmagan maosh to‘lanmaydi."/>
					</div>
				</div>
			</div>
			<ReasonModal id="reject-payroll" title="Maoshni rad etish" label="Sabab" field="comment" button="Rad etish"
			             url={(t) => `${API}/payrolls/${t}/reject`} onDone={done}/>
		</Page>
	)
}

export default PayrollDetail
